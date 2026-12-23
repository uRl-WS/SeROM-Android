/**
 * @author Thomas Perrot <thomas.perrot35@gmail.com>
 * @copyright Copyright (c) 2026 Thomas Perrot.
 * @license GPL-3.0-or-later
 */

import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent as ReactMouseEvent,
} from 'react';
import {
  ArrowLeft,
  Camera,
  ChevronRight,
  Disc,
  Download,
  FastForward,
  Gamepad2,
  History,
  Home,
  Maximize2,
  Minimize2,
  Move,
  PanelBottom,
  PanelTop,
  Play,
  RectangleHorizontal,
  RefreshCw,
  RotateCcw,
  Rows2,
  Save,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { CONSOLES, SHELL_THEMES } from '../data/shells';
import { useConnectedGamepads } from '../hooks/useConnectedGamepads';
import { useI18n } from '../i18n';
import { isNativeAndroid } from '../platform/nativeBridge';
import type {
  CheatEntry,
  ConsoleId,
  DsScreenMode,
  GamepadConfig,
  InstalledCommunitySkin,
  MegaDrivePadMode,
  N64RenderMode,
  OrientationMode,
  Ps1PadMode,
  SaveStateEntry,
  ScreenFilter,
  ShellThemeId,
} from '../types/serom';
import { CheatsPanel } from './CheatsPanel';
import { GamepadConfigPanel } from './GamepadConfigPanel';
import { WebCatalogSkinPicker } from './WebCatalogSkinPicker';

interface InGameMenuDialogProps {
  open: boolean;
  romId: string;
  gameTitle: string;
  consoleId: ConsoleId;
  shellTheme: ShellThemeId;
  minimalOpacity: number;
  screenFilter: ScreenFilter;
  hapticsEnabled: boolean;
  soundEffectsEnabled: boolean;
  autoSaveEnabled: boolean;
  dsScreenMode: DsScreenMode;
  megaDrivePadMode: MegaDrivePadMode;
  n64RenderMode: N64RenderMode;
  ps1PadMode: Ps1PadMode;
  diskCount: number;
  currentDisk: number;
  orientation: OrientationMode;
  canFullscreen: boolean;
  isFullscreen: boolean;
  fastForward: boolean;
  fastForwardSpeed: 2 | 4;
  muted: boolean;
  paused: boolean;
  saveStates: SaveStateEntry[];
  activeCheatsCount: number;
  gamepadConfig: GamepadConfig;
  onUpdateGamepadConfig: (next: GamepadConfig) => void;
  /** Skin communautaire importé compatible avec cette console (null si absent ou autre console) */
  matchingSkinName?: string | null;
  matchingSkinHasPortrait?: boolean;
  matchingSkinHasLandscape?: boolean;
  isCommunitySkinActive?: boolean;
  useImportedSkin?: boolean;
  importingSkin?: boolean;
  onActivateImportedSkin?: () => void;
  onImportCommunitySkin?: () => Promise<void>;
  onInstallWebCatalogSkin?: (downloadUrl: string, fileName: string) => Promise<void>;
  onDeleteCommunitySkin?: () => Promise<void>;
  installedSkin?: InstalledCommunitySkin | null;
  onClose: () => void;
  onTogglePause: () => void;
  onCreateSaveState: () => Promise<void>;
  onLoadSaveState: (entry: SaveStateEntry) => Promise<boolean>;
  onDeleteSaveState: (id: string) => Promise<void>;
  onCheatsChanged: (cheats: CheatEntry[]) => void;
  onChangeShell: (theme: ShellThemeId) => void;
  onChangeMinimalOpacity: (opacity: number) => void;
  onChangeFilter: (filter: ScreenFilter) => void;
  onToggleHaptics: () => void;
  onToggleSoundEffects: () => void;
  onToggleAutoSave: () => void;
  onChangeDsScreenMode: (mode: DsScreenMode) => void;
  onCycleDsScreenMode: () => void;
  onChangeMegaDrivePadMode: (mode: MegaDrivePadMode) => void;
  onChangeN64RenderMode: (mode: N64RenderMode) => void;
  onChangePs1PadMode: (mode: Ps1PadMode) => void;
  onChangeDisk: (index: number) => Promise<void>;
  onToggleOrientation: () => void;
  onToggleFullscreen: () => Promise<void>;
  onScreenshot: () => Promise<void>;
  onToggleFastForward: () => void;
  onToggleMute: () => void;
  onApplyIdealFit: () => void;
  onEnterEditMode: () => void;
  onExportSram: () => Promise<void>;
  onImportSram: (file?: File) => Promise<void>;
  onRestart: () => void;
  onExitGame: () => Promise<void>;
  onNotify: (message: string) => void;
}

type GlassSubView = 'grid' | 'states' | 'cheats' | 'options' | 'gamepad';

export function InGameMenuDialog({
  open,
  romId,
  gameTitle,
  consoleId,
  shellTheme,
  minimalOpacity,
  screenFilter,
  hapticsEnabled,
  soundEffectsEnabled,
  autoSaveEnabled,
  dsScreenMode,
  megaDrivePadMode,
  n64RenderMode,
  ps1PadMode,
  diskCount,
  currentDisk,
  orientation,
  canFullscreen,
  isFullscreen,
  fastForward,
  fastForwardSpeed,
  muted,
  paused,
  saveStates,
  activeCheatsCount,
  gamepadConfig,
  onUpdateGamepadConfig,
  matchingSkinName = null,
  matchingSkinHasPortrait = false,
  matchingSkinHasLandscape = false,
  isCommunitySkinActive = false,
  useImportedSkin = false,
  importingSkin = false,
  onActivateImportedSkin,
  onImportCommunitySkin,
  onInstallWebCatalogSkin,
  onDeleteCommunitySkin,
  installedSkin = null,
  onClose,
  onTogglePause,
  onCreateSaveState,
  onLoadSaveState,
  onDeleteSaveState,
  onCheatsChanged,
  onChangeShell,
  onChangeMinimalOpacity,
  onChangeFilter,
  onToggleHaptics,
  onToggleSoundEffects,
  onToggleAutoSave,
  onChangeDsScreenMode,
  onCycleDsScreenMode,
  onChangeMegaDrivePadMode,
  onChangeN64RenderMode,
  onChangePs1PadMode,
  onChangeDisk,
  onToggleOrientation,
  onToggleFullscreen,
  onScreenshot,
  onToggleFastForward,
  onToggleMute,
  onApplyIdealFit,
  onEnterEditMode,
  onExportSram,
  onImportSram,
  onRestart,
  onExitGame,
  onNotify,
}: InGameMenuDialogProps) {
  const { t, formatShortDate, formatShortTime } = useI18n();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const menuBodyRef = useRef<HTMLDivElement>(null);
  const sramInputRef = useRef<HTMLInputElement>(null);
  const [subView, setSubView] = useState<GlassSubView>('grid');
  const [savingQuick, setSavingQuick] = useState(false);
  const [capturing, setCapturing] = useState(false);
  const [switchingDisk, setSwitchingDisk] = useState(false);
  const [confirmRestart, setConfirmRestart] = useState(false);
  const [pendingAction, setPendingAction] = useState<{
    type: 'load' | 'delete';
    entry: SaveStateEntry;
  } | null>(null);
  const [busyPending, setBusyPending] = useState(false);

  const spec = CONSOLES[consoleId];
  const { count: connectedGamepadsCount } = useConnectedGamepads({
    trackLiveInput: false,
  });

  const filters: { value: ScreenFilter; label: string }[] = [
    { value: 'sharp', label: t.settings.filterSharp },
    { value: 'lcd', label: t.settings.filterLcd },
    { value: 'crt', label: t.settings.filterCrt },
    { value: 'soft', label: t.settings.filterSoft },
  ];

  const dsScreenModes: { value: DsScreenMode; label: string }[] = [
    { value: 'both', label: t.inGameMenu.dsBoth },
    { value: 'top', label: t.inGameMenu.dsTop },
    { value: 'bottom', label: t.inGameMenu.dsBottom },
  ];

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      setSubView('grid');
      setPendingAction(null);
      setConfirmRestart(false);
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      setPendingAction(null);
      setConfirmRestart(false);
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    setPendingAction(null);
    setConfirmRestart(false);
    if (menuBodyRef.current) {
      menuBodyRef.current.scrollTop = 0;
    }
  }, [open, subView]);

  useEffect(() => {
    if (!confirmRestart) return;
    const timer = window.setTimeout(() => setConfirmRestart(false), 4000);
    return () => window.clearTimeout(timer);
  }, [confirmRestart]);

  const handleResume = () => {
    if (paused) {
      onTogglePause();
    } else {
      onClose();
    }
  };

  const handleDialogClick = (e: ReactMouseEvent<HTMLDialogElement>) => {
    if (e.target === dialogRef.current) {
      handleResume();
    }
  };

  const handleQuickSaveClick = async () => {
    if (savingQuick) return;
    setSavingQuick(true);
    try {
      await onCreateSaveState();
    } finally {
      setSavingQuick(false);
    }
  };

  const handleScreenshotClick = async () => {
    if (capturing) return;
    setCapturing(true);
    try {
      await onScreenshot();
    } finally {
      setCapturing(false);
    }
  };

  const handleConfirmPendingAction = async () => {
    if (!pendingAction || busyPending) return;
    setBusyPending(true);
    try {
      if (pendingAction.type === 'load') {
        const loaded = await onLoadSaveState(pendingAction.entry);
        setPendingAction(null);
        if (loaded) {
          onClose();
        }
      } else {
        await onDeleteSaveState(pendingAction.entry.id);
        setPendingAction(null);
      }
    } finally {
      setBusyPending(false);
    }
  };

  const dsModeLabel =
    dsScreenMode === 'both'
      ? t.inGameMenu.dsBoth
      : dsScreenMode === 'top'
        ? t.inGameMenu.dsTop
        : t.inGameMenu.dsBottom;

  const minimalOpacityPct = Math.round(
    Math.min(0.95, Math.max(0.2, minimalOpacity)) * 100
  );

  const subTitle =
    subView === 'states'
      ? t.inGameMenu.statesTitle
      : subView === 'cheats'
        ? t.v110.cheats.title
        : subView === 'gamepad'
          ? t.controlsAdvanced.pauseMenuRowTitle
          : subView === 'options'
            ? t.inGameMenu.optionsTitle
            : gameTitle;

  return (
    <dialog
      ref={dialogRef}
      className="glass-menu-dialog"
      aria-label={t.inGameMenu.ariaLabel(gameTitle)}
      {...({ closedby: 'any' } as Record<string, string>)}
      onCancel={(e) => {
        e.preventDefault();
        if (pendingAction) {
          setPendingAction(null);
        } else if (subView !== 'grid') {
          setSubView('grid');
        } else {
          handleResume();
        }
      }}
      onClick={handleDialogClick}
    >
      <div className="glass-menu-shell" onClick={(e) => e.stopPropagation()}>
        <header className="glass-menu-header">
          {subView !== 'grid' ? (
            <button
              type="button"
              className="glass-back-btn"
              onClick={() => setSubView('grid')}
              aria-label={t.inGameMenu.backToMenu}
            >
              <ArrowLeft size={17} />
              <span>{t.common.menu}</span>
            </button>
          ) : (
            <span className="glass-console-chip">{spec.shortName}</span>
          )}

          <div className="glass-title-wrap">
            <h1 className="glass-menu-title">{subTitle}</h1>
          </div>

          {subView !== 'grid' ? (
            <button
              type="button"
              className="glass-header-resume-btn"
              aria-label={t.inGameMenu.resumeGame}
              title={t.inGameMenu.resumeGame}
              onClick={handleResume}
            >
              <Play size={16} fill="currentColor" />
            </button>
          ) : (
            <div className="glass-header-actions">
              <button
                type="button"
                className="glass-fs-pill"
                aria-label={
                  orientation === 'portrait'
                    ? t.v110.pauseMenu.orientationToLandscape
                    : t.v110.pauseMenu.orientationToPortrait
                }
                title={
                  orientation === 'portrait'
                    ? t.v110.pauseMenu.orientationToLandscape
                    : t.v110.pauseMenu.orientationToPortrait
                }
                onClick={() => {
                  onToggleOrientation();
                  onClose();
                }}
              >
                {orientation === 'portrait' ? (
                  <RectangleHorizontal size={16} />
                ) : (
                  <Smartphone size={16} />
                )}
              </button>
              {canFullscreen && !isNativeAndroid() && (
                <button
                  type="button"
                  className={`glass-fs-pill ${isFullscreen ? 'is-active' : ''}`}
                  aria-pressed={isFullscreen}
                  aria-label={
                    isFullscreen
                      ? t.inGameMenu.exitFullscreen
                      : t.inGameMenu.fullscreen
                  }
                  title={
                    isFullscreen
                      ? t.inGameMenu.exitFullscreen
                      : t.inGameMenu.fullscreen
                  }
                  onClick={() => {
                    void onToggleFullscreen();
                  }}
                >
                  {isFullscreen ? (
                    <Minimize2 size={15} />
                  ) : (
                    <Maximize2 size={15} />
                  )}
                </button>
              )}
            </div>
          )}
        </header>

        <div ref={menuBodyRef} className="glass-menu-body no-scrollbar">
          {/* ===== VUE PRINCIPALE : MENU PAUSE VERRE DÉPOLI ===== */}
          {subView === 'grid' && (
            <div className="glass-main-stack">
              {/* Groupe 1 : Outils de partie (grille 2×2) */}
              <div className="glass-group">
                <span className="glass-group-heading">
                  {t.v110.pauseMenu.toolsHeading}
                </span>
                <div className="glass-tools-grid">
                  {/* 1. Triche */}
                  <button
                    type="button"
                    className={`glass-tool-card ${
                      activeCheatsCount > 0 ? 'is-active' : ''
                    }`}
                    onClick={() => setSubView('cheats')}
                  >
                    <span className="glass-tile-icon-wrap">
                      <Sparkles size={22} strokeWidth={2} />
                      {activeCheatsCount > 0 && (
                        <span className="glass-tile-badge tabular-nums">
                          {activeCheatsCount}
                        </span>
                      )}
                    </span>
                    <span className="glass-tool-copy">
                      <strong>{t.v110.pauseMenu.cheatTile}</strong>
                      <span>{t.v110.pauseMenu.cheatDesc}</span>
                    </span>
                  </button>

                  {/* 2. Avance ×2 */}
                  <button
                    type="button"
                    className={`glass-tool-card ${
                      fastForward ? 'is-active' : ''
                    }`}
                    aria-pressed={fastForward}
                    onClick={onToggleFastForward}
                  >
                    <FastForward size={22} strokeWidth={2} />
                    <span className="glass-tool-copy">
                      <strong>
                        {fastForward
                          ? t.inGameMenu.fastActive(fastForwardSpeed)
                          : t.inGameMenu.fastIdle(fastForwardSpeed)}
                      </strong>
                      <span>{t.v110.pauseMenu.fastDesc}</span>
                    </span>
                  </button>

                  {/* 3. Capture */}
                  <button
                    type="button"
                    className="glass-tool-card"
                    disabled={capturing}
                    onClick={() => void handleScreenshotClick()}
                  >
                    <Camera size={22} strokeWidth={2} />
                    <span className="glass-tool-copy">
                      <strong>
                        {capturing
                          ? t.inGameMenu.capturingShort
                          : t.inGameMenu.captureTile}
                      </strong>
                      <span>{t.v110.pauseMenu.captureDesc}</span>
                    </span>
                  </button>

                  {/* 4. Tuile contextuelle : DS écrans / MD 3-6 btn / Orientation */}
                  {consoleId === 'ds' ? (
                    <button
                      type="button"
                      className={`glass-tool-card ${
                        dsScreenMode !== 'both' ? 'is-active' : ''
                      }`}
                      onClick={onCycleDsScreenMode}
                    >
                      {dsScreenMode === 'both' ? (
                        <Rows2 size={22} strokeWidth={2} />
                      ) : dsScreenMode === 'top' ? (
                        <PanelTop size={22} strokeWidth={2} />
                      ) : (
                        <PanelBottom size={22} strokeWidth={2} />
                      )}
                      <span className="glass-tool-copy">
                        <strong>{dsModeLabel}</strong>
                        <span>{t.inGameMenu.dsDisplayLabel}</span>
                      </span>
                    </button>
                  ) : consoleId === 'md' ? (
                    <button
                      type="button"
                      className={`glass-tool-card ${
                        megaDrivePadMode === '6btn' ? 'is-active' : ''
                      }`}
                      onClick={() => {
                        onChangeMegaDrivePadMode(
                          megaDrivePadMode === '6btn' ? '3btn' : '6btn'
                        );
                        onClose();
                      }}
                    >
                      <Gamepad2 size={22} strokeWidth={2} />
                      <span className="glass-tool-copy">
                        <strong>
                          {megaDrivePadMode === '6btn'
                            ? t.inGameMenu.md6Btn
                            : t.inGameMenu.md3Btn}
                        </strong>
                        <span>Mega Drive</span>
                      </span>
                    </button>
                  ) : consoleId === 'ps1' ? (
                    <button
                      type="button"
                      className={`glass-tool-card ${
                        ps1PadMode === 'analog' ? 'is-active' : ''
                      }`}
                      onClick={() => {
                        onChangePs1PadMode(
                          ps1PadMode === 'analog' ? 'standard' : 'analog'
                        );
                        onClose();
                      }}
                    >
                      <Gamepad2 size={22} strokeWidth={2} />
                      <span className="glass-tool-copy">
                        <strong>
                          {ps1PadMode === 'analog'
                            ? t.inGameMenu.ps1PadTileAnalog
                            : t.inGameMenu.ps1PadTileStandard}
                        </strong>
                        <span>PS1</span>
                      </span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="glass-tool-card"
                      onClick={() => {
                        onToggleOrientation();
                        onClose();
                      }}
                    >
                      {orientation === 'portrait' ? (
                        <RectangleHorizontal size={22} strokeWidth={2} />
                      ) : (
                        <Smartphone size={22} strokeWidth={2} />
                      )}
                      <span className="glass-tool-copy">
                        <strong>{t.v110.pauseMenu.orientationTitle}</strong>
                        <span>
                          {orientation === 'portrait'
                            ? t.v110.pauseMenu.orientationToLandscape
                            : t.v110.pauseMenu.orientationToPortrait}
                        </span>
                      </span>
                    </button>
                  )}
                </div>
              </div>

              {/* Groupe 2 : Console & Contrôles (2 lignes propres) */}
              <div className="glass-group">
                <span className="glass-group-heading">
                  {t.v110.pauseMenu.consoleHeading}
                </span>
                <div className="glass-rows-card">
                  <button
                    type="button"
                    className={`glass-list-row ${
                      isCommunitySkinActive ? 'is-unavailable' : ''
                    }`}
                    aria-disabled={isCommunitySkinActive}
                    onClick={() => {
                      if (isCommunitySkinActive) {
                        onNotify(t.skins.editUnavailableToast);
                        return;
                      }
                      onClose();
                      onEnterEditMode();
                    }}
                  >
                    <span className="glass-row-icon">
                      <Move size={18} />
                    </span>
                    <span className="glass-row-copy">
                      <strong>{t.inGameMenu.controlsAndScreen}</strong>
                      <span>{t.v110.pauseMenu.controlsDesc}</span>
                    </span>
                    <ChevronRight size={17} className="glass-row-chevron" />
                  </button>

                  <button
                    type="button"
                    className="glass-list-row"
                    onClick={() => setSubView('gamepad')}
                  >
                    <span className="glass-row-icon">
                      <Gamepad2 size={18} />
                    </span>
                    <span className="glass-row-copy">
                      <strong>{t.controlsAdvanced.pauseMenuRowTitle}</strong>
                      <span>
                        {t.controlsAdvanced.pauseMenuRowDesc(
                          connectedGamepadsCount
                        )}
                      </span>
                    </span>
                    <ChevronRight size={17} className="glass-row-chevron" />
                  </button>

                  <button
                    type="button"
                    className="glass-list-row"
                    onClick={() => setSubView('options')}
                  >
                    <span className="glass-row-icon">
                      <SlidersHorizontal size={18} />
                    </span>
                    <span className="glass-row-copy">
                      <strong>{t.inGameMenu.optionsTitle}</strong>
                      <span>{t.shells[shellTheme]}</span>
                    </span>
                    <ChevronRight size={17} className="glass-row-chevron" />
                  </button>
                </div>
              </div>

              {consoleId === 'ps1' && diskCount > 1 && (
                <div className="glass-group">
                  <div className="glass-disc-card">
                    <div className="glass-disc-head">
                      <span className="glass-row-icon">
                        <Disc size={18} />
                      </span>
                      <span className="glass-row-copy">
                        <strong>{t.inGameMenu.discLabel}</strong>
                        <span>
                          {switchingDisk
                            ? t.inGameMenu.discSwitching
                            : t.inGameMenu.discCurrent(
                                currentDisk + 1,
                                diskCount
                              )}
                        </span>
                      </span>
                    </div>
                    <div
                      className="glass-disc-pills"
                      role="group"
                      aria-label={t.inGameMenu.discLabel}
                    >
                      {Array.from({ length: diskCount }).map((_, idx) => (
                        <button
                          key={idx}
                          type="button"
                          className={`glass-disc-pill ${
                            currentDisk === idx ? 'is-active' : ''
                          }`}
                          disabled={switchingDisk || currentDisk === idx}
                          aria-pressed={currentDisk === idx}
                          onClick={async () => {
                            if (switchingDisk || currentDisk === idx) return;
                            setSwitchingDisk(true);
                            try {
                              await onChangeDisk(idx);
                            } finally {
                              setSwitchingDisk(false);
                            }
                          }}
                        >
                          {t.inGameMenu.discOption(idx + 1)}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Groupe 3 : Sauvegarde & Chargement en zone pouce (bas) */}
              <div className="glass-thumb-saves">
                <button
                  type="button"
                  className="glass-save-card"
                  disabled={savingQuick}
                  onClick={() => void handleQuickSaveClick()}
                >
                  <Save size={22} strokeWidth={2} />
                  <span className="glass-tool-copy">
                    <strong>
                      {savingQuick
                        ? t.inGameMenu.savingShort
                        : t.inGameMenu.saveTile}
                    </strong>
                    <span>{t.v110.pauseMenu.saveDesc}</span>
                  </span>
                </button>

                <button
                  type="button"
                  className="glass-save-card"
                  onClick={() => setSubView('states')}
                >
                  <span className="glass-tile-icon-wrap">
                    <History size={22} strokeWidth={2} />
                    {saveStates.length > 0 && (
                      <span className="glass-tile-badge tabular-nums">
                        {saveStates.length}
                      </span>
                    )}
                  </span>
                  <span className="glass-tool-copy">
                    <strong>{t.inGameMenu.loadTile}</strong>
                    <span>{t.v110.pauseMenu.loadDesc}</span>
                  </span>
                </button>
              </div>
            </div>
          )}

          {/* ===== SOUS-VUE : MANETTE & REMAPPING EN DIRECT ===== */}
          {subView === 'gamepad' && (
            <div className="glass-subpanel">
              <GamepadConfigPanel
                config={gamepadConfig}
                onChange={onUpdateGamepadConfig}
                initialConsoleId={consoleId}
                lockedConsoleId={consoleId}
                variant="glass"
                onNotify={onNotify}
              />
            </div>
          )}

          {/* ===== SOUS-VUE : CODES DE TRICHE EN DIRECT ===== */}
          {subView === 'cheats' && (
            <div className="glass-subpanel">
              <CheatsPanel
                romId={romId}
                consoleId={consoleId}
                variant="glass"
                onCheatsChanged={onCheatsChanged}
                onNotify={onNotify}
              />
            </div>
          )}

          {/* ===== SOUS-VUE : INSTANTANÉS ===== */}
          {subView === 'states' && (
            <div className="glass-subpanel">
              {pendingAction ? (
                <div
                  className="glass-confirm-card"
                  role="alertdialog"
                  aria-labelledby="confirm-state-action-title"
                >
                  {pendingAction.entry.thumbnailDataUrl && (
                    <img
                      src={pendingAction.entry.thumbnailDataUrl}
                      alt={
                        pendingAction.entry.isAuto
                          ? t.common.autoSaveBadge
                          : pendingAction.entry.label
                      }
                      className="glass-confirm-preview"
                    />
                  )}
                  <h2
                    id="confirm-state-action-title"
                    className="glass-confirm-title"
                  >
                    {pendingAction.type === 'load'
                      ? t.inGameMenu.confirmLoadTitle
                      : t.inGameMenu.confirmDeleteTitle}
                  </h2>
                  <p className="glass-confirm-copy">
                    <strong className="tabular-nums">
                      {pendingAction.entry.isAuto
                        ? t.inGameMenu.confirmAutoStateDate(
                            formatShortDate(pendingAction.entry.createdAt),
                            formatShortTime(pendingAction.entry.createdAt)
                          )
                        : t.inGameMenu.confirmStateDate(
                            formatShortDate(pendingAction.entry.createdAt),
                            formatShortTime(pendingAction.entry.createdAt)
                          )}
                    </strong>{' '}
                    {pendingAction.type === 'load'
                      ? t.inGameMenu.confirmLoadWarning
                      : t.inGameMenu.confirmDeleteWarning}
                  </p>
                  <div className="dialog-actions-grid">
                    <button
                      type="button"
                      className="glass-pill-btn"
                      disabled={busyPending}
                      onClick={() => setPendingAction(null)}
                    >
                      {t.common.cancel}
                    </button>
                    <button
                      type="button"
                      className={
                        pendingAction.type === 'load'
                          ? 'btn-primary'
                          : 'btn-danger'
                      }
                      disabled={busyPending}
                      onClick={() => void handleConfirmPendingAction()}
                    >
                      {pendingAction.type === 'load' ? (
                        <>
                          <Play size={15} fill="currentColor" />
                          {busyPending ? t.common.loading : t.common.load}
                        </>
                      ) : (
                        <>
                          <Trash2 size={15} />
                          {busyPending ? t.common.deleting : t.common.delete}
                        </>
                      )}
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <button
                    type="button"
                    className="btn-primary"
                    disabled={savingQuick}
                    onClick={() => void handleQuickSaveClick()}
                  >
                    <Save size={16} />
                    {savingQuick
                      ? t.inGameMenu.creatingState
                      : t.inGameMenu.createNewState}
                  </button>

                  {saveStates.length === 0 ? (
                    <p className="glass-empty-hint">
                      {t.inGameMenu.emptyStatesHint}
                    </p>
                  ) : (
                    <div className="savestate-grid">
                      {saveStates.map((entry) => {
                        const displayLabel = entry.isAuto
                          ? t.common.autoSaveBadge
                          : entry.label;
                        return (
                          <div
                            key={entry.id}
                            className={`savestate-card glass-state-card ${
                              entry.isAuto ? 'is-auto' : ''
                            }`}
                          >
                            {entry.isAuto && (
                              <span className="savestate-auto-badge">
                                {t.common.autoSaveBadge}
                              </span>
                            )}
                            {entry.thumbnailDataUrl && (
                              <button
                                type="button"
                                className="savestate-thumb-btn"
                                aria-label={t.inGameMenu.loadStateAria(
                                  displayLabel
                                )}
                                onClick={() =>
                                  setPendingAction({ type: 'load', entry })
                                }
                              >
                                <img
                                  src={entry.thumbnailDataUrl}
                                  alt={displayLabel}
                                  className="savestate-thumb"
                                />
                              </button>
                            )}
                            <div className="savestate-card-footer">
                              <span className="savestate-time tabular-nums">
                                {formatShortDate(entry.createdAt)} ·{' '}
                                {formatShortTime(entry.createdAt)}
                              </span>
                              <div className="savestate-btns">
                                <button
                                  type="button"
                                  className="mini-action-btn"
                                  onClick={() =>
                                    setPendingAction({ type: 'load', entry })
                                  }
                                >
                                  {t.common.load}
                                </button>
                                <button
                                  type="button"
                                  className="mini-action-btn"
                                  aria-label={t.gameOptions.deleteStateAria}
                                  onClick={() =>
                                    setPendingAction({ type: 'delete', entry })
                                  }
                                >
                                  <Trash2 size={14} />
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {/* ===== SOUS-VUE : COQUE & RÉGLAGES (sans dock redondant en bas) ===== */}
          {subView === 'options' && (
            <div className="glass-subpanel">
              <section className="glass-card-section">
                <h2 className="glass-section-title">
                  {t.inGameMenu.liveShellTitle}
                </h2>
                <div className="shell-swatches-grid">
                  {SHELL_THEMES.map((theme) => {
                    const isCustomActive = Boolean(
                      matchingSkinName && useImportedSkin
                    );
                    return (
                      <button
                        key={theme.id}
                        type="button"
                        className="shell-swatch-btn glass-swatch-btn"
                        aria-pressed={!isCustomActive && shellTheme === theme.id}
                        onClick={() => onChangeShell(theme.id)}
                      >
                        <span
                          className={`shell-swatch-pill ${
                            theme.id === 'minimal' ? 'is-minimal-swatch' : ''
                          }`}
                          style={
                            {
                              background: theme.swatchPrimary,
                              '--swatch-accent': theme.swatchAccent,
                            } as CSSProperties
                          }
                        />
                        <span className="shell-swatch-label-col">
                          <span className="shell-swatch-name">
                            {t.shells[theme.id]}
                          </span>
                          {theme.id === 'minimal' && (
                            <span className="shell-new-pill">
                              {t.v110.minimal.badgeNew}
                            </span>
                          )}
                        </span>
                      </button>
                    );
                  })}

                  {onImportCommunitySkin && (
                    <button
                      type="button"
                      className="shell-swatch-btn glass-swatch-btn"
                      aria-pressed={Boolean(matchingSkinName && useImportedSkin)}
                      disabled={importingSkin}
                      onClick={() => {
                        if (matchingSkinName && onActivateImportedSkin) {
                          onActivateImportedSkin();
                        } else {
                          void onImportCommunitySkin();
                        }
                      }}
                    >
                      <span className="shell-swatch-pill is-custom-skin-swatch">
                        <Sparkles size={14} />
                      </span>
                      <span className="shell-swatch-label-col">
                        <span className="shell-swatch-name">
                          {t.skins.customSwatchTitle}
                        </span>
                        <span className="shell-new-pill">
                          {matchingSkinName
                            ? spec.shortName
                            : t.skins.customSwatchImportBadge}
                        </span>
                      </span>
                    </button>
                  )}
                </div>

                {!(matchingSkinName && useImportedSkin) &&
                  shellTheme === 'minimal' && (
                    <div className="glass-opacity-row">
                      <div className="glass-opacity-head">
                        <span className="glass-option-label">
                          {t.v110.minimal.opacityTitle}
                        </span>
                        <span className="glass-opacity-pct tabular-nums">
                          {minimalOpacityPct}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={20}
                        max={95}
                        step={5}
                        value={minimalOpacityPct}
                        aria-label={t.v110.minimal.opacityTitle}
                        className="settings-range-slider"
                        onChange={(e) =>
                          onChangeMinimalOpacity(Number(e.target.value) / 100)
                        }
                      />
                    </div>
                  )}

                {matchingSkinName && useImportedSkin && (
                  <div className="glass-skin-toggle-block">
                    <div className="glass-skin-copy">
                      <span className="glass-option-label">
                        {matchingSkinName}
                      </span>
                      {matchingSkinHasLandscape && !matchingSkinHasPortrait && (
                        <span className="glass-skin-note">
                          {t.skins.inGameOrientationNote(
                            t.skins.landscapeBadge.toLowerCase()
                          )}
                        </span>
                      )}
                      {matchingSkinHasPortrait && !matchingSkinHasLandscape && (
                        <span className="glass-skin-note">
                          {t.skins.inGameOrientationNote(
                            t.skins.portraitBadge.toLowerCase()
                          )}
                        </span>
                      )}
                    </div>
                    <div className="glass-skin-actions">
                      {onImportCommunitySkin && (
                        <button
                          type="button"
                          className="glass-pill-btn"
                          disabled={importingSkin}
                          onClick={() => void onImportCommunitySkin()}
                        >
                          <RefreshCw
                            size={13}
                            className={importingSkin ? 'is-spinning' : ''}
                          />
                          <span>
                            {importingSkin
                              ? t.skins.importingBtn
                              : t.skins.replaceBtn}
                          </span>
                        </button>
                      )}
                      {onDeleteCommunitySkin && (
                        <button
                          type="button"
                          className="glass-pill-btn is-danger"
                          disabled={importingSkin}
                          onClick={() => void onDeleteCommunitySkin()}
                        >
                          <Trash2 size={13} />
                          <span>{t.skins.deleteBtn}</span>
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {!__SEROM_ANDROID__ &&
                  !isNativeAndroid() &&
                  onInstallWebCatalogSkin && (
                    <WebCatalogSkinPicker
                      consoleId={consoleId}
                      installedSkin={installedSkin}
                      busy={importingSkin}
                      variant="glass"
                      onSelectRemoteSkin={onInstallWebCatalogSkin}
                    />
                  )}
              </section>

              <section className="glass-card-section">
                {consoleId === 'ds' && (
                  <div className="glass-option-row">
                    <span className="glass-option-label">
                      {t.inGameMenu.dsDisplayLabel}
                    </span>
                    <div
                      className="segmented-control glass-segmented"
                      role="group"
                      aria-label={t.inGameMenu.dsDisplayLabel}
                    >
                      {dsScreenModes.map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          className="segmented-option"
                          aria-pressed={dsScreenMode === opt.value}
                          onClick={() => onChangeDsScreenMode(opt.value)}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {consoleId === 'n64' && (
                  <div className="glass-option-row">
                    <span className="glass-option-label">
                      {t.inGameMenu.n64RenderLabel}
                    </span>
                    <div
                      className="segmented-control glass-segmented"
                      role="group"
                      aria-label={t.inGameMenu.n64RenderLabel}
                    >
                      {(
                        [
                          { value: 'auto', label: t.inGameMenu.n64RenderAuto },
                          { value: 'fast', label: t.inGameMenu.n64RenderFast },
                          {
                            value: 'compat',
                            label: t.inGameMenu.n64RenderCompat,
                          },
                        ] as { value: N64RenderMode; label: string }[]
                      ).map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          className="segmented-option"
                          aria-pressed={n64RenderMode === opt.value}
                          onClick={() => onChangeN64RenderMode(opt.value)}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {consoleId === 'ps1' && (
                  <div className="glass-option-row">
                    <span className="glass-option-label">
                      {t.inGameMenu.ps1PadLabel}
                    </span>
                    <div
                      className="segmented-control glass-segmented"
                      role="group"
                      aria-label={t.inGameMenu.ps1PadLabel}
                    >
                      {(
                        [
                          {
                            value: 'standard',
                            label: t.inGameMenu.ps1PadStandard,
                          },
                          {
                            value: 'analog',
                            label: t.inGameMenu.ps1PadAnalog,
                          },
                        ] as { value: Ps1PadMode; label: string }[]
                      ).map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          className="segmented-option"
                          aria-pressed={ps1PadMode === opt.value}
                          onClick={() => onChangePs1PadMode(opt.value)}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="glass-option-row">
                  <span className="glass-option-label">
                    {t.inGameMenu.screenFilterLabel}
                  </span>
                  <div
                    className="segmented-control glass-segmented"
                    role="group"
                    aria-label={t.inGameMenu.screenFilterLabel}
                  >
                    {filters.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        className="segmented-option"
                        aria-pressed={screenFilter === opt.value}
                        onClick={() => onChangeFilter(opt.value)}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="glass-switch-row">
                  <span className="glass-option-label">
                    {t.inGameMenu.hapticsLabel}
                  </span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={hapticsEnabled}
                    aria-label={t.settings.hapticsAria}
                    className="switch-toggle"
                    onClick={onToggleHaptics}
                  >
                    <span className="switch-thumb" />
                  </button>
                </div>

                <div className="glass-switch-row">
                  <span className="glass-option-label">
                    {t.inGameMenu.uiSoundsLabel}
                  </span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={soundEffectsEnabled}
                    aria-label={t.settings.uiSoundsAria}
                    className="switch-toggle"
                    onClick={onToggleSoundEffects}
                  >
                    <span className="switch-thumb" />
                  </button>
                </div>

                <div className="glass-switch-row">
                  <span className="glass-option-label">
                    {t.inGameMenu.autoSaveLabel}
                  </span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={autoSaveEnabled}
                    aria-label={t.settings.autoSaveAria}
                    className="switch-toggle"
                    onClick={onToggleAutoSave}
                  >
                    <span className="switch-thumb" />
                  </button>
                </div>

                {/* Orientation discrète conservée ici pour DS, MD & PS1 dont la 4e tuile principale est spécialisée */}
                {(consoleId === 'ds' ||
                  consoleId === 'md' ||
                  consoleId === 'ps1') && (
                  <button
                    type="button"
                    className="glass-pill-btn"
                    onClick={() => {
                      onToggleOrientation();
                      onClose();
                    }}
                  >
                    {orientation === 'portrait' ? (
                      <RectangleHorizontal size={16} />
                    ) : (
                      <Smartphone size={16} />
                    )}
                    <span>
                      {orientation === 'portrait'
                        ? t.inGameMenu.landscapeShell
                        : t.inGameMenu.portraitShell}
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  className="glass-reset-layout-btn"
                  onClick={() => {
                    onApplyIdealFit();
                    onClose();
                  }}
                >
                  <RotateCcw size={16} />
                  <span className="glass-reset-copy">
                    <strong>{t.v110.pauseMenu.resetLayoutTitle}</strong>
                    <span>{t.v110.pauseMenu.resetLayoutDesc}</span>
                  </span>
                </button>
              </section>

              <section className="glass-card-section">
                <h2 className="glass-section-title">
                  {t.inGameMenu.cartridgeSaveTitle}
                </h2>
                {/* Pas de filtre accept restrictif pour éviter qu'Android ne grise les .sav/.srm/.dsv */}
                <input
                  ref={sramInputRef}
                  type="file"
                  className="sr-only"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = '';
                    if (file) {
                      void onImportSram(file);
                      onClose();
                    }
                  }}
                />
                <div className="dialog-actions-grid">
                  <button
                    type="button"
                    className="glass-pill-btn glass-sram-single-line"
                    onClick={() => void onExportSram()}
                  >
                    <Download size={15} />
                    <span>{t.inGameMenu.exportSram}</span>
                  </button>
                  <button
                    type="button"
                    className="glass-pill-btn glass-sram-single-line"
                    onClick={() => {
                      if (isNativeAndroid()) {
                        onClose();
                        void onImportSram();
                      } else {
                        sramInputRef.current?.click();
                      }
                    }}
                  >
                    <Upload size={15} />
                    <span>{t.inGameMenu.importSram}</span>
                  </button>
                </div>
              </section>

              <button
                type="button"
                className={`glass-pill-btn is-danger ${
                  confirmRestart ? 'is-confirming' : ''
                }`}
                onClick={() => {
                  if (!confirmRestart) {
                    setConfirmRestart(true);
                    return;
                  }
                  setConfirmRestart(false);
                  onRestart();
                  onClose();
                }}
              >
                <RotateCcw size={16} />
                <span>
                  {confirmRestart
                    ? t.v110.pauseMenu.confirmRestart
                    : t.inGameMenu.restartConsole}
                </span>
              </button>
            </div>
          )}
        </div>

        {/* Barre inférieure unifiée uniquement sur le menu principal (Quitter · Son · Reprendre) */}
        {subView === 'grid' && (
          <footer className="glass-menu-dock-v2">
            <button
              type="button"
              className="glass-dock-quit"
              onClick={() => void onExitGame()}
            >
              <Home size={18} />
              <span>{t.v110.pauseMenu.quitBtn}</span>
            </button>

            <button
              type="button"
              className={`glass-dock-sound ${muted ? 'is-muted' : ''}`}
              aria-label={muted ? t.inGameMenu.unmute : t.inGameMenu.mute}
              title={muted ? t.inGameMenu.unmute : t.inGameMenu.mute}
              onClick={onToggleMute}
            >
              {muted ? <VolumeX size={19} /> : <Volume2 size={19} />}
            </button>

            <button
              type="button"
              className="glass-dock-resume"
              onClick={handleResume}
            >
              <Play size={17} fill="currentColor" />
              <span>{t.v110.pauseMenu.resumeBtn}</span>
            </button>
          </footer>
        )}
      </div>
    </dialog>
  );
}
