/**
 * @author Thomas Perrot <thomas.perrot35@gmail.com>
 * @copyright Copyright (c) 2026 Thomas Perrot.
 * @license GPL-3.0-or-later
 */

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import {
  Crosshair,
  Eye,
  EyeOff,
  FastForward,
  Grid3x3,
  GripHorizontal,
  Lock,
  LogOut,
  Menu,
  Play,
  RotateCcw,
  Save,
  X,
} from 'lucide-react';
import { GOOGLE_PLAY_URL } from '../data/links';
import {
  CONSOLES,
  LAYOUT_SCHEMA_VERSION,
  computeIdealLayout,
  getShellTheme,
  normalizeControlLayout,
} from '../data/shells';
import {
  createEmulatorEngine,
  type EmulatorEngine,
} from '../emulator/engine';
import { useI18n } from '../i18n';
import {
  exportBase64File,
  exportBinaryFile,
  isMobileAndroidBrowser,
  isNativeAndroid,
  resolveNativeFileUrl,
  saveBinaryFile,
  setNativeImmersiveMode,
  setNativeKeepScreenOn,
  setNativeScreenOrientation,
  subscribeAndroidAppState,
  subscribeAndroidBackButton,
} from '../platform/nativeBridge';
import {
  clearSavedLayout,
  deleteSaveState,
  getAllBiosFiles,
  getAutoSaveState,
  getAutoSaveStateId,
  getRomRecord,
  getSavedLayout,
  getSram,
  listCheats,
  listSaveStates,
  loadRomBinary,
  loadSaveStateBlob,
  putSaveState,
  putSaveStateMetadataOnly,
  saveCustomLayout,
  savePreferredShell,
  saveSram,
  updateRomMetadata,
} from '../storage/db';
import {
  buildSingleGameSramFileName,
  importSingleGameSave,
} from '../storage/savesArchive';
import type {
  AnalogStickId,
  AppSettings,
  CheatEntry,
  ConsoleControlLayout,
  ControlGroupId,
  DsScreenMode,
  FaceButtonsLayout,
  GamepadConfig,
  InstalledCommunitySkin,
  MegaDrivePadMode,
  N64RenderMode,
  NativeDsLayoutMode,
  OrientationMode,
  Ps1PadMode,
  RetroButton,
  RomMetadata,
  SaveStateEntry,
  ScreenFilter,
  ShellThemeId,
} from '../types/serom';
import {
  getRetroButtonDisplayName,
  isGamepadBindingActive,
  isMultiplayerConsole,
  resolveConsoleMappings,
  resolveGamepadPlayerSlots,
} from '../utils/gamepadMapping';
import { playUiTone, triggerHaptic } from '../utils/haptics';
import {
  ComboLRButton,
  FaceButtonsCluster,
  ShoulderTriggerCluster,
  SystemCluster,
} from './ActionButtons';
import { AnalogStickControl } from './AnalogStickControl';
import { DeltaSkinOverlay } from './DeltaSkinOverlay';
import { DPadControl } from './DPadControl';
import { InGameMenuDialog } from './InGameMenuDialog';
import { GooglePlayGlyph } from './GooglePlayGlyph';
import { ModalDialog } from './ModalDialog';
import { SeromFlaskLoader } from './SeromFlaskLoader';
import {
  parseCommunitySkin,
  type SkinSpecialAction,
} from '../skins/deltaSkinParser';

interface PlayerViewProps {
  rom: RomMetadata;
  initialSaveState?: SaveStateEntry | null;
  skipAutoResume?: boolean;
  settings: AppSettings;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  gamepadConfig: GamepadConfig;
  onUpdateGamepadConfig: (next: GamepadConfig) => void;
  installedSkin?: InstalledCommunitySkin | null;
  importingSkin?: boolean;
  onImportCommunitySkin?: () => Promise<void>;
  onInstallWebCatalogSkin?: (downloadUrl: string, fileName: string) => Promise<void>;
  onDeleteCommunitySkin?: () => Promise<void>;
  onRomUpdated: (rom: RomMetadata) => void;
  onNotify: (message: string, durationMs?: number) => void;
  onExit: () => void;
}

const KEYBOARD_MAP: Record<string, RetroButton> = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
  KeyX: 'a',
  KeyZ: 'b',
  KeyW: 'b',
  KeyD: 'x',
  KeyC: 'y',
  KeyA: 'l',
  KeyQ: 'l',
  KeyS: 'r',
  Enter: 'start',
  ShiftLeft: 'select',
  ShiftRight: 'select',
};

const SCALE_MIN = 0.52;
const SCALE_MAX = 1.36;
const SCREEN_ZOOM_MIN = 68;
const SCREEN_ZOOM_MAX = 100;
const DS_SCREEN_GAP = 6;
const DS_SINGLE_ASPECT = 256 / 192;

function toSliderPercent(value: number, min: number, max: number): number {
  if (max <= min) return 0;
  const pct = ((value - min) / (max - min)) * 100;
  return Math.round(Math.max(0, Math.min(100, pct)));
}

function fromSliderPercent(percent: number, min: number, max: number): number {
  const clamped = Math.max(0, Math.min(100, percent));
  return min + (clamped / 100) * (max - min);
}

function getCurrentViewport(): {
  width: number;
  height: number;
  autoOrientation: OrientationMode;
} {
  const width = window.innerWidth;
  const height = window.innerHeight;
  const autoOrientation: OrientationMode =
    width > height * 1.15 && height < 680 ? 'landscape' : 'portrait';
  return { width, height, autoOrientation };
}

function hasAnyConnectedGamepad(): boolean {
  if (typeof navigator === 'undefined' || !navigator.getGamepads) return false;
  try {
    const pads = navigator.getGamepads();
    for (const p of pads) {
      if (p && p.connected) return true;
    }
    return false;
  } catch {
    return false;
  }
}

export function PlayerView({
  rom,
  initialSaveState = null,
  skipAutoResume = false,
  settings,
  onUpdateSettings,
  gamepadConfig,
  onUpdateGamepadConfig,
  installedSkin = null,
  importingSkin = false,
  onImportCommunitySkin,
  onInstallWebCatalogSkin,
  onDeleteCommunitySkin,
  onRomUpdated,
  onNotify,
  onExit,
}: PlayerViewProps) {
  const { lang, t } = useI18n();
  const spec = CONSOLES[rom.consoleId];
  const isDs = rom.consoleId === 'ds';

  const chassisRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const bezelRef = useRef<HTMLDivElement>(null);
  const nativeViewportRef = useRef<HTMLDivElement>(null);
  const editPanelRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const isNativePlayer = isNativeAndroid();
  const dsTopCanvasRef = useRef<HTMLCanvasElement>(null);
  const dsBottomCanvasRef = useRef<HTMLCanvasElement>(null);
  const dsBottomPaneRef = useRef<HTMLDivElement>(null);
  const deckRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<EmulatorEngine | null>(null);
  const sessionStartRef = useRef<number>(Date.now());
  const playTimeBaseRef = useRef<number>(rom.playTimeSeconds);
  const lastQuickSaveAtRef = useRef<number | null>(null);
  const autoSavingRef = useRef<boolean>(false);
  const exitingRef = useRef<boolean>(false);
  const historyGuardRef = useRef<boolean>(false);

  const [viewport, setViewport] = useState(getCurrentViewport);
  const [stageSize, setStageSize] = useState<{ width: number; height: number }>(
    () => ({
      width: Math.min(window.innerWidth, 540),
      height: window.innerHeight,
    })
  );
  const [orientationOverride, setOrientationOverride] =
    useState<OrientationMode | null>(null);
  const orientation: OrientationMode =
    orientationOverride ?? viewport.autoOrientation;

  const [shellTheme, setShellTheme] = useState<ShellThemeId>(
    rom.preferredShell ?? settings.defaultShell
  );
  const [screenFilter, setScreenFilter] = useState<ScreenFilter>(
    settings.screenFilter
  );
  const [dsScreenMode, setDsScreenMode] = useState<DsScreenMode>('both');
  const [megaDrivePadMode, setMegaDrivePadMode] = useState<MegaDrivePadMode>(
    rom.megaDrivePadMode ?? '3btn'
  );
  const [n64RenderMode, setN64RenderMode] = useState<N64RenderMode>(
    rom.n64RenderMode ?? 'auto'
  );
  const [ps1PadMode, setPs1PadMode] = useState<Ps1PadMode>(
    rom.ps1PadMode ?? 'standard'
  );
  const [diskInfo, setDiskInfo] = useState<{ total: number; current: number }>({
    total: 1,
    current: 0,
  });
  const [status, setStatus] = useState<'loading' | 'running' | 'error'>('loading');
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [fastForward, setFastForward] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  const [muted, setMuted] = useState(settings.volume <= 0.001);
  const [isFullscreen, setIsFullscreen] = useState(() => isNativeAndroid());
  const canFullscreen =
    isNativeAndroid() ||
    (typeof document !== 'undefined' && Boolean(document.fullscreenEnabled));
  const [menuOpen, setMenuOpen] = useState(false);
  const [exitConfirmOpen, setExitConfirmOpen] = useState(false);
  const [savingBeforeExit, setSavingBeforeExit] = useState(false);
  const [showDsMobileWebTip, setShowDsMobileWebTip] = useState(() => {
    if (isNativeAndroid() || !isDs || !isMobileAndroidBrowser()) return false;
    try {
      return sessionStorage.getItem('serom-web-ds-tip-dismissed') !== '1';
    } catch {
      return true;
    }
  });
  const [stylusDot, setStylusDot] = useState<{ x: number; y: number } | null>(
    null
  );
  const activeStylusPointerRef = useRef<number | null>(null);
  const [editMode, setEditMode] = useState(false);
  const [editPanelGhost, setEditPanelGhost] = useState(false);
  const [editPanelPos, setEditPanelPos] = useState<{ x: number; y: number } | null>(
    null
  );
  const [movingEditPanel, setMovingEditPanel] = useState(false);
  const [selectedGroup, setSelectedGroup] = useState<ControlGroupId>('dpad');
  const [draggingGroup, setDraggingGroup] = useState<ControlGroupId | null>(null);
  const [snapGuides, setSnapGuides] = useState<{
    x: number | null;
    mirrorX: number | null;
    y: number | null;
  }>({ x: null, mirrorX: null, y: null });
  const [saveStates, setSaveStates] = useState<SaveStateEntry[]>([]);
  const [activeCheatsCount, setActiveCheatsCount] = useState(0);
  const [touchHiddenByGamepad, setTouchHiddenByGamepad] = useState(
    () => settings.hideTouchOnGamepad && hasAnyConnectedGamepad()
  );
  const [reloadNonce, setReloadNonce] = useState(0);
  const [heldButtonsList, setHeldButtonsList] = useState<RetroButton[]>([]);

  const [webSkinHoleRect, setWebSkinHoleRect] = useState<{
    left: number;
    top: number;
    width: number;
    height: number;
  } | null>(null);
  const [webSkinSubRects, setWebSkinSubRects] = useState<number[]>([]);

  const parsedCommunitySkin = useMemo(() => {
    if (!installedSkin || installedSkin.consoleId !== rom.consoleId) {
      return null;
    }
    return parseCommunitySkin(
      installedSkin,
      isNativePlayer ? resolveNativeFileUrl : (url) => url
    );
  }, [isNativePlayer, installedSkin, rom.consoleId]);

  const activeSkinRep = useMemo(() => {
    if (
      !parsedCommunitySkin ||
      settings.useImportedSkin === false ||
      editMode ||
      touchHiddenByGamepad
    ) {
      return null;
    }
    return orientation === 'landscape'
      ? parsedCommunitySkin.landscape
      : parsedCommunitySkin.portrait;
  }, [
    parsedCommunitySkin,
    settings.useImportedSkin,
    editMode,
    touchHiddenByGamepad,
    orientation,
  ]);

  const isCommunitySkinActive = Boolean(activeSkinRep);

  const effectiveNativeDsMode: NativeDsLayoutMode =
    isDs && activeSkinRep ? activeSkinRep.dsLayoutMode : dsScreenMode;

  const skinOrientationHintShownRef = useRef(false);
  useEffect(() => {
    if (skinOrientationHintShownRef.current) return;
    if (
      !parsedCommunitySkin ||
      settings.useImportedSkin === false ||
      status !== 'running' ||
      touchHiddenByGamepad
    ) {
      return;
    }
    if (
      orientation === 'portrait' &&
      !parsedCommunitySkin.portrait &&
      parsedCommunitySkin.landscape
    ) {
      skinOrientationHintShownRef.current = true;
      onNotify(
        t.skins.landscapeOnlyHintToast(parsedCommunitySkin.meta.name),
        3200
      );
    } else if (
      orientation === 'landscape' &&
      !parsedCommunitySkin.landscape &&
      parsedCommunitySkin.portrait
    ) {
      skinOrientationHintShownRef.current = true;
      onNotify(
        t.skins.portraitOnlyHintToast(parsedCommunitySkin.meta.name),
        3200
      );
    }
  }, [
    parsedCommunitySkin,
    settings.useImportedSkin,
    status,
    touchHiddenByGamepad,
    orientation,
    onNotify,
    t,
  ]);

  const port0SourcesRef = useRef<
    Record<'touch' | 'combo' | 'hold' | 'keyboard' | 'pad0', Set<RetroButton>>
  >({
    touch: new Set(),
    combo: new Set(),
    hold: new Set(),
    keyboard: new Set(),
    pad0: new Set(),
  });
  const sentPort0Ref = useRef<Set<RetroButton>>(new Set());
  const sentPort1Ref = useRef<Set<RetroButton>>(new Set());

  const [layout, setLayout] = useState<ConsoleControlLayout>(() =>
    computeIdealLayout(
      rom.consoleId,
      orientation,
      viewport.width,
      viewport.height
    )
  );

  const activeFaceLayout: FaceButtonsLayout =
    rom.consoleId === 'md'
      ? megaDrivePadMode === '6btn'
        ? 'md-6'
        : 'md-3'
      : spec.faceLayout;

  const hasLeftStick =
    rom.consoleId === 'n64' ||
    rom.consoleId === 'psp' ||
    (rom.consoleId === 'ps1' && ps1PadMode === 'analog');
  const hasRightStick = rom.consoleId === 'ps1' && ps1PadMode === 'analog';
  const hasComboLR = Boolean(spec.hasShoulders && layout.showComboLR);

  const visibleGroups = useMemo<ControlGroupId[]>(() => {
    const list: ControlGroupId[] = ['dpad', 'ab', 'system'];
    if (spec.hasShoulders) {
      list.push('shoulderLeft', 'shoulderRight');
    }
    if (hasComboLR) list.push('comboLR');
    if (hasLeftStick) list.push('stickLeft');
    if (hasRightStick) list.push('stickRight');
    return list;
  }, [spec.hasShoulders, hasComboLR, hasLeftStick, hasRightStick]);

  useEffect(() => {
    if (!visibleGroups.includes(selectedGroup)) {
      setSelectedGroup('dpad');
    }
  }, [visibleGroups, selectedGroup]);

  const groupLabels: Record<ControlGroupId, string> = {
    dpad: t.player.groupDpad,
    ab:
      activeFaceLayout === 'abxy-diamond'
        ? t.player.groupAbxy
        : activeFaceLayout === 'ps1-diamond'
          ? t.player.groupPs1
          : activeFaceLayout === 'md-3'
            ? t.player.groupMd3
            : activeFaceLayout === 'md-6'
              ? t.player.groupMd6
              : activeFaceLayout === 'gg-12'
                ? t.player.groupGg12
                : activeFaceLayout === 'n64'
                  ? t.player.groupN64
                  : t.player.groupAb,
    shoulderLeft:
      rom.consoleId === 'ps1'
        ? t.player.groupShoulderLeftPs1
        : t.player.groupShoulderLeft,
    shoulderRight:
      rom.consoleId === 'ps1'
        ? t.player.groupShoulderRightPs1
        : t.player.groupShoulderRight,
    stickLeft: t.player.groupStickLeft,
    stickRight: t.player.groupStickRight,
    comboLR: t.player.groupComboLR,
    system:
      spec.systemLayout === 'start-only' || spec.systemLayout === 'n64-start'
        ? t.player.groupStartMenu
        : t.player.groupStartSelect,
  };

  const dsModeToast = useCallback(
    (mode: DsScreenMode) =>
      mode === 'both'
        ? t.toasts.dsBothToast
        : mode === 'top'
          ? t.toasts.dsTopToast
          : t.toasts.dsBottomToast,
    [t]
  );

  // Suivi redimensionnement / rotation physique d'écran + état plein écran
  useEffect(() => {
    const handleResize = () => {
      setViewport((prev) => {
        const next = getCurrentViewport();
        if (next.autoOrientation !== prev.autoOrientation) {
          setOrientationOverride(null);
        }
        return next;
      });
    };
    const handleFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
      setViewport(getCurrentViewport());
    };
    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', handleResize);
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleResize);
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
  }, []);

  // Observation exacte des dimensions de la scène console (.shell-stage)
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const measure = () => {
      const rect = stage.getBoundingClientRect();
      if (rect.width > 32 && rect.height > 32) {
        setStageSize((prev) =>
          Math.abs(prev.width - rect.width) > 0.5 ||
          Math.abs(prev.height - rect.height) > 0.5
            ? { width: rect.width, height: rect.height }
            : prev
        );
      }
    };

    measure();
    const observer =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(measure)
        : null;
    observer?.observe(stage);
    return () => observer?.disconnect();
  }, [orientation]);

  // Chargement immédiat de la Forme idéale puis éventuel profil sauvegardé (avec migration douce)
  useEffect(() => {
    let cancelled = false;
    const ideal = computeIdealLayout(
      rom.consoleId,
      orientation,
      viewport.width,
      viewport.height
    );
    setLayout(ideal);
    void (async () => {
      const saved = await getSavedLayout(rom.consoleId, orientation);
      if (cancelled || !saved) return;
      setLayout(normalizeControlLayout(saved, ideal, rom.consoleId));
    })();
    return () => {
      cancelled = true;
    };
  }, [rom.consoleId, orientation, viewport.width, viewport.height]);

  const refreshSaveStates = useCallback(async () => {
    const items = await listSaveStates(rom.id);
    setSaveStates(items);
  }, [rom.id]);

  useEffect(() => {
    void refreshSaveStates();
  }, [refreshSaveStates]);

  useEffect(() => {
    let cancelled = false;
    void listCheats(rom.id).then((items) => {
      if (!cancelled) {
        setActiveCheatsCount(items.filter((c) => c.enabled).length);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [rom.id]);

  // Synchronisation automatique du mode plein écran manette (au lancement, à la connexion/déconnexion et à la fermeture du menu Pause)
  const prevMenuOpenRef = useRef(menuOpen);
  useEffect(() => {
    if (!settings.hideTouchOnGamepad) {
      setTouchHiddenByGamepad(false);
      return;
    }
    const syncConnected = () => {
      setTouchHiddenByGamepad(hasAnyConnectedGamepad());
    };
    if (hasAnyConnectedGamepad()) {
      setTouchHiddenByGamepad(true);
    }
    window.addEventListener('gamepadconnected', syncConnected);
    window.addEventListener('gamepaddisconnected', syncConnected);
    return () => {
      window.removeEventListener('gamepadconnected', syncConnected);
      window.removeEventListener('gamepaddisconnected', syncConnected);
    };
  }, [settings.hideTouchOnGamepad]);

  useEffect(() => {
    const wasOpen = prevMenuOpenRef.current;
    prevMenuOpenRef.current = menuOpen;
    if (
      wasOpen &&
      !menuOpen &&
      settings.hideTouchOnGamepad &&
      hasAnyConnectedGamepad()
    ) {
      setTouchHiddenByGamepad(true);
    }
  }, [menuOpen, settings.hideTouchOnGamepad]);

  const persistProgress = useCallback(async () => {
    const engine = engineRef.current;
    if (engine?.active) {
      if (engine.saveSramNative) {
        const res = await engine.saveSramNative(rom.id);
        if (res.saved) {
          const updatedSram = await updateRomMetadata(rom.id, {
            hasSram: true,
            sramUpdatedAt: Date.now(),
          });
          if (updatedSram) onRomUpdated(updatedSram);
        }
      } else {
        const sram = await engine.readSram();
        if (sram) {
          await saveSram(rom.id, sram);
        }
      }
    }
    const elapsed = Math.floor((Date.now() - sessionStartRef.current) / 1000);
    if (elapsed >= 5) {
      const nextSeconds = playTimeBaseRef.current + elapsed;
      playTimeBaseRef.current = nextSeconds;
      sessionStartRef.current = Date.now();
      const updated = await updateRomMetadata(rom.id, {
        playTimeSeconds: nextSeconds,
        lastPlayedAt: Date.now(),
      });
      if (updated) onRomUpdated(updated);
    }
  }, [rom.id, onRomUpdated]);

  const saveAutoState = useCallback(async (): Promise<boolean> => {
    if (!settings.autoSaveEnabled || autoSavingRef.current) return false;
    const engine = engineRef.current;
    if (!engine?.active) return false;
    autoSavingRef.current = true;
    try {
      const now = Date.now();
      const stateId = getAutoSaveStateId(rom.id);
      if (engine.saveStateNative) {
        const { nativePath, thumbnailDataUrl } = await engine.saveStateNative(
          rom.id,
          stateId
        );
        const entry: SaveStateEntry = {
          id: stateId,
          romId: rom.id,
          slot: 0,
          label: 'Auto',
          isAuto: true,
          createdAt: now,
          nativePath,
          thumbnailDataUrl,
        };
        await putSaveStateMetadataOnly(entry);
      } else {
        const { stateBlob, thumbnailDataUrl } = await engine.saveState();
        const entry: SaveStateEntry = {
          id: stateId,
          romId: rom.id,
          slot: 0,
          label: 'Auto',
          isAuto: true,
          createdAt: now,
          stateBlob,
          thumbnailDataUrl,
        };
        await putSaveState(entry);
      }
      lastQuickSaveAtRef.current = now;
      return true;
    } catch {
      return false;
    } finally {
      autoSavingRef.current = false;
    }
  }, [rom.id, settings.autoSaveEnabled]);

  // Lancement du moteur (Nostalgist WebAssembly sur Web ; LibretroDroid natif sur Android)
  useEffect(() => {
    let cancelled = false;
    const engine = createEmulatorEngine();
    engineRef.current = engine;
    sessionStartRef.current = Date.now();

    setStatus('loading');
    setErrorMessage('');
    setFastForward(false);
    setUserPaused(false);

    void (async () => {
      try {
        const record = await getRomRecord(rom.id);
        if (!record) {
          throw new Error(t.player.cartridgeNotFound);
        }
        const [romData, sramBlob, biosFiles] = await Promise.all([
          engine.kind === 'web-wasm'
            ? loadRomBinary(record)
            : Promise.resolve(undefined),
          getSram(rom.id),
          record.consoleId === 'ds' ? getAllBiosFiles() : Promise.resolve([]),
        ]);
        if (cancelled || (!canvasRef.current && engine.kind === 'web-wasm')) return;

        const vpRect = nativeViewportRef.current?.getBoundingClientRect();
        const initialViewportRect =
          vpRect && vpRect.width > 32 && vpRect.height > 32
            ? {
                left: vpRect.left,
                top: vpRect.top,
                width: vpRect.width,
                height: vpRect.height,
                devicePixelRatio: window.devicePixelRatio || 1,
              }
            : undefined;

        await engine.launch({
          canvas: canvasRef.current as HTMLCanvasElement,
          consoleId: record.consoleId,
          romId: record.id,
          fileName: record.fileName,
          romData,
          romPath: record.nativePath,
          companionFiles: record.companionFiles,
          sramBlob,
          biosFiles,
          megaDrivePadMode,
          n64RenderMode,
          ps1PadMode,
          screenFilter,
          dsScreenMode: effectiveNativeDsMode,
          orientation,
          initialViewportRect,
          volume: muted ? 0 : settings.volume,
          fastForwardRatio: settings.fastForwardSpeed,
        });

        if (cancelled) {
          await engine.destroy();
          return;
        }

        setStatus('running');
        if (engine.getLaunchWarning?.() === 'libcrypt_missing_sbi') {
          onNotify(t.toasts.ps1LibCryptMissingSbi, 7500);
        }
        if (record.consoleId === 'ps1' && engine.getDiskInfo) {
          void engine
            .getDiskInfo()
            .then((info) => {
              if (!cancelled) setDiskInfo(info);
            })
            .catch(() => undefined);
        }
        if (initialSaveState && reloadNonce === 0) {
          try {
            await new Promise<void>((resolve) =>
              requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
            );
            if (!cancelled && engine.active) {
              if (engine.loadStateNative) {
                await engine.loadStateNative(rom.id, initialSaveState.id);
              } else {
                const stateBlob = await loadSaveStateBlob(initialSaveState);
                await engine.loadState(stateBlob);
              }
              onNotify(t.toasts.stateLoaded);
            }
          } catch {
            onNotify(t.toasts.stateLoadOnStartError);
          }
        } else if (!skipAutoResume && settings.autoSaveEnabled && reloadNonce === 0) {
          try {
            const autoEntry = await getAutoSaveState(rom.id);
            if (autoEntry && !cancelled && engine.active) {
              await new Promise<void>((resolve) =>
                requestAnimationFrame(() =>
                  requestAnimationFrame(() => resolve())
                )
              );
              if (!cancelled && engine.active) {
                if (engine.loadStateNative) {
                  await engine.loadStateNative(rom.id, autoEntry.id);
                } else {
                  const stateBlob = await loadSaveStateBlob(autoEntry);
                  await engine.loadState(stateBlob);
                }
                onNotify(t.toasts.autoResumed, 2200);
              }
            }
          } catch {
            // Repli silencieux : la cartouche démarre normalement si l'auto-save est incompatible
          }
        }
        // Application automatique des codes de triche actifs enregistrés pour ce jeu
        if (!cancelled && engine.active && engine.applyCheats) {
          try {
            const savedCheats = await listCheats(rom.id);
            if (!cancelled && engine.active) {
              setActiveCheatsCount(savedCheats.filter((c) => c.enabled).length);
              if (savedCheats.length > 0) {
                await engine.applyCheats(savedCheats);
              }
            }
          } catch {
            // Repli silencieux si un code est rejeté par le cœur
          }
        }
        const updated = await updateRomMetadata(rom.id, {
          lastPlayedAt: Date.now(),
        });
        if (updated) onRomUpdated(updated);
      } catch (err) {
        if (cancelled) return;
        setStatus('error');
        setErrorMessage(
          err instanceof Error ? err.message : t.player.cannotStartEmulator
        );
      }
    })();

    const autoSaveTimer = window.setInterval(() => {
      void persistProgress();
    }, 25000);

    const handleVisibility = () => {
      if (document.hidden) {
        void persistProgress();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      cancelled = true;
      window.clearInterval(autoSaveTimer);
      document.removeEventListener('visibilitychange', handleVisibility);
      void (async () => {
        if (!exitingRef.current) {
          await Promise.race([
            persistProgress(),
            new Promise<void>((resolve) => window.setTimeout(resolve, 600)),
          ]).catch(() => undefined);
        }
        await engine.destroy();
      })();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rom.id, reloadNonce]);

  const clearAllInputSources = useCallback(() => {
    port0SourcesRef.current.touch.clear();
    port0SourcesRef.current.combo.clear();
    port0SourcesRef.current.hold.clear();
    port0SourcesRef.current.keyboard.clear();
    port0SourcesRef.current.pad0.clear();
    sentPort0Ref.current.clear();
    sentPort1Ref.current.clear();
    setHeldButtonsList([]);
  }, []);

  useEffect(() => {
    const engine = engineRef.current;
    if (!engine?.active) return;
    if (exitingRef.current || userPaused || menuOpen || editMode || exitConfirmOpen) {
      clearAllInputSources();
      engine.releaseAllButtons();
      engine.pause();
    } else {
      engine.resume();
    }
  }, [userPaused, menuOpen, editMode, exitConfirmOpen, clearAllInputSources]);

  // Transparence WebView + découpe exacte de la coque autour de GLRetroView (Android natif)
  useEffect(() => {
    if (!isNativePlayer || status !== 'running') {
      document.documentElement.classList.remove('is-native-playing');
      document.body.classList.remove('is-native-playing');
      return;
    }

    document.documentElement.classList.add('is-native-playing');
    document.body.classList.add('is-native-playing');

    // Quand un skin communautaire est actif, DeltaSkinOverlay calcule et synchronise le viewport OpenGL exact
    if (isCommunitySkinActive) {
      return () => {
        document.documentElement.classList.remove('is-native-playing');
        document.body.classList.remove('is-native-playing');
      };
    }

    // Réinitialise d'éventuels sous-écrans DS multi-quads quand on revient sur la coque standard
    engineRef.current?.setSubScreenRects?.([]);

    const syncNativeViewport = () => {
      const vp = nativeViewportRef.current;
      const chassis = chassisRef.current;
      if (!vp || !chassis) return;
      const vpRect = vp.getBoundingClientRect();
      const chRect = chassis.getBoundingClientRect();
      if (vpRect.width < 32 || vpRect.height < 32) return;

      const holeLeft = Math.max(0, vpRect.left - chRect.left);
      const holeTop = Math.max(0, vpRect.top - chRect.top);
      const holeRight = Math.min(chRect.width, vpRect.right - chRect.left);
      const holeBottom = Math.min(chRect.height, vpRect.bottom - chRect.top);

      chassis.style.setProperty('--hole-left', `${holeLeft.toFixed(1)}px`);
      chassis.style.setProperty('--hole-top', `${holeTop.toFixed(1)}px`);
      chassis.style.setProperty('--hole-right', `${holeRight.toFixed(1)}px`);
      chassis.style.setProperty('--hole-bottom', `${holeBottom.toFixed(1)}px`);

      const bezel = bezelRef.current;
      if (bezel) {
        const bzRect = bezel.getBoundingClientRect();
        const bzLeft = Math.max(0, vpRect.left - bzRect.left);
        const bzTop = Math.max(0, vpRect.top - bzRect.top);
        const bzRight = Math.min(bzRect.width, vpRect.right - bzRect.left);
        const bzBottom = Math.min(bzRect.height, vpRect.bottom - bzRect.top);
        bezel.style.setProperty('--bezel-hole-left', `${bzLeft.toFixed(1)}px`);
        bezel.style.setProperty('--bezel-hole-top', `${bzTop.toFixed(1)}px`);
        bezel.style.setProperty('--bezel-hole-right', `${bzRight.toFixed(1)}px`);
        bezel.style.setProperty('--bezel-hole-bottom', `${bzBottom.toFixed(1)}px`);
      }

      engineRef.current?.setViewportRect?.({
        left: vpRect.left,
        top: vpRect.top,
        width: vpRect.width,
        height: vpRect.height,
        devicePixelRatio: window.devicePixelRatio || 1,
      });
    };

    const rafId = requestAnimationFrame(() => {
      syncNativeViewport();
      requestAnimationFrame(syncNativeViewport);
    });
    const observer =
      typeof ResizeObserver !== 'undefined' && nativeViewportRef.current
        ? new ResizeObserver(syncNativeViewport)
        : null;
    if (nativeViewportRef.current) {
      observer?.observe(nativeViewportRef.current);
    }
    window.addEventListener('resize', syncNativeViewport);

    return () => {
      cancelAnimationFrame(rafId);
      observer?.disconnect();
      window.removeEventListener('resize', syncNativeViewport);
      document.documentElement.classList.remove('is-native-playing');
      document.body.classList.remove('is-native-playing');
    };
  }, [
    isNativePlayer,
    status,
    stageSize,
    orientation,
    dsScreenMode,
    layout.screenRatio,
    touchHiddenByGamepad,
    shellTheme,
    isCommunitySkinActive,
  ]);

  // Synchronisation dynamique du layout DS et du filtre OpenGL ES sur LibretroDroid
  useEffect(() => {
    if (!isNativePlayer || !isDs || status !== 'running') return;
    engineRef.current?.setDsScreenLayout?.(effectiveNativeDsMode, orientation);
  }, [isNativePlayer, isDs, status, effectiveNativeDsMode, orientation]);

  useEffect(() => {
    if (!isNativePlayer || status !== 'running') return;
    engineRef.current?.setScreenFilter?.(screenFilter);
  }, [isNativePlayer, status, screenFilter]);

  // Synchronisation DS Web uniquement (recopie 60 ips du canvas melonDS WebAssembly)
  useEffect(() => {
    if (!isDs || status !== 'running' || isNativePlayer) return;
    const srcCanvas = canvasRef.current;
    if (!srcCanvas) return;

    const syncSourceCss = () => {
      const dpr = window.devicePixelRatio || 1;
      const w = srcCanvas.width > 0 ? srcCanvas.width : 256 * 3;
      const h = srcCanvas.height > 0 ? srcCanvas.height : 384 * 3;
      srcCanvas.style.position = 'fixed';
      srcCanvas.style.left = '0px';
      srcCanvas.style.top = '0px';
      srcCanvas.style.width = `${w / dpr}px`;
      srcCanvas.style.height = `${h / dpr}px`;
      srcCanvas.style.opacity = '0';
      srcCanvas.style.pointerEvents = 'none';
      srcCanvas.style.zIndex = '-1';
    };

    syncSourceCss();
    window.addEventListener('resize', syncSourceCss);

    let rafId = 0;
    const blitScreens = () => {
      const sw = srcCanvas.width;
      const sh = srcCanvas.height;
      const halfH = Math.floor(sh / 2);

      if (sw > 0 && halfH > 0) {
        const topCanvas = dsTopCanvasRef.current;
        if (topCanvas && dsScreenMode !== 'bottom') {
          const topCtx = topCanvas.getContext('2d', { alpha: false });
          if (topCtx) {
            topCtx.imageSmoothingEnabled = false;
            topCtx.drawImage(
              srcCanvas,
              0,
              0,
              sw,
              halfH,
              0,
              0,
              topCanvas.width,
              topCanvas.height
            );
          }
        }

        const bottomCanvas = dsBottomCanvasRef.current;
        if (bottomCanvas && dsScreenMode !== 'top') {
          const bottomCtx = bottomCanvas.getContext('2d', { alpha: false });
          if (bottomCtx) {
            bottomCtx.imageSmoothingEnabled = false;
            bottomCtx.drawImage(
              srcCanvas,
              0,
              halfH,
              sw,
              halfH,
              0,
              0,
              bottomCanvas.width,
              bottomCanvas.height
            );
          }
        }
      }

      rafId = requestAnimationFrame(blitScreens);
    };

    rafId = requestAnimationFrame(blitScreens);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', syncSourceCss);
    };
  }, [isDs, status, dsScreenMode, orientation]);

  const syncPort0Aggregate = useCallback(() => {
    const engine = engineRef.current;
    if (!engine?.active || userPaused || menuOpen || editMode || exitConfirmOpen) {
      return;
    }
    const sources = port0SourcesRef.current;
    const next = new Set<RetroButton>();
    sources.touch.forEach((b) => next.add(b));
    sources.combo.forEach((b) => next.add(b));
    sources.hold.forEach((b) => next.add(b));
    sources.keyboard.forEach((b) => next.add(b));
    sources.pad0.forEach((b) => next.add(b));

    const prev = sentPort0Ref.current;
    for (const btn of next) {
      if (!prev.has(btn)) engine.pressDown(btn, 0);
    }
    for (const btn of prev) {
      if (!next.has(btn)) engine.pressUp(btn, 0);
    }
    sentPort0Ref.current = next;
  }, [userPaused, menuOpen, editMode, exitConfirmOpen]);

  const handleButtonChange = useCallback(
    (button: RetroButton, pressed: boolean) => {
      if (userPaused || menuOpen || editMode || exitConfirmOpen) return;
      if (pressed) {
        port0SourcesRef.current.touch.add(button);
      } else {
        port0SourcesRef.current.touch.delete(button);
      }
      syncPort0Aggregate();
    },
    [userPaused, menuOpen, editMode, exitConfirmOpen, syncPort0Aggregate]
  );

  const handleComboLRChange = useCallback(
    (pressed: boolean) => {
      if (userPaused || menuOpen || editMode || exitConfirmOpen) return;
      port0SourcesRef.current.combo = pressed
        ? new Set<RetroButton>(['l', 'r'])
        : new Set<RetroButton>();
      syncPort0Aggregate();
    },
    [userPaused, menuOpen, editMode, exitConfirmOpen, syncPort0Aggregate]
  );

  const handleClearHeldButtons = useCallback(() => {
    if (port0SourcesRef.current.hold.size === 0) return;
    port0SourcesRef.current.hold.clear();
    setHeldButtonsList([]);
    syncPort0Aggregate();
    triggerHaptic(settings.hapticsEnabled, 8);
    onNotify(t.controlsAdvanced.holdClearedAllToast, 1800);
  }, [syncPort0Aggregate, settings.hapticsEnabled, onNotify, t]);

  const handleTouchPulse = useCallback(() => {
    triggerHaptic(settings.hapticsEnabled, 9);
  }, [settings.hapticsEnabled]);

  const handleAnalogChange = useCallback(
    (stick: AnalogStickId, x: number, y: number) => {
      const engine = engineRef.current;
      if (!engine?.active || userPaused || menuOpen || editMode || exitConfirmOpen) return;
      engine.sendAnalog?.(stick, x, y);
    },
    [userPaused, menuOpen, editMode, exitConfirmOpen]
  );

  const handleLeftStickChange = useCallback(
    (x: number, y: number) => {
      handleAnalogChange('left', x, y);
    },
    [handleAnalogChange]
  );

  const handleRightStickChange = useCallback(
    (x: number, y: number) => {
      handleAnalogChange('right', x, y);
    },
    [handleAnalogChange]
  );

  const handleChangePs1PadMode = useCallback(
    (mode: Ps1PadMode) => {
      if (mode === ps1PadMode) return;
      setPs1PadMode(mode);
      void updateRomMetadata(rom.id, { ps1PadMode: mode });
      onRomUpdated({ ...rom, ps1PadMode: mode });
      void engineRef.current?.setPs1PadMode?.(mode);
      triggerHaptic(settings.hapticsEnabled, 10);
      onNotify(
        mode === 'analog'
          ? t.toasts.ps1PadAnalogEnabled
          : t.toasts.ps1PadStandardEnabled
      );
    },
    [ps1PadMode, rom, onRomUpdated, settings.hapticsEnabled, onNotify, t]
  );

  const handleToggleFastForward = useCallback(() => {
    const engine = engineRef.current;
    if (!engine?.active) return;
    const next = engine.toggleFastForward();
    setFastForward(next);
    triggerHaptic(settings.hapticsEnabled, 12);
    playUiTone(settings.soundEffectsEnabled, 'tap');
    onNotify(
      next
        ? t.toasts.fastForwardOn(settings.fastForwardSpeed)
        : t.toasts.normalSpeed
    );
  }, [
    settings.fastForwardSpeed,
    settings.hapticsEnabled,
    settings.soundEffectsEnabled,
    onNotify,
    t,
  ]);

  const handleCycleDsScreenMode = useCallback(() => {
    const order: DsScreenMode[] = ['both', 'top', 'bottom'];
    setDsScreenMode((prev) => {
      const next = order[(order.indexOf(prev) + 1) % order.length];
      triggerHaptic(settings.hapticsEnabled, 10);
      playUiTone(settings.soundEffectsEnabled, 'tap');
      onNotify(dsModeToast(next));
      return next;
    });
  }, [settings.hapticsEnabled, settings.soundEffectsEnabled, onNotify, dsModeToast]);

  // Pont tactile/souris unifié sur l'écran inférieur DS (identique en portrait,
  // en côte à côte horizontal ou en mode écran tactile unique)
  const mapToDsCanvasClientCoords = (
    pane: HTMLDivElement,
    clientX: number,
    clientY: number
  ): { x: number; y: number } | null => {
    const srcCanvas = canvasRef.current;
    if (!srcCanvas || srcCanvas.width <= 0 || srcCanvas.height <= 0) return null;

    const paneRect = pane.getBoundingClientRect();
    if (paneRect.width <= 0 || paneRect.height <= 0) return null;

    const u = Math.max(0, Math.min(1, (clientX - paneRect.left) / paneRect.width));
    const v = Math.max(0, Math.min(1, (clientY - paneRect.top) / paneRect.height));

    // L'écran tactile DS correspond toujours à la moitié basse (v ∈ [0.5, 1]) du flux melonDS
    const dsU = u;
    const dsV = 0.5 + v * 0.5;

    const srcRect = srcCanvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    return {
      x: srcRect.left + (dsU * srcCanvas.width) / dpr,
      y: srcRect.top + (dsV * srcCanvas.height) / dpr,
    };
  };

  const dispatchDsMouseEvent = (
    type: 'mouseenter' | 'mousedown' | 'mousemove' | 'mouseup',
    pane: HTMLDivElement,
    clientX: number,
    clientY: number,
    buttons: number
  ) => {
    const srcCanvas = canvasRef.current;
    if (!srcCanvas) return;
    const mapped = mapToDsCanvasClientCoords(pane, clientX, clientY);
    if (!mapped) return;
    srcCanvas.dispatchEvent(
      new MouseEvent(type, {
        bubbles: type !== 'mouseenter',
        cancelable: true,
        view: window,
        button: 0,
        buttons,
        clientX: mapped.x,
        clientY: mapped.y,
      })
    );
  };

  const updateStylusVisual = (
    pane: HTMLDivElement,
    clientX: number,
    clientY: number
  ) => {
    const rect = pane.getBoundingClientRect();
    setStylusDot({
      x: Math.max(0, Math.min(rect.width, clientX - rect.left)),
      y: Math.max(0, Math.min(rect.height, clientY - rect.top)),
    });
  };

  const handleDsPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (
      !spec.hasTouchScreen ||
      dsScreenMode === 'top' ||
      editMode ||
      menuOpen ||
      exitConfirmOpen
    ) {
      return;
    }
    if (e.pointerType === 'mouse' && e.button !== 0) return;

    const pane = dsBottomPaneRef.current;
    if (!pane) return;

    e.preventDefault();
    e.stopPropagation();
    activeStylusPointerRef.current = e.pointerId;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignorer
    }

    updateStylusVisual(pane, e.clientX, e.clientY);
    if (engineRef.current?.sendTouchPointer) {
      const r = pane.getBoundingClientRect();
      const u = Math.max(0, Math.min(1, (e.clientX - r.left) / Math.max(1, r.width)));
      const v = Math.max(0, Math.min(1, (e.clientY - r.top) / Math.max(1, r.height)));
      engineRef.current.sendTouchPointer(u, v, true);
    } else {
      dispatchDsMouseEvent('mouseenter', pane, e.clientX, e.clientY, 0);
      dispatchDsMouseEvent('mousemove', pane, e.clientX, e.clientY, 0);
      dispatchDsMouseEvent('mousedown', pane, e.clientX, e.clientY, 1);
    }
    if (e.pointerType !== 'mouse') {
      triggerHaptic(settings.hapticsEnabled, 6);
    }
  };

  const handleDsPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!spec.hasTouchScreen || dsScreenMode === 'top') return;
    if (activeStylusPointerRef.current !== e.pointerId) return;
    const pane = dsBottomPaneRef.current;
    if (!pane) return;

    e.preventDefault();
    updateStylusVisual(pane, e.clientX, e.clientY);
    if (engineRef.current?.sendTouchPointer) {
      const r = pane.getBoundingClientRect();
      const u = Math.max(0, Math.min(1, (e.clientX - r.left) / Math.max(1, r.width)));
      const v = Math.max(0, Math.min(1, (e.clientY - r.top) / Math.max(1, r.height)));
      engineRef.current.sendTouchPointer(u, v, true);
    } else {
      dispatchDsMouseEvent('mousemove', pane, e.clientX, e.clientY, 1);
    }
  };

  const handleDsPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!spec.hasTouchScreen) return;
    if (activeStylusPointerRef.current !== e.pointerId) return;
    activeStylusPointerRef.current = null;
    setStylusDot(null);

    const pane = dsBottomPaneRef.current;
    if (!pane) return;
    e.preventDefault();
    if (engineRef.current?.sendTouchPointer) {
      engineRef.current.sendTouchPointer(0, 0, false);
    } else {
      dispatchDsMouseEvent('mouseup', pane, e.clientX, e.clientY, 0);
    }
  };

  // Plein écran immersif automatique + écran allumé pendant les parties sur Android natif
  useEffect(() => {
    if (!isNativeAndroid()) return;
    void setNativeImmersiveMode(true).then((active) => setIsFullscreen(active));
    void setNativeKeepScreenOn(true);
    return () => {
      void setNativeKeepScreenOn(false);
      void setNativeImmersiveMode(false);
      void setNativeScreenOrientation('auto');
    };
  }, []);

  // Pause automatique, reprise auto (1 slot) et sauvegarde SRAM immédiate lors du passage en arrière-plan Android
  useEffect(() => {
    if (!isNativeAndroid()) return;
    return subscribeAndroidAppState((isActive) => {
      const engine = engineRef.current;
      if (!engine?.active) return;
      if (!isActive) {
        engine.releaseAllButtons();
        engine.pause();
        void (async () => {
          if (settings.autoSaveEnabled) {
            await saveAutoState();
          }
          await persistProgress();
        })();
      } else if (!userPaused && !menuOpen && !editMode && !exitConfirmOpen) {
        engine.resume();
      }
    });
  }, [
    userPaused,
    menuOpen,
    editMode,
    exitConfirmOpen,
    persistProgress,
    saveAutoState,
    settings.autoSaveEnabled,
  ]);

  const handleTogglePause = useCallback(() => {
    triggerHaptic(settings.hapticsEnabled, 10);
    playUiTone(settings.soundEffectsEnabled, 'tap');
    setUserPaused((prev) => {
      const next = !prev;
      if (!next) {
        setMenuOpen(false);
        onNotify(t.toasts.gameResumed);
      } else {
        onNotify(t.toasts.gamePaused);
      }
      return next;
    });
  }, [settings.hapticsEnabled, settings.soundEffectsEnabled, onNotify, t]);

  const handleToggleFullscreen = useCallback(async () => {
    if (isNativeAndroid()) {
      const next = await setNativeImmersiveMode(!isFullscreen);
      setIsFullscreen(next);
      triggerHaptic(settings.hapticsEnabled, 10);
      return;
    }
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen({
          navigationUI: 'hide',
        });
        triggerHaptic(settings.hapticsEnabled, 10);
      } else {
        await document.exitFullscreen();
      }
    } catch {
      onNotify(t.toasts.fullscreenPwaTip);
    }
  }, [isFullscreen, settings.hapticsEnabled, onNotify, t]);

  const handleToggleOrientation = useCallback(() => {
    const next: OrientationMode =
      orientation === 'portrait' ? 'landscape' : 'portrait';
    setOrientationOverride(next);
    if (isNativeAndroid()) {
      // Pivote physiquement l'écran Android en paysage/portrait même si la rotation auto est désactivée
      void setNativeScreenOrientation(next);
    }
    triggerHaptic(settings.hapticsEnabled, 10);
    playUiTone(settings.soundEffectsEnabled, 'fit');
    onNotify(
      next === 'landscape' ? t.toasts.landscapeToast : t.toasts.portraitToast
    );
  }, [
    orientation,
    settings.hapticsEnabled,
    settings.soundEffectsEnabled,
    onNotify,
    t,
  ]);

  const handleScreenshot = useCallback(async () => {
    const engine = engineRef.current;
    if (!engine?.active) {
      onNotify(t.toasts.captureUnavailable);
      return;
    }
    const safeTitle = rom.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/gi, '-')
      .replace(/^-|-$/g, '');
    const fileName = `serom-${safeTitle || 'capture'}.png`;

    if (engine.captureAndShareScreenshotNative) {
      try {
        await engine.captureAndShareScreenshotNative(fileName);
        playUiTone(settings.soundEffectsEnabled, 'save');
        onNotify(t.toasts.captureReadyToShare);
      } catch {
        onNotify(t.toasts.captureFailed);
      }
      return;
    }

    if (isNativeAndroid() && typeof engine.captureScreenshotDataUrl === 'function') {
      const dataUrl = engine.captureScreenshotDataUrl();
      if (!dataUrl) {
        onNotify(t.toasts.captureFailed);
        return;
      }
      const base64 = dataUrl.split(',')[1] ?? '';
      await exportBase64File(
        base64,
        fileName,
        'image/png',
        t.toasts.captureShareTitle
      );
      playUiTone(settings.soundEffectsEnabled, 'save');
      onNotify(t.toasts.captureReadyToShare);
      return;
    }

    const blob = await engine.captureScreenshotBlob();
    if (!blob) {
      onNotify(t.toasts.captureFailed);
      return;
    }
    await exportBinaryFile(blob, fileName, 'image/png', t.toasts.captureShareTitle);
    playUiTone(settings.soundEffectsEnabled, 'save');
    onNotify(
      isNativeAndroid() ? t.toasts.captureReadyToShare : t.toasts.captureSaved
    );
  }, [rom.title, settings.soundEffectsEnabled, onNotify, t]);

  // Contrôle clavier (ordinateur)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.code === 'Escape') {
        e.preventDefault();
        if (exitConfirmOpen) {
          setExitConfirmOpen(false);
        } else if (editMode) {
          setEditMode(false);
        } else {
          setMenuOpen((prev) => !prev);
        }
        return;
      }
      if (userPaused || menuOpen || editMode || exitConfirmOpen) return;
      if (e.code === 'Space') {
        e.preventDefault();
        handleToggleFastForward();
        return;
      }
      const mapped = KEYBOARD_MAP[e.code];
      if (mapped) {
        e.preventDefault();
        port0SourcesRef.current.keyboard.add(mapped);
        syncPort0Aggregate();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const mapped = KEYBOARD_MAP[e.code];
      if (mapped) {
        e.preventDefault();
        port0SourcesRef.current.keyboard.delete(mapped);
        syncPort0Aggregate();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [
    userPaused,
    menuOpen,
    editMode,
    exitConfirmOpen,
    handleToggleFastForward,
    syncPort0Aggregate,
  ]);

  const gamepadConfigRef = useRef(gamepadConfig);
  gamepadConfigRef.current = gamepadConfig;
  const resolvedConsoleMapRef = useRef(
    resolveConsoleMappings(rom.consoleId, gamepadConfig)
  );
  resolvedConsoleMapRef.current = resolveConsoleMappings(
    rom.consoleId,
    gamepadConfig
  );
  const toggleFastForwardRef = useRef(handleToggleFastForward);
  toggleFastForwardRef.current = handleToggleFastForward;
  const quickSaveRef = useRef<(() => Promise<boolean>) | null>(null);
  const notifyRef = useRef(onNotify);
  notifyRef.current = onNotify;
  const syncPort0Ref = useRef(syncPort0Aggregate);
  syncPort0Ref.current = syncPort0Aggregate;
  const tRef = useRef(t);
  tRef.current = t;
  const hapticsRef = useRef(settings.hapticsEnabled);
  hapticsRef.current = settings.hapticsEnabled;
  const hideTouchOnGamepadRef = useRef(settings.hideTouchOnGamepad);
  hideTouchOnGamepadRef.current = settings.hideTouchOnGamepad;
  const playUiStateRef = useRef({
    userPaused,
    menuOpen,
    editMode,
    exitConfirmOpen,
    ps1PadMode,
  });
  playUiStateRef.current = {
    userPaused,
    menuOpen,
    editMode,
    exitConfirmOpen,
    ps1PadMode,
  };

  // États persistants de détection de front montant (refs stables : ne jamais réinitialiser à l'ouverture du menu !)
  const gamepadEdgeRef = useRef({
    prevMenuDown: false,
    lastMenuToggleAt: 0,
    selectStartHoldSince: 0,
    selectStartConsumed: false,
    prevFastForwardDown: false,
    prevQuickSaveDown: false,
    prevHoldDown: false,
    holdComboTriggered: false,
    prevPad0GameButtons: new Set<RetroButton>(),
    prevAxesByPort: {
      0: { lx: 0, ly: 0, rx: 0, ry: 0 },
      1: { lx: 0, ly: 0, rx: 0, ry: 0 },
    } as Record<0 | 1, { lx: number; ly: number; rx: number; ry: number }>,
  });

  // Support manettes Bluetooth / USB avancé (remapping par console, raccourcis bonus, zone morte & J1/J2)
  useEffect(() => {
    let rafId = 0;

    const applyDeadzone = (rawX: number, rawY: number, dz: number) => {
      const mag = Math.hypot(rawX, rawY);
      if (mag <= dz) return { x: 0, y: 0 };
      const scaled = Math.min(1, (mag - dz) / Math.max(0.01, 1 - dz));
      const angle = Math.atan2(rawY, rawX);
      return {
        x: Math.max(-1, Math.min(1, Math.cos(angle) * scaled)),
        y: Math.max(-1, Math.min(1, Math.sin(angle) * scaled)),
      };
    };

    const sameBinding = (
      a: { kind: string; index: number; direction?: number } | null | undefined,
      b: { kind: string; index: number; direction?: number } | null | undefined
    ): boolean => {
      if (!a || !b) return false;
      return (
        a.kind === b.kind &&
        a.index === b.index &&
        (a.kind !== 'axis' || a.direction === b.direction)
      );
    };

    const pollGamepad = () => {
      const edge = gamepadEdgeRef.current;
      const ui = playUiStateRef.current;
      const rawPads = navigator.getGamepads ? navigator.getGamepads() : [];
      const connectedPads: Gamepad[] = [];
      for (const p of rawPads) {
        if (p && p.connected) connectedPads.push(p);
      }

      if (connectedPads.length > 0 && !ui.editMode && !ui.exitConfirmOpen) {
        const cfg = gamepadConfigRef.current;
        const consoleMap = resolvedConsoleMapRef.current;
        const slotMap = resolveGamepadPlayerSlots(
          connectedPads,
          cfg.playerAssignments
        );
        const p1Pad = connectedPads.find((p) => slotMap.get(p.index) === 0);
        const p2Pad = isMultiplayerConsole(rom.consoleId)
          ? connectedPads.find((p) => slotMap.get(p.index) === 1)
          : undefined;

        // Raccourci Menu Pause actif même quand le menu est ouvert :
        // touche dédiée OU secours universel L3 + R3 / SELECT + START maintenus 350 ms
        const customMenuDown = Boolean(
          p1Pad && isGamepadBindingActive(p1Pad, cfg.shortcuts.menu)
        );
        const l3r3Down = Boolean(
          p1Pad &&
            (p1Pad.buttons[10]?.pressed || (p1Pad.buttons[10]?.value ?? 0) > 0.5) &&
            (p1Pad.buttons[11]?.pressed || (p1Pad.buttons[11]?.value ?? 0) > 0.5)
        );
        const selStartDown = Boolean(
          p1Pad &&
            (p1Pad.buttons[8]?.pressed || (p1Pad.buttons[8]?.value ?? 0) > 0.5) &&
            (p1Pad.buttons[9]?.pressed || (p1Pad.buttons[9]?.value ?? 0) > 0.5)
        );
        let selStartTriggered = false;
        if (selStartDown) {
          const now = Date.now();
          if (edge.selectStartHoldSince === 0) {
            edge.selectStartHoldSince = now;
          } else if (
            !edge.selectStartConsumed &&
            now - edge.selectStartHoldSince >= 350
          ) {
            edge.selectStartConsumed = true;
            selStartTriggered = true;
          }
        } else {
          edge.selectStartHoldSince = 0;
          edge.selectStartConsumed = false;
        }

        const menuDown = customMenuDown || l3r3Down;
        if ((menuDown && !edge.prevMenuDown) || selStartTriggered) {
          const now = Date.now();
          if (now - edge.lastMenuToggleAt >= 300) {
            edge.lastMenuToggleAt = now;
            setMenuOpen((prev) => !prev);
          }
        }
        edge.prevMenuDown = menuDown;

        if (!ui.userPaused && !ui.menuOpen && engineRef.current?.active) {
          const dz = cfg.deadzone;
          const axisBtnThreshold = Math.max(0.4, dz + 0.25);
          const usesAnalogStick =
            rom.consoleId === 'n64' ||
            rom.consoleId === 'psp' ||
            (rom.consoleId === 'ps1' && ui.ps1PadMode === 'analog');

          const activeShortcutBindings = [
            cfg.shortcuts.menu,
            cfg.shortcuts.fastForward,
            cfg.shortcuts.quickSave,
            cfg.shortcuts.comboLR,
            cfg.shortcuts.hold,
          ];

          const processPortPad = (pad: Gamepad | undefined, port: 0 | 1) => {
            const nextBtns = new Set<RetroButton>();
            let cAxisX = 0;
            let cAxisY = 0;
            let hadInput = false;

            if (pad) {
              for (const [action, binding] of Object.entries(consoleMap)) {
                if (!binding) continue;
                // Sur J1, une touche dédiée à un raccourci système/bonus ne déclenche pas la touche jeu en doublon
                if (
                  port === 0 &&
                  activeShortcutBindings.some((sc) => sameBinding(sc, binding))
                ) {
                  continue;
                }
                if (isGamepadBindingActive(pad, binding, axisBtnThreshold)) {
                  hadInput = true;
                  if (action === 'cUp') cAxisY -= 1;
                  else if (action === 'cDown') cAxisY += 1;
                  else if (action === 'cLeft') cAxisX -= 1;
                  else if (action === 'cRight') cAxisX += 1;
                  else nextBtns.add(action as RetroButton);
                }
              }

              // Raccourcis bonus sur J1 uniquement
              if (port === 0) {
                const ffDown = isGamepadBindingActive(
                  pad,
                  cfg.shortcuts.fastForward
                );
                if (ffDown && !edge.prevFastForwardDown) {
                  toggleFastForwardRef.current();
                }
                edge.prevFastForwardDown = ffDown;

                const saveDown = isGamepadBindingActive(
                  pad,
                  cfg.shortcuts.quickSave
                );
                if (saveDown && !edge.prevQuickSaveDown) {
                  void quickSaveRef.current?.();
                }
                edge.prevQuickSaveDown = saveDown;

                if (isGamepadBindingActive(pad, cfg.shortcuts.comboLR)) {
                  nextBtns.add('l');
                  nextBtns.add('r');
                  hadInput = true;
                }

                // Touche Maintien (Hold) : Hold + touche => verrouille/déverrouille ; Hold seul => libère tout
                const holdDown = isGamepadBindingActive(pad, cfg.shortcuts.hold);
                if (holdDown) {
                  hadInput = true;
                  for (const b of nextBtns) {
                    if (!edge.prevPad0GameButtons.has(b)) {
                      edge.holdComboTriggered = true;
                      const holdSet = port0SourcesRef.current.hold;
                      const label = getRetroButtonDisplayName(rom.consoleId, b);
                      if (holdSet.has(b)) {
                        holdSet.delete(b);
                        notifyRef.current(
                          tRef.current.controlsAdvanced.holdReleasedToast(label),
                          1700
                        );
                      } else {
                        holdSet.add(b);
                        notifyRef.current(
                          tRef.current.controlsAdvanced.holdLockedToast(label),
                          1700
                        );
                      }
                      triggerHaptic(hapticsRef.current, 8);
                      setHeldButtonsList(Array.from(holdSet));
                    }
                  }
                } else {
                  if (
                    edge.prevHoldDown &&
                    !edge.holdComboTriggered &&
                    port0SourcesRef.current.hold.size > 0
                  ) {
                    port0SourcesRef.current.hold.clear();
                    setHeldButtonsList([]);
                    triggerHaptic(hapticsRef.current, 8);
                    notifyRef.current(
                      tRef.current.controlsAdvanced.holdClearedAllToast,
                      1700
                    );
                  }
                  if (edge.prevHoldDown) {
                    edge.holdComboTriggered = false;
                  }
                  // Rappuyer normalement sur une touche maintenue la libère naturellement
                  if (port0SourcesRef.current.hold.size > 0) {
                    let changedHold = false;
                    for (const b of nextBtns) {
                      if (
                        !edge.prevPad0GameButtons.has(b) &&
                        port0SourcesRef.current.hold.has(b)
                      ) {
                        port0SourcesRef.current.hold.delete(b);
                        changedHold = true;
                      }
                    }
                    if (changedHold) {
                      setHeldButtonsList(
                        Array.from(port0SourcesRef.current.hold)
                      );
                    }
                  }
                }
                edge.prevHoldDown = holdDown;
                edge.prevPad0GameButtons = new Set(nextBtns);
              }

              // Sticks analogiques (ou croix virtuelle sur consoles 8/16 bits)
              const rawLx = pad.axes[0] ?? 0;
              const rawLy = pad.axes[1] ?? 0;
              const prevAx = edge.prevAxesByPort[port];

              if (usesAnalogStick) {
                const leftStick = applyDeadzone(rawLx, rawLy, dz);
                if (leftStick.x !== 0 || leftStick.y !== 0) hadInput = true;
                if (
                  Math.abs(leftStick.x - prevAx.lx) > 0.018 ||
                  Math.abs(leftStick.y - prevAx.ly) > 0.018
                ) {
                  prevAx.lx = leftStick.x;
                  prevAx.ly = leftStick.y;
                  engineRef.current?.sendAnalog?.(
                    'left',
                    leftStick.x,
                    leftStick.y,
                    port
                  );
                }

                let rx = 0;
                let ry = 0;
                if (rom.consoleId === 'n64') {
                  rx = Math.max(-1, Math.min(1, cAxisX));
                  ry = Math.max(-1, Math.min(1, cAxisY));
                } else {
                  const rightStick = applyDeadzone(
                    pad.axes[2] ?? 0,
                    pad.axes[3] ?? 0,
                    dz
                  );
                  rx = rightStick.x;
                  ry = rightStick.y;
                }
                if (rx !== 0 || ry !== 0) hadInput = true;
                if (
                  Math.abs(rx - prevAx.rx) > 0.025 ||
                  Math.abs(ry - prevAx.ry) > 0.025
                ) {
                  prevAx.rx = rx;
                  prevAx.ry = ry;
                  engineRef.current?.sendAnalog?.('right', rx, ry, port);
                }
              } else {
                if (rawLy < -axisBtnThreshold) nextBtns.add('up');
                if (rawLy > axisBtnThreshold) nextBtns.add('down');
                if (rawLx < -axisBtnThreshold) nextBtns.add('left');
                if (rawLx > axisBtnThreshold) nextBtns.add('right');
                if (
                  Math.abs(rawLx) > axisBtnThreshold ||
                  Math.abs(rawLy) > axisBtnThreshold
                ) {
                  hadInput = true;
                }
              }
            } else if (port === 0) {
              edge.prevFastForwardDown = false;
              edge.prevQuickSaveDown = false;
              edge.prevHoldDown = false;
              edge.holdComboTriggered = false;
              edge.prevPad0GameButtons = new Set();
            }

            if (port === 0) {
              port0SourcesRef.current.pad0 = nextBtns;
              syncPort0Ref.current();
              if (hideTouchOnGamepadRef.current && hadInput) {
                setTouchHiddenByGamepad(true);
              }
            } else {
              const prevP1 = sentPort1Ref.current;
              for (const b of nextBtns) {
                if (!prevP1.has(b)) engineRef.current?.pressDown(b, 1);
              }
              for (const b of prevP1) {
                if (!nextBtns.has(b)) engineRef.current?.pressUp(b, 1);
              }
              sentPort1Ref.current = nextBtns;
            }
          };

          processPortPad(p1Pad, 0);
          if (isMultiplayerConsole(rom.consoleId)) {
            processPortPad(p2Pad, 1);
          }
        }
      } else {
        edge.prevMenuDown = false;
      }

      rafId = requestAnimationFrame(pollGamepad);
    };

    rafId = requestAnimationFrame(pollGamepad);
    return () => cancelAnimationFrame(rafId);
  }, [rom.consoleId]);

  const handleApplyIdealFit = useCallback(() => {
    const ideal = computeIdealLayout(
      rom.consoleId,
      orientation,
      viewport.width,
      viewport.height
    );
    setLayout(ideal);
    void clearSavedLayout(rom.consoleId, orientation);
    triggerHaptic(settings.hapticsEnabled, [10, 24, 14]);
    playUiTone(settings.soundEffectsEnabled, 'fit');
    onNotify(t.toasts.idealFitApplied);
  }, [
    rom.consoleId,
    orientation,
    viewport.width,
    viewport.height,
    settings.hapticsEnabled,
    settings.soundEffectsEnabled,
    onNotify,
    t,
  ]);

  const startGroupDrag = (
    groupId: ControlGroupId,
    e: ReactPointerEvent<HTMLDivElement>
  ) => {
    if (!editMode) return;
    e.preventDefault();
    e.stopPropagation();
    setSelectedGroup(groupId);

    const deck = deckRef.current;
    if (!deck) return;
    const deckRect = deck.getBoundingClientRect();
    if (deckRect.width <= 0 || deckRect.height <= 0) return;

    const target = e.currentTarget;
    try {
      target.setPointerCapture(e.pointerId);
    } catch {
      // Ignorer si la capture de pointeur échoue sur certains navigateurs
    }

    const startClientX = e.clientX;
    const startClientY = e.clientY;
    const origin = getEffectiveGroupTransform(groupId);
    const originX = origin.x;
    const originY = origin.y;

    // Candidats d'aimantation : axes des autres contrôles visibles, symétrie gauche/droite et centre 50 %
    const xCandidates: Array<{ value: number; mirrorOf?: number }> = [
      { value: 50 },
    ];
    const yCandidates: number[] = [50];
    for (const otherId of visibleGroups) {
      if (otherId === groupId) continue;
      const other = getEffectiveGroupTransform(otherId);
      xCandidates.push({ value: other.x });
      if (Math.abs(other.x - 50) > 4) {
        xCandidates.push({
          value: Math.round((100 - other.x) * 10) / 10,
          mirrorOf: other.x,
        });
      }
      yCandidates.push(other.y);
    }

    const DRAG_THRESHOLD_PX = 8;
    const SNAP_THRESHOLD_PCT = 2.5;
    let hasDragged = false;
    let lastGuideX: number | null = null;
    let lastGuideY: number | null = null;

    const move = (ev: PointerEvent) => {
      const dxPx = ev.clientX - startClientX;
      const dyPx = ev.clientY - startClientY;
      if (!hasDragged) {
        if (Math.hypot(dxPx, dyPx) < DRAG_THRESHOLD_PX) {
          return;
        }
        hasDragged = true;
        setDraggingGroup(groupId);
      }

      const rawX = originX + (dxPx / deckRect.width) * 100;
      const rawY = originY + (dyPx / deckRect.height) * 100;
      const clampedX = Math.max(6, Math.min(94, rawX));
      const clampedY = Math.max(6, Math.min(94, rawY));

      let nextX: number;
      let nextY: number;

      if (settings.snapLayoutToGrid) {
        let bestCandX: { value: number; mirrorOf?: number } | null = null;
        let bestDistX = SNAP_THRESHOLD_PCT + 0.001;
        for (const cand of xCandidates) {
          const dist = Math.abs(clampedX - cand.value);
          if (dist < bestDistX) {
            bestDistX = dist;
            bestCandX = cand;
          }
        }

        let bestGuideY: number | null = null;
        let bestDistY = SNAP_THRESHOLD_PCT + 0.001;
        for (const candY of yCandidates) {
          const dist = Math.abs(clampedY - candY);
          if (dist < bestDistY) {
            bestDistY = dist;
            bestGuideY = candY;
          }
        }

        nextX = bestCandX
          ? Math.round(bestCandX.value * 10) / 10
          : Math.round(clampedX / 4) * 4;
        nextY = bestGuideY !== null
          ? Math.round(bestGuideY * 10) / 10
          : Math.round(clampedY / 4) * 4;

        const nextGuideX = bestCandX ? nextX : null;
        const nextMirrorX = bestCandX?.mirrorOf ?? null;
        const nextGuideY = bestGuideY !== null ? nextY : null;

        if (
          (nextGuideX !== null && nextGuideX !== lastGuideX) ||
          (nextGuideY !== null && nextGuideY !== lastGuideY)
        ) {
          triggerHaptic(settings.hapticsEnabled, 7);
        }
        lastGuideX = nextGuideX;
        lastGuideY = nextGuideY;
        setSnapGuides({
          x: nextGuideX,
          mirrorX: nextMirrorX,
          y: nextGuideY,
        });
      } else {
        nextX = Math.round(clampedX * 10) / 10;
        nextY = Math.round(clampedY * 10) / 10;
        if (lastGuideX !== null || lastGuideY !== null) {
          lastGuideX = null;
          lastGuideY = null;
          setSnapGuides({ x: null, mirrorX: null, y: null });
        }
      }

      setLayout((prev) => ({
        ...prev,
        groups: {
          ...prev.groups,
          [groupId]: {
            ...prev.groups[groupId],
            x: nextX,
            y: nextY,
          },
        },
      }));
    };

    const up = () => {
      setDraggingGroup(null);
      setSnapGuides({ x: null, mirrorX: null, y: null });
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    };

    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  };

  // Déplacement libre de la petite fenêtre d'édition à l'écran
  const startEditPanelDrag = (e: ReactPointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    const chassis = chassisRef.current;
    const panel = editPanelRef.current;
    if (!chassis || !panel) return;

    const chassisRect = chassis.getBoundingClientRect();
    const panelRect = panel.getBoundingClientRect();
    const offsetX = e.clientX - panelRect.left;
    const offsetY = e.clientY - panelRect.top;

    setMovingEditPanel(true);
    e.currentTarget.setPointerCapture(e.pointerId);

    const move = (ev: PointerEvent) => {
      const nextX = ev.clientX - chassisRect.left - offsetX;
      const nextY = ev.clientY - chassisRect.top - offsetY;
      const maxX = Math.max(8, chassisRect.width - panelRect.width - 8);
      const maxY = Math.max(12, chassisRect.height - panelRect.height - 8);
      setEditPanelPos({
        x: Math.round(Math.max(8, Math.min(maxX, nextX))),
        y: Math.round(Math.max(12, Math.min(maxY, nextY))),
      });
    };

    const up = () => {
      setMovingEditPanel(false);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    };

    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  };

  const finishEditMode = async () => {
    await saveCustomLayout(rom.consoleId, orientation, {
      ...layout,
      schemaVersion: LAYOUT_SCHEMA_VERSION,
    });
    setEditMode(false);
    setEditPanelPos(null);
    playUiTone(settings.soundEffectsEnabled, 'save');
    onNotify(t.toasts.layoutSaved);
  };

  const handleCreateSaveState = useCallback(
    async (customLabel?: string): Promise<boolean> => {
      const engine = engineRef.current;
      if (!engine?.active) return false;
      try {
        const now = Date.now();
        const stateId = `st-${now}`;
        const manualCount = saveStates.filter((s) => !s.isAuto).length;
        if (engine.saveStateNative) {
          const { nativePath, thumbnailDataUrl } = await engine.saveStateNative(
            rom.id,
            stateId
          );
          const entry: SaveStateEntry = {
            id: stateId,
            romId: rom.id,
            slot: manualCount + 1,
            label: customLabel ?? t.toasts.snapshotLabel(manualCount + 1),
            createdAt: now,
            nativePath,
            thumbnailDataUrl,
          };
          await putSaveStateMetadataOnly(entry);
        } else {
          const { stateBlob, thumbnailDataUrl } = await engine.saveState();
          const entry: SaveStateEntry = {
            id: stateId,
            romId: rom.id,
            slot: manualCount + 1,
            label: customLabel ?? t.toasts.snapshotLabel(manualCount + 1),
            createdAt: now,
            stateBlob,
            thumbnailDataUrl,
          };
          await putSaveState(entry);
        }
        lastQuickSaveAtRef.current = now;
        await persistProgress();
        await refreshSaveStates();
        playUiTone(settings.soundEffectsEnabled, 'save');
        onNotify(t.toasts.quickSaveCreated);
        return true;
      } catch (err) {
        console.error('[SéROM] Erreur sauvegarde rapide :', err);
        const detail =
          err instanceof Error && err.message
            ? ` (${err.message})`
            : '';
        onNotify(t.toasts.quickSaveFailed(detail), 4200);
        return false;
      }
    },
    [
      rom.id,
      saveStates,
      persistProgress,
      refreshSaveStates,
      settings.soundEffectsEnabled,
      onNotify,
      t,
    ]
  );

  quickSaveRef.current = handleCreateSaveState;

  const handleLoadSaveState = useCallback(async (entry: SaveStateEntry): Promise<boolean> => {
    const engine = engineRef.current;
    if (!engine?.active) return false;
    try {
      if (engine.loadStateNative) {
        await engine.loadStateNative(rom.id, entry.id);
      } else {
        const stateBlob = await loadSaveStateBlob(entry);
        await engine.loadState(stateBlob);
      }
      playUiTone(settings.soundEffectsEnabled, 'inject');
      onNotify(t.toasts.stateLoaded);
      return true;
    } catch {
      onNotify(t.toasts.stateLoadFailed);
      return false;
    }
  }, [rom.id, settings.soundEffectsEnabled, onNotify, t]);

  const handleSkinViewportRectChange = useCallback(
    (rect: { left: number; top: number; width: number; height: number }) => {
      if (rect.width < 32 || rect.height < 32) return;
      if (!isNativePlayer) {
        setWebSkinHoleRect((prev) => {
          if (
            prev &&
            Math.abs(prev.left - rect.left) < 0.5 &&
            Math.abs(prev.top - rect.top) < 0.5 &&
            Math.abs(prev.width - rect.width) < 0.5 &&
            Math.abs(prev.height - rect.height) < 0.5
          ) {
            return prev;
          }
          return rect;
        });
        return;
      }
      if (status !== 'running') return;
      engineRef.current?.setViewportRect?.({
        left: rect.left,
        top: rect.top,
        width: rect.width,
        height: rect.height,
        devicePixelRatio: window.devicePixelRatio || 1,
      });
    },
    [isNativePlayer, status]
  );

  const handleSkinSubScreenRectsChange = useCallback(
    (rects: number[]) => {
      if (!isNativePlayer) {
        setWebSkinSubRects((prev) =>
          prev.length === rects.length &&
          prev.every((v, idx) => Math.abs(v - rects[idx]) < 0.002)
            ? prev
            : rects
        );
        return;
      }
      if (status !== 'running') return;
      engineRef.current?.setSubScreenRects?.(rects);
    },
    [isNativePlayer, status]
  );

  const handleSkinDsTouch = useCallback(
    (u: number, v: number, pressed: boolean) => {
      if (!isDs) return;
      if (engineRef.current?.sendTouchPointer) {
        engineRef.current.sendTouchPointer(u, v, pressed);
        return;
      }
      // Fallback WebAssembly melonDS : synthétise les coordonnées souris sur canvasRef (moitié basse v ∈ [0.5, 1])
      const srcCanvas = canvasRef.current;
      if (!srcCanvas || srcCanvas.width <= 0 || srcCanvas.height <= 0) return;
      const srcRect = srcCanvas.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      const clientX = srcRect.left + (Math.max(0, Math.min(1, u)) * srcCanvas.width) / dpr;
      const clientY =
        srcRect.top + ((0.5 + Math.max(0, Math.min(1, v)) * 0.5) * srcCanvas.height) / dpr;
      const evType = pressed ? 'mousedown' : 'mouseup';
      srcCanvas.dispatchEvent(
        new MouseEvent(pressed ? 'mousemove' : evType, {
          bubbles: true,
          cancelable: true,
          view: window,
          button: 0,
          buttons: pressed ? 1 : 0,
          clientX,
          clientY,
        })
      );
      if (pressed) {
        srcCanvas.dispatchEvent(
          new MouseEvent('mousedown', {
            bubbles: true,
            cancelable: true,
            view: window,
            button: 0,
            buttons: 1,
            clientX,
            clientY,
          })
        );
      }
    },
    [isDs]
  );

  const handleSkinSpecialAction = useCallback(
    (action: SkinSpecialAction) => {
      if (action === 'menu') {
        setMenuOpen(true);
        return;
      }
      if (action === 'fastForward' || action === 'toggleFastForward') {
        handleToggleFastForward();
        return;
      }
      if (action === 'quickSave') {
        void handleCreateSaveState(t.skins.quickSaveLabel);
        return;
      }
      if (action === 'quickLoad') {
        const latest =
          saveStates.find((s) => !s.isAuto) ?? saveStates[0] ?? null;
        if (!latest) {
          onNotify(t.skins.quickLoadEmptyToast, 2200);
          return;
        }
        void handleLoadSaveState(latest);
        return;
      }
      if (action === 'toggleAnalog' && rom.consoleId === 'ps1') {
        handleChangePs1PadMode(ps1PadMode === 'analog' ? 'standard' : 'analog');
      }
    },
    [
      handleToggleFastForward,
      handleCreateSaveState,
      handleLoadSaveState,
      handleChangePs1PadMode,
      ps1PadMode,
      rom.consoleId,
      saveStates,
      onNotify,
      t,
    ]
  );

  const handleDeleteSaveState = async (id: string) => {
    await deleteSaveState(id);
    await refreshSaveStates();
    onNotify(t.toasts.stateDeleted);
  };

  const handleExportSram = async () => {
    await persistProgress();
    const sram = await getSram(rom.id);
    if (!sram) {
      onNotify(t.toasts.sramNoneInGame);
      return;
    }
    const fileName = buildSingleGameSramFileName(rom.consoleId, rom.title);
    const saved = await saveBinaryFile(
      sram,
      fileName,
      isNativeAndroid() ? 'application/x-sram-save' : 'application/octet-stream'
    );
    if (!saved.cancelled && saved.saved) {
      onNotify(
        isNativeAndroid() ? t.toasts.sramReadyToShare : t.toasts.sramExported
      );
    }
  };

  const handleImportSramInGame = async (file?: File) => {
    try {
      const res = await importSingleGameSave(rom.id, file);
      if (res.cancelled) return;
      await refreshSaveStates();
      if (res.sramImported) {
        onRomUpdated({ ...rom, hasSram: true, sramUpdatedAt: Date.now() });
        setReloadNonce((n) => n + 1);
        onNotify(t.toasts.sramImportedRestarting);
      } else {
        onNotify(t.toasts.gameSaveImportedFull(res.sramImported, res.stateCount));
      }
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : t.v110.savesScreen.archiveError,
        4200
      );
    }
  };

  const handleChangeShell = (themeId: ShellThemeId) => {
    setShellTheme(themeId);
    if (settings.useImportedSkin !== false) {
      onUpdateSettings({ useImportedSkin: false });
    }
    void savePreferredShell(rom.id, themeId);
    onRomUpdated({ ...rom, preferredShell: themeId });
  };

  const handleChangeFilter = (filter: ScreenFilter) => {
    setScreenFilter(filter);
    onUpdateSettings({ screenFilter: filter });
  };

  const handleToggleMute = () => {
    const engine = engineRef.current;
    if (!engine?.active) return;
    const nextMuted = engine.toggleMute();
    setMuted(nextMuted);
    onUpdateSettings({ volume: nextMuted ? 0 : 0.85 });
    onNotify(nextMuted ? t.toasts.soundMuted : t.toasts.soundUnmuted);
  };

  const performExit = useCallback(
    async (withAutoSave = true) => {
      if (exitingRef.current) return;
      exitingRef.current = true;
      // Figer proprement l'émulation avant la sauvegarde auto et le démontage (sans relancer retro_run)
      engineRef.current?.releaseAllButtons();
      engineRef.current?.pause();
      setMenuOpen(false);
      setExitConfirmOpen(false);
      try {
        if (withAutoSave && settings.autoSaveEnabled && status === 'running') {
          await Promise.race([
            saveAutoState(),
            new Promise<boolean>((resolve) =>
              window.setTimeout(() => resolve(false), isNativePlayer ? 1500 : 2000)
            ),
          ]);
        }
        await Promise.race([
          persistProgress(),
          new Promise<void>((resolve) => window.setTimeout(resolve, 800)),
        ]);
      } catch {
        // Ne jamais empêcher le retour vers la collection
      }
      if (historyGuardRef.current) {
        historyGuardRef.current = false;
        try {
          window.history.back();
        } catch {
          // Ignorer
        }
      }
      onExit();
    },
    [
      persistProgress,
      saveAutoState,
      settings.autoSaveEnabled,
      status,
      isNativePlayer,
      onExit,
    ]
  );

  const requestExitGame = useCallback(() => {
    setMenuOpen(false);
    const recentSave =
      lastQuickSaveAtRef.current !== null &&
      Date.now() - lastQuickSaveAtRef.current < 20_000;

    if (status !== 'running' || settings.autoSaveEnabled || recentSave) {
      void performExit(true);
      return;
    }
    setExitConfirmOpen(true);
  }, [status, settings.autoSaveEnabled, performExit]);

  const handleSaveAndExit = async () => {
    if (savingBeforeExit) return;
    setSavingBeforeExit(true);
    try {
      await handleCreateSaveState(t.toasts.lastExitStateLabel);
    } finally {
      setSavingBeforeExit(false);
    }
    await performExit(false);
  };

  // Interception du bouton Retour matériel Android natif (Capacitor)
  useEffect(() => {
    if (!isNativeAndroid()) return;
    return subscribeAndroidBackButton(() => {
      if (exitingRef.current) return;
      if (exitConfirmOpen) {
        setExitConfirmOpen(false);
        return;
      }
      if (editMode) {
        setEditMode(false);
        return;
      }
      if (menuOpen) {
        setMenuOpen(false);
        return;
      }
      requestExitGame();
    });
  }, [editMode, menuOpen, exitConfirmOpen, requestExitGame]);

  // Interception du geste Retour navigateur (popstate) et de la fermeture d'onglet (beforeunload)
  useEffect(() => {
    if (isNativeAndroid()) return;
    if (!historyGuardRef.current) {
      try {
        window.history.pushState({ seromPlayer: true }, '');
        historyGuardRef.current = true;
      } catch {
        // Ignorer si bloqué
      }
    }

    const onPopState = () => {
      if (exitingRef.current) return;
      try {
        window.history.pushState({ seromPlayer: true }, '');
      } catch {
        // Ignorer
      }
      if (exitConfirmOpen) {
        setExitConfirmOpen(false);
        return;
      }
      if (editMode) {
        setEditMode(false);
        return;
      }
      if (menuOpen) {
        setMenuOpen(false);
        return;
      }
      requestExitGame();
    };

    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (exitingRef.current || status !== 'running') return;
      e.preventDefault();
      e.returnValue = '';
    };

    window.addEventListener('popstate', onPopState);
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => {
      window.removeEventListener('popstate', onPopState);
      window.removeEventListener('beforeunload', onBeforeUnload);
    };
  }, [editMode, menuOpen, exitConfirmOpen, status, requestExitGame]);

  const activeTheme = getShellTheme(shellTheme);
  const isPortrait = orientation === 'portrait';
  const isDsLandscapeBoth = isDs && !isPortrait && dsScreenMode === 'both';
  const isDsLandscapeSingle = isDs && !isPortrait && dsScreenMode !== 'both';
  const currentGroupTransform = layout.groups[selectedGroup];

  const clampedZoom = Math.max(
    SCREEN_ZOOM_MIN,
    Math.min(SCREEN_ZOOM_MAX, layout.screenRatio)
  );
  const zoomFactor = clampedZoom / 100;
  const scalePercent = toSliderPercent(
    currentGroupTransform.scale,
    SCALE_MIN,
    SCALE_MAX
  );
  const screenPercent = toSliderPercent(
    clampedZoom,
    SCREEN_ZOOM_MIN,
    SCREEN_ZOOM_MAX
  );

  const isMinimalShell = shellTheme === 'minimal';
  const isCleanCanvasMode = isMinimalShell || (touchHiddenByGamepad && !editMode);

  // Calcul exact des dimensions en pixels du ou des écrans de jeu :
  // - Remplit au maximum l'espace utile (bord à bord façon Delta)
  // - Zéro bande noire vide autour du jeu quel que soit le zoom
  const screenMetrics = useMemo(() => {
    const sw = Math.max(240, stageSize.width);
    const sh = Math.max(240, stageSize.height);

    if (isDs) {
      if (dsScreenMode === 'both') {
        if (isPortrait) {
          const availW = Math.max(160, sw - (isCleanCanvasMode ? 6 : 16));
          const minDeckReserve = isCleanCanvasMode
            ? sh < 620
              ? 120
              : 150
            : sh < 620
              ? 195
              : 225;
          const maxTotalH = Math.max(
            180,
            Math.min(
              sh * (isCleanCanvasMode ? 0.78 : 0.65),
              sh - minDeckReserve
            )
          );
          const maxPaneH = (maxTotalH - DS_SCREEN_GAP) / 2;
          const baseW = Math.min(availW, maxPaneH * DS_SINGLE_ASPECT);
          const baseH = baseW / DS_SINGLE_ASPECT;
          const paneW = Math.max(96, Math.round(baseW * zoomFactor));
          const paneH = Math.max(72, Math.round(baseH * zoomFactor));
          return {
            paneW,
            paneH,
            totalW: paneW,
            totalH: paneH * 2 + DS_SCREEN_GAP,
          };
        }

        // DS Horizontal 2 écrans côte à côte (haut à gauche, tactile à droite)
        const availW = Math.max(240, sw * (isCleanCanvasMode ? 0.96 : 0.84));
        const availH = Math.max(120, sh * (isCleanCanvasMode ? 0.86 : 0.6));
        const baseW = Math.min(
          (availW - DS_SCREEN_GAP) / 2,
          availH * DS_SINGLE_ASPECT
        );
        const baseH = baseW / DS_SINGLE_ASPECT;
        const paneW = Math.max(96, Math.round(baseW * zoomFactor));
        const paneH = Math.max(72, Math.round(baseH * zoomFactor));
        return {
          paneW,
          paneH,
          totalW: paneW * 2 + DS_SCREEN_GAP,
          totalH: paneH,
        };
      }

      // DS écran unique (Haut ou Bas en grand format 4:3)
      const availW = isPortrait
        ? Math.max(160, sw - (isCleanCanvasMode ? 6 : 16))
        : Math.max(180, sw * (isCleanCanvasMode ? 0.92 : 0.64));
      const availH = isPortrait
        ? Math.max(
            150,
            Math.min(
              sh * (isCleanCanvasMode ? 0.68 : 0.56),
              sh - (isCleanCanvasMode ? 140 : 220)
            )
          )
        : Math.max(140, sh * (isCleanCanvasMode ? 0.94 : 0.84));
      const baseW = Math.min(availW, availH * DS_SINGLE_ASPECT);
      const baseH = baseW / DS_SINGLE_ASPECT;
      const paneW = Math.max(120, Math.round(baseW * zoomFactor));
      const paneH = Math.max(90, Math.round(baseH * zoomFactor));
      return { paneW, paneH, totalW: paneW, totalH: paneH };
    }

    // N64 : écran 4:3 bord à bord façon Delta (plein cadre en paysage avec ailes dédiées,
    // deck généreux en portrait pour accueillir Stick + Croix et Z/B/A + C sans chevauchement)
    if (rom.consoleId === 'n64') {
      const aspect = isPortrait ? spec.aspectRatio : spec.landscapeAspectRatio;
      const padX = isCleanCanvasMode ? 4 : isPortrait ? 12 : 10;
      const padY = isCleanCanvasMode ? 4 : isPortrait ? 20 : 10;

      const availW = isPortrait
        ? Math.max(180, sw - padX)
        : Math.max(200, sw * (isCleanCanvasMode ? 0.92 : 0.62) - padX);
      const availH = isPortrait
        ? Math.max(
            150,
            Math.min(
              sh * (isCleanCanvasMode ? 0.56 : 0.44),
              sh - (isCleanCanvasMode ? 240 : 340)
            ) - padY
          )
        : Math.max(160, sh * (isCleanCanvasMode ? 0.96 : 0.94) - padY);

      const baseW = Math.min(availW, availH * aspect);
      const baseH = baseW / aspect;
      const paneW = Math.max(120, Math.round(baseW * zoomFactor));
      const paneH = Math.max(90, Math.round(baseH * zoomFactor));
      return { paneW, paneH, totalW: paneW, totalH: paneH };
    }

    // PSP : écran 16:9 natif (480×272), maximisé bord à bord en paysage avec ailes Horizon 16:9
    if (rom.consoleId === 'psp') {
      const aspect = isPortrait ? spec.aspectRatio : spec.landscapeAspectRatio;
      const padX = isCleanCanvasMode ? 4 : isPortrait ? 12 : 10;
      const padY = isCleanCanvasMode ? 4 : isPortrait ? 20 : 10;

      const availW = isPortrait
        ? Math.max(180, sw - padX)
        : Math.max(220, sw * (isCleanCanvasMode ? 0.96 : 0.62) - padX);
      const availH = isPortrait
        ? Math.max(
            130,
            Math.min(
              sh * (isCleanCanvasMode ? 0.5 : 0.36),
              sh - (isCleanCanvasMode ? 240 : 340)
            ) - padY
          )
        : Math.max(150, sh * (isCleanCanvasMode ? 0.96 : 0.84) - padY);

      const baseW = Math.min(availW, availH * aspect);
      const baseH = baseW / aspect;
      const paneW = Math.max(140, Math.round(baseW * zoomFactor));
      const paneH = Math.max(80, Math.round(baseH * zoomFactor));
      return { paneW, paneH, totalW: paneW, totalH: paneH };
    }

    // Toutes les autres consoles (GB, GBC, GBA, NES, SNES, Mega Drive, Game Gear)
    const aspect = isPortrait ? spec.aspectRatio : spec.landscapeAspectRatio;
    const padX = isCleanCanvasMode ? 4 : isPortrait ? 18 : 14;
    const padY = isCleanCanvasMode ? 4 : isPortrait ? 28 : 14;

    const availW = isPortrait
      ? Math.max(150, sw - (isCleanCanvasMode ? 4 : 14) - padX)
      : Math.max(160, sw * (isCleanCanvasMode ? 0.92 : 0.58) - padX);
    const availH = isPortrait
      ? Math.max(
          140,
          Math.min(
            sh * (isCleanCanvasMode ? 0.64 : 0.54),
            sh - (isCleanCanvasMode ? 170 : 235)
          ) - padY
        )
      : Math.max(130, sh * (isCleanCanvasMode ? 0.94 : 0.78) - padY);

    const baseW = Math.min(availW, availH * aspect);
    const baseH = baseW / aspect;
    const paneW = Math.max(120, Math.round(baseW * zoomFactor));
    const paneH = Math.max(90, Math.round(baseH * zoomFactor));
    return { paneW, paneH, totalW: paneW, totalH: paneH };
  }, [
    stageSize.width,
    stageSize.height,
    isDs,
    dsScreenMode,
    isPortrait,
    spec,
    zoomFactor,
    isCleanCanvasMode,
  ]);

  const getEffectiveGroupTransform = (groupId: ControlGroupId) => {
    const t = layout.groups[groupId];
    // En DS horizontal écran unique (Haut/Bas), si les contrôles sont encore sur
    // le preset côte à côte (L/R en bas), on les replace proprement sur les flancs
    if (
      isDsLandscapeSingle &&
      layout.groups.shoulderLeft.y > 50 &&
      layout.groups.shoulderRight.y > 50
    ) {
      if (groupId === 'shoulderLeft') return { ...t, x: 11.5, y: 11 };
      if (groupId === 'shoulderRight') return { ...t, x: 88.5, y: 11 };
      if (groupId === 'dpad') return { ...t, y: 56 };
      if (groupId === 'ab') return { ...t, y: 56 };
      if (groupId === 'system') return { ...t, y: 91 };
    }
    return t;
  };

  const renderAnchor = (
    groupId: ControlGroupId,
    content: React.ReactNode
  ) => {
    const t = getEffectiveGroupTransform(groupId);
    const isSelected = editMode && selectedGroup === groupId;
    return (
      <div
        className={`control-group-anchor ${editMode ? 'is-edit-mode' : ''} ${
          isSelected ? 'is-edit-selected' : ''
        } ${draggingGroup === groupId ? 'is-dragging' : ''} ${
          editMode && settings.showTouchHitboxes ? 'has-hitbox-ring' : ''
        }`}
        style={
          {
            left: `${t.x}%`,
            top: `${t.y}%`,
            '--ctrl-scale': t.scale,
          } as CSSProperties
        }
        onPointerDown={(e) => startGroupDrag(groupId, e)}
      >
        {editMode && (
          <span className="edit-group-caption">{groupLabels[groupId]}</span>
        )}
        {content}
      </div>
    );
  };

  const renderStatusOverlay = () => {
    if (status === 'loading') {
      return (
        <div className="screen-status-overlay">
          <SeromFlaskLoader size={68} />
          <span style={{ fontSize: '0.875rem', fontWeight: 600 }}>
            {t.player.loadingCore(spec.shortName)}
          </span>
        </div>
      );
    }

    if (status === 'error') {
      return (
        <div className="screen-status-overlay">
          <strong style={{ fontSize: '0.95rem' }}>{t.player.launchFailed}</strong>
          <p style={{ fontSize: '0.8125rem', opacity: 0.85 }}>{errorMessage}</p>
          {isDs && (
            <p style={{ fontSize: '0.78rem', opacity: 0.72 }}>
              {t.player.dsBiosHint}
            </p>
          )}
          <button
            type="button"
            className="btn-primary"
            style={{ minHeight: '36px', fontSize: '0.8125rem' }}
            onClick={() => setReloadNonce((n) => n + 1)}
          >
            {t.common.retry}
          </button>
        </div>
      );
    }

    return null;
  };

  const isNativePlayingNow = isNativePlayer && status === 'running';

  return (
    <div
      className={`player-viewport ${isNativePlayingNow ? 'is-native-playing' : ''} ${
        orientation === 'landscape' ? 'is-landscape-mode' : ''
      } ${isCommunitySkinActive ? 'is-community-skin-active' : ''}`}
    >
      {/* Canvas source WebGL caché pour melonDS WebAssembly (non utilisé sur Android natif) */}
      {isDs && !isNativePlayer && (
        <canvas
          ref={canvasRef}
          className="ds-source-canvas"
          width={spec.nativeWidth * 3}
          height={spec.nativeHeight * 3}
        />
      )}

      <div
        ref={chassisRef}
        className={`console-chassis console-model-${rom.consoleId} ${activeTheme.cssClass} ${
          isPortrait ? 'is-portrait' : 'is-landscape'
        } ${isDsLandscapeBoth ? 'is-ds-side-by-side' : ''} ${
          rom.consoleId === 'ps1' && ps1PadMode === 'analog'
            ? 'is-ps1-analog'
            : ''
        } ${
          isNativePlayingNow ? 'is-native-playing' : ''
        } ${isCommunitySkinActive ? 'is-community-skin-active' : ''} ${
          touchHiddenByGamepad && !editMode ? 'is-gamepad-hidden' : ''
        }`}
        style={
          {
            '--ds-screen-width': `${screenMetrics.paneW}px`,
            '--ds-pair-width': `${screenMetrics.totalW}px`,
            '--serom-minimal-opacity': `${Math.min(
              0.95,
              Math.max(0.2, settings.minimalOpacity ?? 0.45)
            )}`,
          } as CSSProperties
        }
        onPointerDown={(e) => {
          if (touchHiddenByGamepad && !editMode && !menuOpen) {
            const target = e.target as HTMLElement | null;
            if (!target?.closest('.ds-touch-surface, .floating-gamepad-menu-btn')) {
              setTouchHiddenByGamepad(false);
            }
          }
        }}
      >
        {/* Pilule Menu ultra discrète lorsque la coque tactile est masquée par la manette */}
        {touchHiddenByGamepad && !editMode && !menuOpen && (
          <button
            type="button"
            className="floating-gamepad-menu-btn"
            aria-label={t.player.openSeromMenuAria}
            onClick={() => setMenuOpen(true)}
          >
            <Menu size={16} />
          </button>
        )}
        {/* Indicateur flottant minimal quand la pause manuelle est active */}
        {userPaused && !editMode && !menuOpen && (
          <button
            type="button"
            className="floating-pause-badge"
            onClick={handleTogglePause}
            aria-label={t.inGameMenu.resumeGame}
            title={t.player.pausedBadgeTitle}
          >
            <Play size={12} fill="currentColor" />
            <span>{t.player.pausedBadge}</span>
          </button>
        )}

        {/* Indicateur flottant discret lorsque des touches sont verrouillées par Maintien (Hold) */}
        {heldButtonsList.length > 0 && !editMode && !menuOpen && (
          <button
            type="button"
            className="floating-hold-badge"
            onClick={handleClearHeldButtons}
            aria-label={t.controlsAdvanced.holdActiveBadgeAria}
            title={t.controlsAdvanced.holdActiveBadgeAria}
          >
            <Lock size={12} />
            <span>
              {t.controlsAdvanced.holdActiveBadge(
                heldButtonsList
                  .map((b) => getRetroButtonDisplayName(rom.consoleId, b))
                  .join('+')
              )}
            </span>
          </button>
        )}

        {/* Indicateur flottant minimal uniquement quand l'avance rapide est active (0 px perdu) */}
        {fastForward && !editMode && !menuOpen && (
          <button
            type="button"
            className="floating-ff-badge"
            onClick={handleToggleFastForward}
            aria-label={t.player.disableFastForwardAria(
              settings.fastForwardSpeed
            )}
            title={t.player.disableFastForwardTitle}
          >
            <FastForward size={13} />
            <span className="tabular-nums">×{settings.fastForwardSpeed}</span>
          </button>
        )}

        {/* Barre flottante du Mode Édition libre (déplaçable & transparente) */}
        {editMode && (
          <div
            ref={editPanelRef}
            className={`edit-toolbar ${editPanelGhost ? 'is-ghost' : ''} ${
              draggingGroup ? 'is-dragging-control' : ''
            } ${movingEditPanel ? 'is-moving' : ''}`}
            style={
              editPanelPos
                ? { left: `${editPanelPos.x}px`, top: `${editPanelPos.y}px` }
                : { left: '50%', top: '14px', transform: 'translateX(-50%)' }
            }
            role="region"
            aria-label={t.player.editorAria}
          >
            <div className="edit-toolbar-top">
              <div
                className="edit-drag-handle"
                onPointerDown={startEditPanelDrag}
                title={t.player.editorDragTitle}
              >
                <GripHorizontal size={16} />
                <span className="edit-toolbar-title">
                  {groupLabels[selectedGroup]}
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <button
                  type="button"
                  className={`edit-mini-btn ${
                    settings.snapLayoutToGrid ? 'is-active' : ''
                  }`}
                  onClick={() => {
                    const next = !settings.snapLayoutToGrid;
                    onUpdateSettings({ snapLayoutToGrid: next });
                    triggerHaptic(settings.hapticsEnabled, 8);
                    onNotify(
                      next
                        ? t.toasts.editorSnapOnToast
                        : t.toasts.editorSnapOffToast,
                      2200
                    );
                  }}
                  aria-pressed={settings.snapLayoutToGrid}
                  aria-label={t.v110.minimal.snapGridTitle}
                  title={t.v110.minimal.snapGridTitle}
                >
                  <Grid3x3 size={14} />
                </button>
                <button
                  type="button"
                  className={`edit-mini-btn ${
                    settings.showTouchHitboxes ? 'is-active' : ''
                  }`}
                  onClick={() => {
                    const next = !settings.showTouchHitboxes;
                    onUpdateSettings({ showTouchHitboxes: next });
                    triggerHaptic(settings.hapticsEnabled, 8);
                    onNotify(
                      next
                        ? t.toasts.editorHitboxesOnToast
                        : t.toasts.editorHitboxesOffToast,
                      2200
                    );
                  }}
                  aria-pressed={settings.showTouchHitboxes}
                  aria-label={t.v110.minimal.hitboxesTitle}
                  title={t.v110.minimal.hitboxesTitle}
                >
                  <Crosshair size={14} />
                </button>
                <button
                  type="button"
                  className={`edit-mini-btn ${editPanelGhost ? 'is-active' : ''}`}
                  onClick={() => setEditPanelGhost((prev) => !prev)}
                  aria-pressed={editPanelGhost}
                  aria-label={
                    editPanelGhost
                      ? t.player.editorShowPanel
                      : t.player.editorHidePanel
                  }
                  title={
                    editPanelGhost
                      ? t.player.editorNormalOpacity
                      : t.player.editorTransparentMode
                  }
                >
                  {editPanelGhost ? <Eye size={14} /> : <EyeOff size={14} />}
                </button>
                <button
                  type="button"
                  className="edit-mini-btn"
                  onClick={handleApplyIdealFit}
                  aria-label={t.player.editorResetIdeal}
                  title={t.player.editorResetIdeal}
                >
                  <RotateCcw size={14} />
                </button>
                <button
                  type="button"
                  className="btn-primary"
                  style={{
                    minHeight: '30px',
                    padding: '4px 12px',
                    fontSize: '0.8125rem',
                  }}
                  onClick={() => void finishEditMode()}
                >
                  {t.common.done}
                </button>
              </div>
            </div>

            {spec.hasShoulders && (
              <div className="edit-action-chips">
                <button
                  type="button"
                  className={`edit-chip-btn ${
                    layout.showComboLR ? 'is-active' : ''
                  }`}
                  onClick={() => {
                    const next = !layout.showComboLR;
                    setLayout((prev) => ({ ...prev, showComboLR: next }));
                    if (next) setSelectedGroup('comboLR');
                    triggerHaptic(settings.hapticsEnabled, 8);
                    onNotify(
                      next
                        ? t.controlsAdvanced.editorComboLROnToast
                        : t.controlsAdvanced.editorComboLROffToast,
                      2200
                    );
                  }}
                  aria-pressed={Boolean(layout.showComboLR)}
                >
                  <span>Combo L+R</span>
                </button>
                {(selectedGroup === 'shoulderLeft' ||
                  selectedGroup === 'shoulderRight') && (
                  <button
                    type="button"
                    className={`edit-chip-btn ${
                      (selectedGroup === 'shoulderLeft'
                        ? layout.holdTriggers?.left
                        : layout.holdTriggers?.right)
                        ? 'is-active'
                        : ''
                    }`}
                    onClick={() => {
                      const side =
                        selectedGroup === 'shoulderLeft' ? 'left' : 'right';
                      const next = !(side === 'left'
                        ? layout.holdTriggers?.left
                        : layout.holdTriggers?.right);
                      setLayout((prev) => ({
                        ...prev,
                        holdTriggers: {
                          ...prev.holdTriggers,
                          [side]: next,
                        },
                      }));
                      triggerHaptic(settings.hapticsEnabled, 8);
                      onNotify(
                        next
                          ? t.controlsAdvanced.editorHoldTriggerOnToast(
                              groupLabels[selectedGroup]
                            )
                          : t.controlsAdvanced.editorHoldTriggerOffToast(
                              groupLabels[selectedGroup]
                            ),
                        2400
                      );
                    }}
                    aria-pressed={Boolean(
                      selectedGroup === 'shoulderLeft'
                        ? layout.holdTriggers?.left
                        : layout.holdTriggers?.right
                    )}
                  >
                    <Lock size={12} />
                    <span>{t.controlsAdvanced.shortcutHold}</span>
                  </button>
                )}
              </div>
            )}

            <div className="edit-toolbar-controls">
              <label className="edit-slider-group">
                <span>{t.player.editorButtonSize}</span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  value={scalePercent}
                  onChange={(e) => {
                    const nextScale =
                      Math.round(
                        fromSliderPercent(
                          Number(e.target.value),
                          SCALE_MIN,
                          SCALE_MAX
                        ) * 100
                      ) / 100;
                    setLayout((prev) => ({
                      ...prev,
                      groups: {
                        ...prev.groups,
                        [selectedGroup]: {
                          ...prev.groups[selectedGroup],
                          scale: nextScale,
                        },
                      },
                    }));
                  }}
                />
                <span className="tabular-nums">{scalePercent} %</span>
              </label>

              <label className="edit-slider-group">
                <span>{t.player.editorScreenSize}</span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  value={screenPercent}
                  onChange={(e) => {
                    const nextZoom = Math.round(
                      fromSliderPercent(
                        Number(e.target.value),
                        SCREEN_ZOOM_MIN,
                        SCREEN_ZOOM_MAX
                      )
                    );
                    setLayout((prev) => ({
                      ...prev,
                      screenRatio: nextZoom,
                    }));
                  }}
                />
                <span className="tabular-nums">{screenPercent} %</span>
              </label>
            </div>
          </div>
        )}

        {/* Scène console : Skin communautaire importé OU Coque néo-rétro SéROM */}
        {isNativePlayer && isCommunitySkinActive && activeSkinRep ? (
          <div ref={stageRef} className="shell-stage is-community-skin-stage">
            <DeltaSkinOverlay
              representation={activeSkinRep}
              consoleId={rom.consoleId}
              consoleAspectRatio={
                isPortrait ? spec.aspectRatio : spec.landscapeAspectRatio
              }
              containerWidth={viewport.width}
              containerHeight={viewport.height}
              isNativePlaying={isNativePlayingNow}
              disabled={userPaused || menuOpen || editMode || exitConfirmOpen}
              menuButtonAriaLabel={t.player.openSeromMenuAria}
              onViewportRectChange={handleSkinViewportRectChange}
              onSubScreenRectsChange={handleSkinSubScreenRectsChange}
              onButtonChange={handleButtonChange}
              onAnalogChange={handleAnalogChange}
              onDsTouch={isDs ? handleSkinDsTouch : undefined}
              onSpecialAction={handleSkinSpecialAction}
              onPressPulse={handleTouchPulse}
            />
            {status !== 'running' && renderStatusOverlay()}
          </div>
        ) : (
        <div
          ref={stageRef}
          className={`shell-stage ${
            !isNativePlayer && isCommunitySkinActive
              ? 'is-community-skin-stage is-web-skin-stage'
              : ''
          }`}
        >
          <div className="screen-section">
            {isDs ? (
              /* Affichage DS dédié façon Delta : bord à bord empilé (portrait) ou côte à côte (horizontal) */
              <div
                ref={nativeViewportRef}
                className={`ds-screens-shell filter-${screenFilter} ${
                  isDsLandscapeBoth ? 'is-side-by-side' : 'is-stacked'
                }`}
              >
                {dsScreenMode !== 'bottom' && (
                  <div
                    className={`ds-screen-pane ds-screen-pane-top ${
                      !isNativePlayer && isCommunitySkinActive && webSkinHoleRect
                        ? 'web-skin-canvas-pinned'
                        : ''
                    }`}
                    style={
                      !isNativePlayer &&
                      isCommunitySkinActive &&
                      webSkinHoleRect &&
                      webSkinSubRects.length >= 8
                        ? {
                            left: `${webSkinHoleRect.left + webSkinSubRects[0] * webSkinHoleRect.width}px`,
                            top: `${webSkinHoleRect.top + webSkinSubRects[1] * webSkinHoleRect.height}px`,
                            width: `${webSkinSubRects[2] * webSkinHoleRect.width}px`,
                            height: `${webSkinSubRects[3] * webSkinHoleRect.height}px`,
                          }
                        : {
                            width: `${screenMetrics.paneW}px`,
                            height: `${screenMetrics.paneH}px`,
                          }
                    }
                  >
                    <canvas
                      ref={dsTopCanvasRef}
                      className="emulator-canvas"
                      width={256 * 3}
                      height={192 * 3}
                    />
                    {screenFilter === 'lcd' && (
                      <div className="screen-lcd-grid" aria-hidden="true" />
                    )}
                    {!isNativePlayer && screenFilter === 'crt' && (
                      <div className="screen-crt-scanlines" aria-hidden="true" />
                    )}
                    <div className="screen-glass-sheen" aria-hidden="true" />
                    {dsScreenMode === 'top' && renderStatusOverlay()}
                  </div>
                )}

                {dsScreenMode !== 'top' && (
                  <div
                    ref={dsBottomPaneRef}
                    className={`ds-screen-pane ds-screen-pane-bottom is-touch-enabled ${
                      !isNativePlayer && isCommunitySkinActive && webSkinHoleRect
                        ? 'web-skin-canvas-pinned'
                        : ''
                    }`}
                    style={
                      !isNativePlayer &&
                      isCommunitySkinActive &&
                      webSkinHoleRect &&
                      webSkinSubRects.length >= 16
                        ? {
                            left: `${webSkinHoleRect.left + webSkinSubRects[8] * webSkinHoleRect.width}px`,
                            top: `${webSkinHoleRect.top + webSkinSubRects[9] * webSkinHoleRect.height}px`,
                            width: `${webSkinSubRects[10] * webSkinHoleRect.width}px`,
                            height: `${webSkinSubRects[11] * webSkinHoleRect.height}px`,
                          }
                        : {
                            width: `${screenMetrics.paneW}px`,
                            height: `${screenMetrics.paneH}px`,
                          }
                    }
                  >
                    <canvas
                      ref={dsBottomCanvasRef}
                      className="emulator-canvas"
                      width={256 * 3}
                      height={192 * 3}
                    />

                    <div
                      className="ds-touch-surface"
                      onPointerDown={handleDsPointerDown}
                      onPointerMove={handleDsPointerMove}
                      onPointerUp={handleDsPointerUp}
                      onPointerCancel={handleDsPointerUp}
                      onContextMenu={(e) => e.preventDefault()}
                    />

                    {stylusDot && (
                      <span
                        className="ds-stylus-dot"
                        style={{
                          left: `${stylusDot.x}px`,
                          top: `${stylusDot.y}px`,
                        }}
                        aria-hidden="true"
                      />
                    )}

                    {screenFilter === 'lcd' && (
                      <div className="screen-lcd-grid" aria-hidden="true" />
                    )}
                    {!isNativePlayer && screenFilter === 'crt' && (
                      <div className="screen-crt-scanlines" aria-hidden="true" />
                    )}
                    <div className="screen-glass-sheen" aria-hidden="true" />
                    {dsScreenMode === 'bottom' && renderStatusOverlay()}
                  </div>
                )}

                {dsScreenMode === 'both' &&
                  status !== 'running' &&
                  renderStatusOverlay()}
              </div>
            ) : (
              /* Bezel ajusté au pixel autour du jeu pour les 7 autres consoles (zéro bande noire) */
              <div ref={bezelRef} className="screen-bezel">
                {(rom.consoleId === 'gb' ||
                  rom.consoleId === 'nes' ||
                  rom.consoleId === 'md') &&
                  isPortrait && (
                    <div className="gb-bezel-stripes" aria-hidden="true">
                      <div className="gb-bezel-stripe-lines">
                        <span />
                        <span />
                      </div>
                      <span className="gb-bezel-stripe-text">
                        {rom.consoleId === 'gb'
                          ? lang === 'en'
                            ? '8-BIT MATRIX'
                            : 'MATRICE 8-BIT'
                          : rom.consoleId === 'nes'
                            ? lang === 'en'
                              ? '8-BIT SYSTEM'
                              : 'SYSTÈME 8-BIT'
                            : 'MEGA 16-BIT'}
                      </span>
                      <div className="gb-bezel-stripe-lines">
                        <span />
                        <span />
                      </div>
                    </div>
                  )}

                {rom.consoleId === 'gg' && isPortrait && (
                  <div className="gg-tricolor-bars" aria-hidden="true">
                    <span />
                    <span />
                    <span />
                  </div>
                )}

                <span
                  className={`bezel-led ${
                    status === 'running'
                      ? fastForward
                        ? 'is-fast'
                        : 'is-running'
                      : ''
                  }`}
                  aria-hidden="true"
                />

                <div
                  ref={nativeViewportRef}
                  className={`screen-viewport-box filter-${screenFilter} ${
                    !isNativePlayer && isCommunitySkinActive && webSkinHoleRect
                      ? 'web-skin-canvas-pinned'
                      : ''
                  }`}
                  style={
                    !isNativePlayer && isCommunitySkinActive && webSkinHoleRect
                      ? {
                          left: `${webSkinHoleRect.left}px`,
                          top: `${webSkinHoleRect.top}px`,
                          width: `${webSkinHoleRect.width}px`,
                          height: `${webSkinHoleRect.height}px`,
                        }
                      : {
                          width: `${screenMetrics.paneW}px`,
                          height: `${screenMetrics.paneH}px`,
                        }
                  }
                >
                  <canvas
                    ref={canvasRef}
                    className="emulator-canvas"
                    width={
                      spec.nativeWidth *
                      (rom.consoleId === 'psp'
                        ? 2
                        : rom.consoleId === 'snes' ||
                            rom.consoleId === 'md' ||
                            rom.consoleId === 'n64' ||
                            rom.consoleId === 'ps1'
                          ? 3
                          : 4)
                    }
                    height={
                      spec.nativeHeight *
                      (rom.consoleId === 'psp'
                        ? 2
                        : rom.consoleId === 'snes' ||
                            rom.consoleId === 'md' ||
                            rom.consoleId === 'n64' ||
                            rom.consoleId === 'ps1'
                          ? 3
                          : 4)
                    }
                  />

                  {screenFilter === 'lcd' && (
                    <div className="screen-lcd-grid" aria-hidden="true" />
                  )}
                  {!isNativePlayer && screenFilter === 'crt' && (
                    <div className="screen-crt-scanlines" aria-hidden="true" />
                  )}
                  <div className="screen-glass-sheen" aria-hidden="true" />
                  {renderStatusOverlay()}
                </div>

                {isPortrait && (
                  <span className="bezel-footer-stamp">
                    {t.consoles[rom.consoleId].bezelCaption}
                  </span>
                )}
              </div>
            )}
          </div>

          <div
            ref={deckRef}
            className={`controls-deck ${
              editMode && settings.snapLayoutToGrid ? 'has-snap-grid' : ''
            }`}
          >
            {editMode && snapGuides.x !== null && (
              <div
                className="edit-snap-guide is-vertical"
                style={{ left: `${snapGuides.x}%` }}
                aria-hidden="true"
              />
            )}
            {editMode && snapGuides.mirrorX !== null && (
              <div
                className="edit-snap-guide is-vertical is-mirror"
                style={{ left: `${snapGuides.mirrorX}%` }}
                aria-hidden="true"
              />
            )}
            {editMode && snapGuides.y !== null && (
              <div
                className="edit-snap-guide is-horizontal"
                style={{ top: `${snapGuides.y}%` }}
                aria-hidden="true"
              />
            )}

            {spec.hasShoulders &&
              renderAnchor(
                'shoulderLeft',
                <ShoulderTriggerCluster
                  side="left"
                  quadTriggers={rom.consoleId === 'ps1'}
                  holdMode={Boolean(layout.holdTriggers?.left)}
                  disabled={editMode || menuOpen}
                  onButtonChange={handleButtonChange}
                  onPressPulse={handleTouchPulse}
                />
              )}

            {spec.hasShoulders &&
              renderAnchor(
                'shoulderRight',
                <ShoulderTriggerCluster
                  side="right"
                  quadTriggers={rom.consoleId === 'ps1'}
                  holdMode={Boolean(layout.holdTriggers?.right)}
                  disabled={editMode || menuOpen}
                  onButtonChange={handleButtonChange}
                  onPressPulse={handleTouchPulse}
                />
              )}

            {hasComboLR &&
              renderAnchor(
                'comboLR',
                <ComboLRButton
                  disabled={editMode || menuOpen}
                  onComboChange={handleComboLRChange}
                  onPressPulse={handleTouchPulse}
                />
              )}

            {renderAnchor(
              'dpad',
              <DPadControl
                disabled={editMode || menuOpen}
                onButtonChange={handleButtonChange}
                onDirectionPulse={handleTouchPulse}
              />
            )}

            {hasLeftStick &&
              renderAnchor(
                'stickLeft',
                <AnalogStickControl
                  className={
                    rom.consoleId === 'psp'
                      ? 'is-psp-stick'
                      : rom.consoleId === 'ps1'
                        ? 'is-ps1-stick'
                        : ''
                  }
                  ariaLabel={
                    rom.consoleId === 'psp'
                      ? t.player.pspStickAria
                      : rom.consoleId === 'ps1'
                        ? t.player.ps1StickAria
                        : t.player.analogStickAria
                  }
                  disabled={editMode || menuOpen}
                  onAnalogChange={handleLeftStickChange}
                  onEngagePulse={handleTouchPulse}
                />
              )}

            {renderAnchor(
              'ab',
              <FaceButtonsCluster
                layout={activeFaceLayout}
                consoleId={rom.consoleId}
                disabled={editMode || menuOpen}
                onButtonChange={handleButtonChange}
                onAnalogChange={handleAnalogChange}
                onPressPulse={handleTouchPulse}
              />
            )}

            {hasRightStick &&
              renderAnchor(
                'stickRight',
                <AnalogStickControl
                  className="is-ps1-stick"
                  ariaLabel={t.player.ps1RightStickAria}
                  disabled={editMode || menuOpen}
                  onAnalogChange={handleRightStickChange}
                  onEngagePulse={handleTouchPulse}
                />
              )}

            {renderAnchor(
              'system',
              <SystemCluster
                systemLayout={spec.systemLayout}
                disabled={editMode || menuOpen}
                onButtonChange={handleButtonChange}
                onPressPulse={handleTouchPulse}
                onOpenMenu={() => setMenuOpen(true)}
                ps1AnalogToggle={
                  rom.consoleId === 'ps1'
                    ? {
                        enabled: ps1PadMode === 'analog',
                        ariaLabel: t.player.ps1AnalogToggleAria,
                        onToggle: () =>
                          handleChangePs1PadMode(
                            ps1PadMode === 'analog' ? 'standard' : 'analog'
                          ),
                      }
                    : undefined
                }
              />
            )}

            {/* Haut-parleur discret spécifique aux modèles classiques */}
            {(rom.consoleId === 'gb' || rom.consoleId === 'md') && (
              <div className="speaker-gb-slots" aria-hidden="true">
                {Array.from({ length: 6 }).map((_, idx) => (
                  <span key={idx} />
                ))}
              </div>
            )}

            {(rom.consoleId === 'gbc' || rom.consoleId === 'gg') && (
              <div className="speaker-gbc-dots" aria-hidden="true">
                {Array.from({ length: 15 }).map((_, idx) => (
                  <span key={idx} />
                ))}
              </div>
            )}

            {rom.consoleId === 'gba' && (
              <div className="speaker-gba-center" aria-hidden="true">
                {Array.from({ length: 16 }).map((_, idx) => (
                  <span key={idx} />
                ))}
              </div>
            )}
          </div>

          {!isNativePlayer && isCommunitySkinActive && activeSkinRep && (
            <DeltaSkinOverlay
              representation={activeSkinRep}
              consoleId={rom.consoleId}
              consoleAspectRatio={
                isPortrait ? spec.aspectRatio : spec.landscapeAspectRatio
              }
              containerWidth={viewport.width}
              containerHeight={viewport.height}
              isNativePlaying={status === 'running'}
              disabled={userPaused || menuOpen || editMode || exitConfirmOpen}
              menuButtonAriaLabel={t.player.openSeromMenuAria}
              onViewportRectChange={handleSkinViewportRectChange}
              onSubScreenRectsChange={handleSkinSubScreenRectsChange}
              onButtonChange={handleButtonChange}
              onAnalogChange={handleAnalogChange}
              onDsTouch={isDs ? handleSkinDsTouch : undefined}
              onSpecialAction={handleSkinSpecialAction}
              onPressPulse={handleTouchPulse}
            />
          )}
        </div>
        )}
      </div>

      <InGameMenuDialog
        open={menuOpen}
        romId={rom.id}
        gameTitle={rom.title}
        consoleId={rom.consoleId}
        shellTheme={shellTheme}
        minimalOpacity={settings.minimalOpacity}
        screenFilter={screenFilter}
        hapticsEnabled={settings.hapticsEnabled}
        soundEffectsEnabled={settings.soundEffectsEnabled}
        autoSaveEnabled={settings.autoSaveEnabled}
        dsScreenMode={dsScreenMode}
        megaDrivePadMode={megaDrivePadMode}
        n64RenderMode={n64RenderMode}
        ps1PadMode={ps1PadMode}
        diskCount={diskInfo.total}
        currentDisk={diskInfo.current}
        orientation={orientation}
        canFullscreen={canFullscreen}
        isFullscreen={isFullscreen}
        fastForward={fastForward}
        fastForwardSpeed={settings.fastForwardSpeed}
        muted={muted}
        paused={userPaused}
        saveStates={saveStates}
        activeCheatsCount={activeCheatsCount}
        gamepadConfig={gamepadConfig}
        onUpdateGamepadConfig={onUpdateGamepadConfig}
        matchingSkinName={parsedCommunitySkin?.meta.name ?? null}
        matchingSkinHasPortrait={Boolean(parsedCommunitySkin?.portrait)}
        matchingSkinHasLandscape={Boolean(parsedCommunitySkin?.landscape)}
        isCommunitySkinActive={isCommunitySkinActive}
        useImportedSkin={settings.useImportedSkin !== false}
        importingSkin={importingSkin}
        onActivateImportedSkin={() =>
          onUpdateSettings({ useImportedSkin: true })
        }
        onImportCommunitySkin={onImportCommunitySkin}
        onInstallWebCatalogSkin={onInstallWebCatalogSkin}
        onDeleteCommunitySkin={onDeleteCommunitySkin}
        installedSkin={installedSkin}
        onClose={() => setMenuOpen(false)}
        onTogglePause={handleTogglePause}
        onCreateSaveState={async () => {
          await handleCreateSaveState();
        }}
        onLoadSaveState={handleLoadSaveState}
        onDeleteSaveState={handleDeleteSaveState}
        onCheatsChanged={(list: CheatEntry[]) => {
          setActiveCheatsCount(list.filter((c) => c.enabled).length);
          void engineRef.current?.applyCheats?.(list);
        }}
        onChangeShell={handleChangeShell}
        onChangeMinimalOpacity={(opacity) =>
          onUpdateSettings({ minimalOpacity: opacity })
        }
        onChangeFilter={handleChangeFilter}
        onToggleHaptics={() =>
          onUpdateSettings({ hapticsEnabled: !settings.hapticsEnabled })
        }
        onToggleSoundEffects={() =>
          onUpdateSettings({
            soundEffectsEnabled: !settings.soundEffectsEnabled,
          })
        }
        onToggleAutoSave={() =>
          onUpdateSettings({ autoSaveEnabled: !settings.autoSaveEnabled })
        }
        onChangeDsScreenMode={(mode) => {
          setDsScreenMode(mode);
          onNotify(dsModeToast(mode));
        }}
        onCycleDsScreenMode={handleCycleDsScreenMode}
        onChangeMegaDrivePadMode={(mode) => {
          if (mode === megaDrivePadMode) return;
          setMegaDrivePadMode(mode);
          void updateRomMetadata(rom.id, { megaDrivePadMode: mode });
          onRomUpdated({ ...rom, megaDrivePadMode: mode });
          // Sur Android (BlastEm), le changement visuel 3/6 boutons est instantané sans redémarrer la console
          if (!isNativePlayer) {
            setReloadNonce((n) => n + 1);
          }
          onNotify(
            mode === '6btn' ? t.toasts.md6BtnEnabled : t.toasts.md3BtnEnabled
          );
        }}
        onChangeN64RenderMode={(mode) => {
          if (mode === n64RenderMode) return;
          setN64RenderMode(mode);
          void updateRomMetadata(rom.id, { n64RenderMode: mode });
          onRomUpdated({ ...rom, n64RenderMode: mode });
          setReloadNonce((n) => n + 1);
          setMenuOpen(false);
          onNotify(t.toasts.consoleRestarted);
        }}
        onChangePs1PadMode={handleChangePs1PadMode}
        onChangeDisk={async (index) => {
          const engine = engineRef.current;
          if (!engine?.changeDisk) return;
          try {
            const next = await engine.changeDisk(index);
            setDiskInfo(next);
            playUiTone(settings.soundEffectsEnabled, 'inject');
            onNotify(t.toasts.discChanged(next.current + 1));
          } catch {
            onNotify(t.toasts.discChangeError);
          }
        }}
        onToggleOrientation={handleToggleOrientation}
        onToggleFullscreen={handleToggleFullscreen}
        onScreenshot={handleScreenshot}
        onToggleFastForward={handleToggleFastForward}
        onToggleMute={handleToggleMute}
        onApplyIdealFit={handleApplyIdealFit}
        onEnterEditMode={() => setEditMode(true)}
        onExportSram={handleExportSram}
        onImportSram={handleImportSramInGame}
        onRestart={() => {
          engineRef.current?.restart();
          setFastForward(false);
          setUserPaused(false);
          onNotify(t.toasts.consoleRestarted);
        }}
        onExitGame={async () => {
          requestExitGame();
        }}
        onNotify={onNotify}
      />

      {showDsMobileWebTip && !menuOpen && !exitConfirmOpen && (
        <aside
          className="web-ds-tip-banner"
          aria-label={t.webCompanion.dsMobileTipTitle}
        >
          <div className="web-ds-tip-copy">
            <strong>{t.webCompanion.dsMobileTipTitle}</strong>
            <span>{t.webCompanion.dsMobileTipBody}</span>
          </div>
          <a
            href={GOOGLE_PLAY_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="web-ds-tip-cta"
          >
            <GooglePlayGlyph size={14} />
            <span>{t.webCompanion.getOnPlayStore}</span>
          </a>
          <button
            type="button"
            className="web-ds-tip-close"
            aria-label={t.webCompanion.dsMobileTipDismiss}
            onClick={() => {
              setShowDsMobileWebTip(false);
              try {
                sessionStorage.setItem('serom-web-ds-tip-dismissed', '1');
              } catch {
                // Ignorer si sessionStorage est indisponible
              }
            }}
          >
            <X size={14} />
          </button>
        </aside>
      )}

      <ModalDialog
        open={exitConfirmOpen}
        title={t.player.exitDialogTitle}
        onClose={() => setExitConfirmOpen(false)}
      >
        <p style={{ fontSize: 'var(--text-md)', color: 'var(--text-secondary)' }}>
          {lastQuickSaveAtRef.current === null ? (
            <>
              <strong>{t.player.exitNoQuickSaveStrong}</strong>
              {t.player.exitNoQuickSaveRest}
            </>
          ) : (
            <>
              {t.player.exitLastQuickSaveBefore}
              <strong>
                {Math.max(
                  1,
                  Math.round((Date.now() - lastQuickSaveAtRef.current) / 60_000)
                )}
              </strong>
              {t.player.exitLastQuickSaveAfter}
            </>
          )}
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <button
            type="button"
            className="btn-primary"
            disabled={savingBeforeExit}
            onClick={() => void handleSaveAndExit()}
          >
            <Save size={16} />
            {savingBeforeExit
              ? t.player.savingBeforeExit
              : t.player.saveAndExit}
          </button>

          <div className="dialog-actions-grid">
            <button
              type="button"
              className="btn-secondary"
              disabled={savingBeforeExit}
              onClick={() => setExitConfirmOpen(false)}
            >
              <Play size={15} />
              {t.player.continuePlaying}
            </button>
            <button
              type="button"
              className="btn-danger"
              disabled={savingBeforeExit}
              onClick={() => void performExit(false)}
            >
              <LogOut size={15} />
              {t.player.exitWithoutSaving}
            </button>
          </div>
        </div>
      </ModalDialog>
    </div>
  );
}
