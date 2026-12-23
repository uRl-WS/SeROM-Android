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
  type ChangeEvent,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import {
  AlignHorizontalJustifyCenter,
  AlignVerticalJustifyCenter,
  Check,
  ChevronDown,
  Code2,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FolderOpen,
  GitFork,
  Globe,
  Grid2x2,
  Image as ImageIcon,
  Layers,
  Lock,
  Menu,
  Moon,
  Palette,
  Play,
  RefreshCw,
  RotateCcw,
  Search,
  Share2,
  ShieldCheck,
  Sparkles,
  Sun,
  Trash2,
  Type,
  Upload,
  X,
} from 'lucide-react';
import {
  ANDROID_SOURCE_URL,
  GOOGLE_PLAY_URL,
  SKINS_CATALOG_URL,
  SKINS_REPO_URL,
  SKINS_SUBMIT_ISSUE_URL,
  WEBSPELL_LEGAL_URL,
  WEBSPELL_PRIVACY_URL,
} from '../data/links';
import { CONSOLES, CONSOLE_LIST } from '../data/shells';
import { useI18n } from '../i18n';
import { useLandingI18n } from '../i18n/landing';
import { getSkinsHubCatalog } from '../i18n/skinsHub';
import {
  STUDIO_PRESETS,
  applyPresetToConfig,
  buildCommunitySubmitUrl,
  buildDefaultOrientationLayout,
  buildSeromSkinPackage,
  createDefaultStudioConfig,
  hydrateStudioConfigFromRemix,
  renderSkinLayoutToCanvas,
  type StudioBezelStyle,
  type StudioButtonShape,
  type StudioButtonStyle,
  type StudioControlItem,
  type StudioControlStyleOverride,
  type StudioDecoLayer,
  type StudioMenuIcon,
  type StudioRect,
  type StudioSkinConfig,
  type StudioTexture,
} from '../skins/seromSkinBuilder';
import {
  isAllowedRemoteSkinUrl,
  parseAndSanitizeWebSkinArchive,
  sanitizeUploadedImageFileToPngDataUrl,
} from '../skins/webSkinSecurity';
import {
  installWebSkinFromRemoteUrl,
  saveWebInstalledSkin,
} from '../skins/webSkinStore';
import type {
  AppLanguage,
  ColorSchemePreference,
  ConsoleId,
  InstalledCommunitySkin,
  OrientationMode,
} from '../types/serom';
import { BrandLogo } from './BrandLogo';
import { GooglePlayGlyph } from './GooglePlayGlyph';

export interface CommunitySkinCatalogItem {
  id: string;
  slug: string;
  name: string;
  author: string;
  authorUrl?: string | null;
  consoleId: ConsoleId;
  version: string;
  license: string;
  descriptionFr: string;
  descriptionEn: string;
  tags: string[];
  hasPortrait: boolean;
  hasLandscape: boolean;
  fileName: string;
  sizeBytes: number;
  downloadUrl: string;
  previewUrl: string;
  official?: boolean;
  derivedFrom?: { skinId: string; name: string; author: string } | null;
  updatedAt?: string;
}

interface CommunityCatalogResponse {
  schemaVersion: number;
  count: number;
  skins: CommunitySkinCatalogItem[];
}

interface WebSkinsHubPageProps {
  colorScheme: ColorSchemePreference;
  language: AppLanguage;
  onChangeColorScheme: (scheme: ColorSchemePreference) => void;
  onChangeLanguage: (language: AppLanguage) => void;
  onNavigateLanding: () => void;
  onOpenWebEmulator: () => void;
  onTestSkinInWebEmulator?: (skin: InstalledCommunitySkin) => void;
}

type HubTab = 'gallery' | 'studio';

type SelectedTarget =
  | { kind: 'screen'; id: string }
  | { kind: 'control'; id: string }
  | { kind: 'deco'; id: string }
  | null;

interface DragSession {
  pointerId: number;
  mode: 'move' | 'resize';
  target: NonNullable<SelectedTarget>;
  startClientX: number;
  startClientY: number;
  initialFrame: StudioRect;
  boxWidthPx: number;
  boxHeightPx: number;
  aspectRatio: number | null;
}

function triggerBlobDownload(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

function clampRect(
  rect: StudioRect,
  maxW: number,
  maxH: number,
  minSize: number
): StudioRect {
  const w = Math.max(minSize, Math.min(maxW, Math.round(rect.width)));
  const h = Math.max(minSize, Math.min(maxH, Math.round(rect.height)));
  const x = Math.max(0, Math.min(maxW - w, Math.round(rect.x)));
  const y = Math.max(0, Math.min(maxH - h, Math.round(rect.y)));
  return { x, y, width: w, height: h };
}

function isWebPlayableConsole(consoleId: ConsoleId): boolean {
  return !CONSOLES[consoleId]?.androidOnly;
}

const ALL_TEXTURES: StudioTexture[] = [
  'crystal-ice',
  'smoked-cyber',
  'walnut-wood',
  'ceramic-dual',
  'carbon',
  'brushed-metal',
  'grid',
  'matte',
];

const ALL_BUTTON_STYLES: StudioButtonStyle[] = [
  'tactile-3d',
  'glass',
  'neon',
  'flat',
  'retro-matte',
];

const ALL_BEZEL_STYLES: StudioBezelStyle[] = [
  'classic',
  'neon',
  'metallic',
  'borderless',
];

const ALL_MENU_ICONS: StudioMenuIcon[] = [
  'text',
  'burger',
  'gear',
  'pause',
  'home',
];

const ALL_SHAPES: StudioButtonShape[] = ['auto', 'round', 'pill', 'squircle'];

/**
 * Page Web dédiée `serom.app/skins` & `serom.app/en/skins` :
 * - Onglet 1 : Galerie communautaire branchée en direct sur `SeROM-Android-Skins/catalog.json`
 *   (téléchargement, test en direct sur `/play` pour les 8 consoles Web, et Remix local)
 * - Onglet 2 : Studio créateur `.seromskin` v2 100 % local et sécurisé
 */
export function WebSkinsHubPage({
  colorScheme,
  language,
  onChangeColorScheme,
  onChangeLanguage,
  onNavigateLanding,
  onOpenWebEmulator,
  onTestSkinInWebEmulator,
}: WebSkinsHubPageProps) {
  const { t, lang, formatFileSize } = useI18n();
  const landing = useLandingI18n();
  const hub = useMemo(() => getSkinsHubCatalog(lang), [lang]);

  const [activeTab, setActiveTab] = useState<HubTab>('gallery');
  const [scrolled, setScrolled] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  // --- État Galerie communautaire ---
  const [catalogItems, setCatalogItems] = useState<CommunitySkinCatalogItem[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [consoleFilter, setConsoleFilter] = useState<ConsoleId | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [busyCardId, setBusyCardId] = useState<string | null>(null);
  const [galleryToast, setGalleryToast] = useState<string | null>(null);

  // --- État Studio .seromskin v2 ---
  const [config, setConfig] = useState<StudioSkinConfig>(() =>
    createDefaultStudioConfig('psp', 0)
  );
  const [stageOrientation, setStageOrientation] =
    useState<OrientationMode>('portrait');
  const [selectedTarget, setSelectedTarget] = useState<SelectedTarget>(null);
  const [snapToGrid, setSnapToGrid] = useState(true);
  const [showGuides, setShowGuides] = useState(true);
  const [lockScreenRatio, setLockScreenRatio] = useState(true);
  const [activeGuides, setActiveGuides] = useState<{
    x: number | null;
    y: number | null;
  }>({ x: null, y: null });
  const [exporting, setExporting] = useState(false);
  const [exportMessage, setExportMessage] = useState<{
    kind: 'ok' | 'error';
    text: string;
  } | null>(null);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const shellBoxRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<DragSession | null>(null);
  const galleryTabRef = useRef<HTMLButtonElement>(null);
  const studioTabRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('tab') === 'studio') {
      setActiveTab('studio');
    }
    const syncScroll = () => setScrolled(window.scrollY > 10);
    syncScroll();
    window.addEventListener('scroll', syncScroll, { passive: true });
    return () => window.removeEventListener('scroll', syncScroll);
  }, []);

  const fetchCatalog = useCallback(async () => {
    setCatalogLoading(true);
    setCatalogError(null);
    try {
      const res = await fetch(
        `${SKINS_CATALOG_URL}?t=${Math.floor(Date.now() / 60000)}`
      );
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as CommunityCatalogResponse;
      const safeList = (Array.isArray(data.skins) ? data.skins : []).filter(
        (item) =>
          isAllowedRemoteSkinUrl(item.downloadUrl) &&
          isAllowedRemoteSkinUrl(item.previewUrl)
      );
      setCatalogItems(safeList);
    } catch {
      setCatalogError(hub.galleryError);
    } finally {
      setCatalogLoading(false);
    }
  }, [hub.galleryError]);

  useEffect(() => {
    void fetchCatalog();
  }, [fetchCatalog]);

  // Synchronise le rendu Canvas dès que la config ou l'orientation change dans le Studio
  useEffect(() => {
    if (activeTab !== 'studio') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    let cancelled = false;
    void renderSkinLayoutToCanvas(canvas, config, stageOrientation, {
      scale: 2,
      forExport: false,
    }).catch(() => {
      if (!cancelled) {
        // Ignorer une image invalide
      }
    });
    return () => {
      cancelled = true;
    };
  }, [activeTab, config, stageOrientation]);

  const isDarkActive =
    colorScheme === 'dark' ||
    (colorScheme === 'system' &&
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches);

  const handleToggleTheme = () => {
    onChangeColorScheme(isDarkActive ? 'light' : 'dark');
  };

  const handleToggleLang = () => {
    const current = language === 'system' ? lang : language;
    onChangeLanguage(current === 'fr' ? 'en' : 'fr');
  };

  const handleTabKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (
      e.key === 'ArrowRight' ||
      e.key === 'ArrowLeft' ||
      e.key === 'Home' ||
      e.key === 'End'
    ) {
      e.preventDefault();
      const next: HubTab =
        e.key === 'Home'
          ? 'gallery'
          : e.key === 'End'
            ? 'studio'
            : activeTab === 'gallery'
              ? 'studio'
              : 'gallery';
      setActiveTab(next);
      (next === 'gallery' ? galleryTabRef : studioTabRef).current?.focus();
    }
  };

  // --- Filtrage Galerie ---
  const countsByConsole = useMemo(() => {
    const map: Partial<Record<ConsoleId, number>> = {};
    for (const item of catalogItems) {
      map[item.consoleId] = (map[item.consoleId] ?? 0) + 1;
    }
    return map;
  }, [catalogItems]);

  const filteredSkins = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return catalogItems.filter((item) => {
      if (consoleFilter !== 'all' && item.consoleId !== consoleFilter) {
        return false;
      }
      if (!q) return true;
      const hay = [
        item.name,
        item.author,
        item.consoleId,
        CONSOLES[item.consoleId]?.shortName ?? '',
        item.descriptionFr,
        item.descriptionEn,
        ...item.tags,
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [catalogItems, consoleFilter, searchQuery]);

  // --- Actions Galerie : Tester sur /play ou Remixer en copie locale ---
  const handleTestGallerySkin = async (skin: CommunitySkinCatalogItem) => {
    if (busyCardId) return;
    setBusyCardId(`test:${skin.id}`);
    setGalleryToast(null);
    try {
      const { skin: sanitized } = await installWebSkinFromRemoteUrl(
        skin.downloadUrl,
        skin.fileName
      );
      if (onTestSkinInWebEmulator) {
        onTestSkinInWebEmulator(sanitized);
      } else {
        onOpenWebEmulator();
      }
    } catch (err) {
      setGalleryToast(
        err instanceof Error ? err.message : hub.galleryError
      );
    } finally {
      setBusyCardId(null);
    }
  };

  const handleRemixGallerySkin = async (skin: CommunitySkinCatalogItem) => {
    if (busyCardId) return;
    setBusyCardId(`remix:${skin.id}`);
    setGalleryToast(null);
    try {
      if (!isAllowedRemoteSkinUrl(skin.downloadUrl)) {
        throw new Error('URL de skin non autorisée.');
      }
      const res = await fetch(skin.downloadUrl);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const buf = await res.arrayBuffer();
      const parsed = await parseAndSanitizeWebSkinArchive(buf, skin.fileName);
      const portraitAsset = parsed.skin.assetFiles['portrait.png'] ?? null;
      const landscapeAsset = parsed.skin.assetFiles['landscape.png'] ?? null;
      const nextCfg = hydrateStudioConfigFromRemix(parsed.studioJson, {
        skinId: skin.id,
        name: skin.name,
        author: skin.author,
        consoleId: skin.consoleId,
        portraitDataUrl: portraitAsset,
        landscapeDataUrl: landscapeAsset,
      });
      setConfig(nextCfg);
      setStageOrientation(nextCfg.includePortrait ? 'portrait' : 'landscape');
      setSelectedTarget(null);
      setExportMessage(null);
      setActiveTab('studio');
    } catch (err) {
      setGalleryToast(
        err instanceof Error ? err.message : hub.galleryError
      );
    } finally {
      setBusyCardId(null);
    }
  };

  // --- Helpers Studio ---
  const activeLayout =
    stageOrientation === 'portrait' ? config.portrait : config.landscape;

  const updateActiveLayout = useCallback(
    (
      updater: (
        prev: StudioSkinConfig['portrait']
      ) => StudioSkinConfig['portrait']
    ) => {
      setConfig((prev) => ({
        ...prev,
        [stageOrientation]: updater(prev[stageOrientation]),
      }));
    },
    [stageOrientation]
  );

  const updateControlItem = useCallback(
    (
      itemId: string,
      updater: (item: StudioControlItem) => StudioControlItem,
      syncAcrossOrientations = false
    ) => {
      setConfig((prev) => {
        const applyList = (list: StudioControlItem[]) =>
          list.map((it) => (it.id === itemId ? updater(it) : it));
        if (syncAcrossOrientations && prev.syncStylesAcrossOrientations) {
          return {
            ...prev,
            portrait: { ...prev.portrait, items: applyList(prev.portrait.items) },
            landscape: {
              ...prev.landscape,
              items: applyList(prev.landscape.items),
            },
          };
        }
        return {
          ...prev,
          [stageOrientation]: {
            ...prev[stageOrientation],
            items: applyList(prev[stageOrientation].items),
          },
        };
      });
    },
    [stageOrientation]
  );

  const handleOpenLocalSkinForRemix = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setExportMessage(null);
    try {
      const buf = await file.arrayBuffer();
      const parsed = await parseAndSanitizeWebSkinArchive(buf, file.name);
      const nextCfg = hydrateStudioConfigFromRemix(parsed.studioJson, {
        skinId: parsed.skin.identifier,
        name: parsed.skin.name,
        author: 'Import local',
        consoleId: parsed.skin.consoleId,
        portraitDataUrl: parsed.skin.assetFiles['portrait.png'] ?? null,
        landscapeDataUrl: parsed.skin.assetFiles['landscape.png'] ?? null,
      });
      setConfig(nextCfg);
      setStageOrientation(nextCfg.includePortrait ? 'portrait' : 'landscape');
      setSelectedTarget(null);
    } catch (err) {
      setExportMessage({
        kind: 'error',
        text: err instanceof Error ? err.message : hub.studioExportError,
      });
    }
  };

  const handleChangeConsole = (nextConsole: ConsoleId) => {
    const nextSpec = CONSOLES[nextConsole];
    const prevSpec = CONSOLES[config.consoleId];
    const isDefaultName =
      config.name === `Mon Skin ${prevSpec.shortName}` ||
      config.name === `My ${prevSpec.shortName} Skin`;
    const activePreset = STUDIO_PRESETS.find((p) => p.id === config.palette.id);

    setConfig((prev) => {
      const updated: StudioSkinConfig = {
        ...prev,
        consoleId: nextConsole,
        name: isDefaultName
          ? lang === 'en'
            ? `My ${nextSpec.shortName} Skin`
            : `Mon Skin ${nextSpec.shortName}`
          : prev.name,
        bezelCaption: `SEROM · ${nextSpec.shortName}`,
        portrait: buildDefaultOrientationLayout(nextConsole, 'portrait'),
        landscape: buildDefaultOrientationLayout(nextConsole, 'landscape'),
      };
      return activePreset ? applyPresetToConfig(updated, activePreset) : updated;
    });
    setSelectedTarget(null);
    setExportMessage(null);
  };

  const handleToggleOrientationInclude = (
    ori: OrientationMode,
    checked: boolean
  ) => {
    setConfig((prev) => {
      const nextPort = ori === 'portrait' ? checked : prev.includePortrait;
      const nextLand = ori === 'landscape' ? checked : prev.includeLandscape;
      if (!nextPort && !nextLand) return prev;
      return {
        ...prev,
        includePortrait: nextPort,
        includeLandscape: nextLand,
      };
    });
    if (!checked && stageOrientation === ori) {
      setStageOrientation(ori === 'portrait' ? 'landscape' : 'portrait');
      setSelectedTarget(null);
    }
  };

  const handleUploadSafeImage = async (
    slot: 'portrait' | 'landscape' | 'stick' | 'button' | 'sticker',
    e: ChangeEvent<HTMLInputElement>,
    buttonId?: string
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setExportMessage(null);
    try {
      const maxDim = slot === 'button' || slot === 'stick' || slot === 'sticker' ? 512 : 2048;
      const safePngUrl = await sanitizeUploadedImageFileToPngDataUrl(file, maxDim);

      if (slot === 'button' && buttonId) {
        updateControlItem(
          buttonId,
          (it) => ({ ...it, customImageDataUrl: safePngUrl }),
          true
        );
        return;
      }

      if (slot === 'sticker') {
        const id = `deco-${Date.now().toString(36)}`;
        const newSticker: StudioDecoLayer = {
          id,
          kind: 'sticker',
          label: file.name.replace(/\.[^.]+$/, '').slice(0, 18) || 'Sticker',
          frame: {
            x: Math.round(activeLayout.mappingWidth / 2 - 44),
            y: Math.round(activeLayout.mappingHeight / 2 - 44),
            width: 88,
            height: 88,
          },
          opacity: 0.95,
          imageDataUrl: safePngUrl,
        };
        updateActiveLayout((prev) => ({
          ...prev,
          decos: [...(prev.decos ?? []), newSticker],
        }));
        setSelectedTarget({ kind: 'deco', id });
        return;
      }

      setConfig((prev) => ({
        ...prev,
        designMode: slot === 'stick' ? prev.designMode : 'custom-image',
        customPortraitDataUrl:
          slot === 'portrait' ? safePngUrl : prev.customPortraitDataUrl,
        customLandscapeDataUrl:
          slot === 'landscape' ? safePngUrl : prev.customLandscapeDataUrl,
        customThumbstickDataUrl:
          slot === 'stick' ? safePngUrl : prev.customThumbstickDataUrl,
      }));
      if (slot === 'portrait' || slot === 'landscape') {
        setStageOrientation(slot);
      }
    } catch (err) {
      setExportMessage({
        kind: 'error',
        text: err instanceof Error ? err.message : hub.studioExportError,
      });
    }
  };

  const handleAddTextDeco = () => {
    const id = `deco-${Date.now().toString(36)}`;
    const newText: StudioDecoLayer = {
      id,
      kind: 'text',
      label: 'Texte',
      text: config.name.trim().slice(0, 22) || 'SÉROM EDITION',
      color: config.palette.accent,
      fontSize: 13,
      opacity: 0.9,
      frame: {
        x: Math.round(activeLayout.mappingWidth / 2 - 80),
        y: stageOrientation === 'portrait' ? 32 : 362,
        width: 160,
        height: 26,
      },
    };
    updateActiveLayout((prev) => ({
      ...prev,
      decos: [...(prev.decos ?? []), newText],
    }));
    setSelectedTarget({ kind: 'deco', id });
  };

  const handleDeleteDeco = (decoId: string) => {
    updateActiveLayout((prev) => ({
      ...prev,
      decos: (prev.decos ?? []).filter((d) => d.id !== decoId),
    }));
    if (selectedTarget?.kind === 'deco' && selectedTarget.id === decoId) {
      setSelectedTarget(null);
    }
  };

  const handleResetIdealLayout = () => {
    const fresh = buildDefaultOrientationLayout(config.consoleId, stageOrientation);
    const activePreset = STUDIO_PRESETS.find((p) => p.id === config.palette.id);
    updateActiveLayout(() => fresh);
    if (activePreset) {
      setConfig((prev) => applyPresetToConfig(prev, activePreset));
    }
    setSelectedTarget(null);
  };

  const handleResetSingleTarget = () => {
    if (!selectedTarget) return;
    const ideal = buildDefaultOrientationLayout(config.consoleId, stageOrientation);
    if (selectedTarget.kind === 'screen') {
      const defSc = ideal.screens.find((s) => s.id === selectedTarget.id);
      if (!defSc) return;
      updateActiveLayout((prev) => ({
        ...prev,
        screens: prev.screens.map((s) =>
          s.id === selectedTarget.id ? { ...s, frame: { ...defSc.frame } } : s
        ),
      }));
    } else if (selectedTarget.kind === 'control') {
      const defItem = ideal.items.find((i) => i.id === selectedTarget.id);
      if (!defItem) return;
      updateActiveLayout((prev) => ({
        ...prev,
        items: prev.items.map((it) =>
          it.id === selectedTarget.id
            ? {
                ...it,
                frame: { ...defItem.frame },
                edgePadding: defItem.edgePadding,
              }
            : it
        ),
      }));
    }
  };

  const handleToggleOptionalItem = (itemId: string) => {
    if (itemId === 'menu') return; // Sécurité : MENU est toujours obligatoire
    setConfig((prev) => {
      const toggleIn = (items: StudioControlItem[]) =>
        items.map((it) =>
          it.id === itemId && !it.required
            ? { ...it, enabled: !it.enabled }
            : it
        );
      return {
        ...prev,
        portrait: { ...prev.portrait, items: toggleIn(prev.portrait.items) },
        landscape: { ...prev.landscape, items: toggleIn(prev.landscape.items) },
      };
    });
  };

  // --- Manipulation Drag & Resize directe + Smart Guides magnétiques ---
  const getTargetFrame = useCallback(
    (target: NonNullable<SelectedTarget>): StudioRect | null => {
      if (target.kind === 'screen') {
        return activeLayout.screens.find((s) => s.id === target.id)?.frame ?? null;
      }
      if (target.kind === 'deco') {
        return (activeLayout.decos ?? []).find((d) => d.id === target.id)?.frame ?? null;
      }
      return activeLayout.items.find((i) => i.id === target.id)?.frame ?? null;
    },
    [activeLayout]
  );

  const applyTargetFrame = useCallback(
    (target: NonNullable<SelectedTarget>, nextRect: StudioRect) => {
      const clamped = clampRect(
        nextRect,
        activeLayout.mappingWidth,
        activeLayout.mappingHeight,
        target.kind === 'screen' ? 64 : 18
      );
      updateActiveLayout((prev) => {
        if (target.kind === 'screen') {
          return {
            ...prev,
            screens: prev.screens.map((s) =>
              s.id === target.id ? { ...s, frame: clamped } : s
            ),
          };
        }
        if (target.kind === 'deco') {
          return {
            ...prev,
            decos: (prev.decos ?? []).map((d) =>
              d.id === target.id ? { ...d, frame: clamped } : d
            ),
          };
        }
        return {
          ...prev,
          items: prev.items.map((it) =>
            it.id === target.id ? { ...it, frame: clamped } : it
          ),
        };
      });
    },
    [activeLayout.mappingHeight, activeLayout.mappingWidth, updateActiveLayout]
  );

  const computeSmartSnap = useCallback(
    (
      target: NonNullable<SelectedTarget>,
      rawX: number,
      rawY: number,
      w: number,
      h: number
    ): { x: number; y: number; guideX: number | null; guideY: number | null } => {
      if (!snapToGrid) {
        return { x: Math.round(rawX), y: Math.round(rawY), guideX: null, guideY: null };
      }

      const refXs: number[] = [activeLayout.mappingWidth / 2];
      const refYs: number[] = [activeLayout.mappingHeight / 2];

      const collect = (rect: StudioRect) => {
        refXs.push(rect.x, rect.x + rect.width / 2, rect.x + rect.width);
        refYs.push(rect.y, rect.y + rect.height / 2, rect.y + rect.height);
      };

      for (const s of activeLayout.screens) {
        if (target.kind === 'screen' && target.id === s.id) continue;
        collect(s.frame);
      }
      for (const it of activeLayout.items) {
        if (!it.enabled) continue;
        if (target.kind === 'control' && target.id === it.id) continue;
        collect(it.frame);
      }
      for (const d of activeLayout.decos ?? []) {
        if (target.kind === 'deco' && target.id === d.id) continue;
        collect(d.frame);
      }

      const THRESH = 5;
      let snappedX = Math.round(rawX / 2) * 2;
      let guideX: number | null = null;
      let bestDx = THRESH + 1;
      for (const rx of refXs) {
        for (const [candidate, offset] of [
          [rawX, 0],
          [rawX + w / 2, -w / 2],
          [rawX + w, -w],
        ] as const) {
          const dist = Math.abs(candidate - rx);
          if (dist < bestDx) {
            bestDx = dist;
            snappedX = Math.round(rx + offset);
            guideX = rx;
          }
        }
      }

      let snappedY = Math.round(rawY / 2) * 2;
      let guideY: number | null = null;
      let bestDy = THRESH + 1;
      for (const ry of refYs) {
        for (const [candidate, offset] of [
          [rawY, 0],
          [rawY + h / 2, -h / 2],
          [rawY + h, -h],
        ] as const) {
          const dist = Math.abs(candidate - ry);
          if (dist < bestDy) {
            bestDy = dist;
            snappedY = Math.round(ry + offset);
            guideY = ry;
          }
        }
      }

      return { x: snappedX, y: snappedY, guideX, guideY };
    },
    [activeLayout, snapToGrid]
  );

  const handleBoxPointerDown = (
    e: ReactPointerEvent<HTMLElement>,
    target: NonNullable<SelectedTarget>,
    mode: 'move' | 'resize'
  ) => {
    e.preventDefault();
    e.stopPropagation();
    const shell = shellBoxRef.current;
    const initialFrame = getTargetFrame(target);
    if (!shell || !initialFrame) return;

    const rect = shell.getBoundingClientRect();
    let aspectRatio: number | null = null;
    if (mode === 'resize') {
      if (target.kind === 'screen' && lockScreenRatio) {
        aspectRatio = initialFrame.width / Math.max(1, initialFrame.height);
      } else if (target.kind === 'control') {
        const ctrl = activeLayout.items.find((i) => i.id === target.id);
        if (
          ctrl &&
          (ctrl.kind === 'dpad' || ctrl.kind === 'stick' || ctrl.kind === 'face')
        ) {
          aspectRatio = 1;
        }
      }
    }

    setSelectedTarget(target);
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      pointerId: e.pointerId,
      mode,
      target,
      startClientX: e.clientX,
      startClientY: e.clientY,
      initialFrame: { ...initialFrame },
      boxWidthPx: Math.max(1, rect.width),
      boxHeightPx: Math.max(1, rect.height),
      aspectRatio,
    };
  };

  const handleBoxPointerMove = (e: ReactPointerEvent<HTMLElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    e.preventDefault();

    const dxLogical =
      ((e.clientX - drag.startClientX) / drag.boxWidthPx) *
      activeLayout.mappingWidth;
    const dyLogical =
      ((e.clientY - drag.startClientY) / drag.boxHeightPx) *
      activeLayout.mappingHeight;

    if (drag.mode === 'move') {
      const snapped = computeSmartSnap(
        drag.target,
        drag.initialFrame.x + dxLogical,
        drag.initialFrame.y + dyLogical,
        drag.initialFrame.width,
        drag.initialFrame.height
      );
      setActiveGuides({ x: snapped.guideX, y: snapped.guideY });
      applyTargetFrame(drag.target, {
        ...drag.initialFrame,
        x: snapped.x,
        y: snapped.y,
      });
    } else {
      const snap = (v: number) =>
        snapToGrid ? Math.round(v / 2) * 2 : Math.round(v);
      let nextW = Math.max(18, snap(drag.initialFrame.width + dxLogical));
      let nextH = Math.max(18, snap(drag.initialFrame.height + dyLogical));
      if (drag.aspectRatio) {
        nextH = Math.max(18, Math.round(nextW / drag.aspectRatio));
      }
      setActiveGuides({ x: null, y: null });
      applyTargetFrame(drag.target, {
        ...drag.initialFrame,
        width: nextW,
        height: nextH,
      });
    }
  };

  const handleBoxPointerUp = (e: ReactPointerEvent<HTMLElement>) => {
    if (dragRef.current?.pointerId === e.pointerId) {
      dragRef.current = null;
      setActiveGuides({ x: null, y: null });
    }
  };

  const selectedScreen =
    selectedTarget?.kind === 'screen'
      ? activeLayout.screens.find((s) => s.id === selectedTarget.id) ?? null
      : null;
  const selectedControl =
    selectedTarget?.kind === 'control'
      ? activeLayout.items.find((i) => i.id === selectedTarget.id) ?? null
      : null;
  const selectedDeco =
    selectedTarget?.kind === 'deco'
      ? (activeLayout.decos ?? []).find((d) => d.id === selectedTarget.id) ?? null
      : null;

  const selectedLabel = selectedScreen
    ? selectedScreen.label
    : selectedControl
      ? selectedControl.label
      : selectedDeco
        ? selectedDeco.label
        : null;

  const selectedFrame =
    selectedScreen?.frame ?? selectedControl?.frame ?? selectedDeco?.frame ?? null;

  const optionalButtons = useMemo(() => {
    const seen = new Map<
      string,
      { id: string; label: string; enabled: boolean; required: boolean }
    >();
    for (const it of [...config.portrait.items, ...config.landscape.items]) {
      if ((it.optional || it.required) && !seen.has(it.id)) {
        seen.set(it.id, {
          id: it.id,
          label: it.label,
          enabled: it.enabled,
          required: Boolean(it.required),
        });
      }
    }
    return Array.from(seen.values());
  }, [config.landscape.items, config.portrait.items]);

  // --- Export local .seromskin, preview.png & Test en direct dans `/play` ---
  const handleDownloadSeromSkin = async () => {
    if (exporting) return;
    setExporting(true);
    setExportMessage(null);
    try {
      const built = await buildSeromSkinPackage(config);
      triggerBlobDownload(built.archiveBlob, built.fileName);
      setExportMessage({
        kind: 'ok',
        text: hub.studioExportReady(
          built.fileName,
          formatFileSize(built.sizeBytes)
        ),
      });
    } catch {
      setExportMessage({ kind: 'error', text: hub.studioExportError });
    } finally {
      setExporting(false);
    }
  };

  const handleTestStudioSkinInBrowser = async () => {
    if (exporting || !isWebPlayableConsole(config.consoleId)) return;
    setExporting(true);
    setExportMessage(null);
    try {
      const built = await buildSeromSkinPackage(config);
      const buf = new ArrayBuffer(built.archiveBytes.byteLength);
      new Uint8Array(buf).set(built.archiveBytes);
      const parsed = await parseAndSanitizeWebSkinArchive(buf, built.fileName);
      await saveWebInstalledSkin(parsed.skin);
      if (onTestSkinInWebEmulator) {
        onTestSkinInWebEmulator(parsed.skin);
      } else {
        onOpenWebEmulator();
      }
    } catch (err) {
      setExportMessage({
        kind: 'error',
        text: err instanceof Error ? err.message : hub.studioExportError,
      });
    } finally {
      setExporting(false);
    }
  };

  const handleDownloadPreviewPng = async () => {
    if (exporting) return;
    setExporting(true);
    try {
      const built = await buildSeromSkinPackage(config);
      triggerBlobDownload(built.previewBlob, `${built.slug}-preview.png`);
    } catch {
      setExportMessage({ kind: 'error', text: hub.studioExportError });
    } finally {
      setExporting(false);
    }
  };

  const communitySubmitUrl = useMemo(
    () => buildCommunitySubmitUrl(config),
    [config]
  );

  const patchControlStyle = (
    itemId: string,
    patch: Partial<StudioControlStyleOverride>
  ) => {
    updateControlItem(
      itemId,
      (it) => ({
        ...it,
        styleOverride: {
          ...it.styleOverride,
          ...patch,
        },
      }),
      true
    );
  };

  return (
    <div className="landing-page skins-hub-page">
      <header className={`landing-header ${scrolled ? 'is-scrolled' : ''}`}>
        <div className="landing-header-inner">
          <a
            href={lang === 'en' ? '/en' : '/'}
            className="landing-brand"
            aria-label="SéROM"
            onClick={(e) => {
              e.preventDefault();
              onNavigateLanding();
            }}
          >
            <BrandLogo />
          </a>

          <nav className="landing-nav" aria-label={landing.navAria}>
            <ul className="landing-nav-links">
              <li>
                <a
                  href={lang === 'en' ? '/en' : '/'}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigateLanding();
                  }}
                >
                  {hub.navHome}
                </a>
              </li>
              <li>
                <a
                  href={lang === 'en' ? '/en/skins' : '/skins'}
                  aria-current="page"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {hub.navSkins}
                </a>
              </li>
              <li>
                <a
                  href={SKINS_REPO_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  GitHub
                </a>
              </li>
            </ul>

            <div className="landing-nav-actions">
              <a
                href={lang === 'fr' ? '/en/skins' : '/skins'}
                hrefLang={lang === 'fr' ? 'en' : 'fr'}
                className="landing-icon-btn"
                onClick={(e) => {
                  e.preventDefault();
                  handleToggleLang();
                }}
                aria-label={
                  lang === 'fr' ? 'Switch to English' : 'Passer en français'
                }
              >
                <Globe size={16} />
                <span>{lang.toUpperCase()}</span>
              </a>

              <button
                type="button"
                className="landing-icon-btn"
                onClick={handleToggleTheme}
                aria-label={
                  isDarkActive ? t.settings.themeLight : t.settings.themeDark
                }
              >
                {isDarkActive ? <Sun size={16} /> : <Moon size={16} />}
              </button>

              <button
                type="button"
                className="landing-nav-web-btn"
                onClick={onOpenWebEmulator}
              >
                <Play size={14} fill="currentColor" />
                <span>{hub.navPlay}</span>
              </button>

              <button
                type="button"
                className="landing-mobile-menu-btn"
                aria-expanded={mobileNavOpen}
                aria-controls="skins-mobile-drawer"
                aria-label={landing.menuButtonLabel}
                onClick={() => setMobileNavOpen((prev) => !prev)}
              >
                {mobileNavOpen ? <X size={18} /> : <Menu size={18} />}
              </button>
            </div>
          </nav>
        </div>

        {mobileNavOpen && (
          <div id="skins-mobile-drawer" className="landing-mobile-drawer">
            <a
              href={lang === 'en' ? '/en' : '/'}
              onClick={(e) => {
                e.preventDefault();
                setMobileNavOpen(false);
                onNavigateLanding();
              }}
            >
              {hub.navHome}
            </a>
            <a
              href={SKINS_REPO_URL}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setMobileNavOpen(false)}
            >
              {hub.galleryRepoLink}
            </a>
            <a
              href={GOOGLE_PLAY_URL}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setMobileNavOpen(false)}
            >
              {landing.ctaAndroidReady}
            </a>
            <button
              type="button"
              className="landing-drawer-web-btn"
              onClick={() => {
                setMobileNavOpen(false);
                onOpenWebEmulator();
              }}
            >
              <Play size={15} fill="currentColor" />
              <span>{hub.navPlay}</span>
            </button>
          </div>
        )}
      </header>

      <main className="skins-hub-main">
        {/* Hero éditorial sobre */}
        <section className="skins-hub-hero">
          <p className="skins-hub-eyebrow">{hub.heroEyebrow}</p>
          <h1 className="skins-hub-title">{hub.heroTitle}</h1>
          <p className="skins-hub-subtitle">{hub.heroSubtitle}</p>
        </section>

        {/* Onglets Galerie / Studio (ARIA tablist accessible) */}
        <div
          className="skins-tablist"
          role="tablist"
          aria-label={hub.tabListAria}
          onKeyDown={handleTabKeyDown}
        >
          <button
            ref={galleryTabRef}
            type="button"
            id="skins-tab-gallery"
            role="tab"
            aria-selected={activeTab === 'gallery'}
            tabIndex={activeTab === 'gallery' ? 0 : -1}
            className="skins-tab-btn"
            onClick={() => setActiveTab('gallery')}
          >
            <Layers size={17} aria-hidden="true" />
            <span>{hub.tabGallery}</span>
            {catalogItems.length > 0 && (
              <span className="skins-tab-count">{catalogItems.length}</span>
            )}
          </button>

          <button
            ref={studioTabRef}
            type="button"
            id="skins-tab-studio"
            role="tab"
            aria-selected={activeTab === 'studio'}
            tabIndex={activeTab === 'studio' ? 0 : -1}
            className="skins-tab-btn"
            onClick={() => setActiveTab('studio')}
          >
            <Sparkles size={17} aria-hidden="true" />
            <span>{hub.tabStudio}</span>
          </button>
        </div>

        {/* ===================== ONGLET 1 : GALERIE COMMUNAUTAIRE ===================== */}
        <section
          role="tabpanel"
          aria-labelledby="skins-tab-gallery"
          className="skins-tabpanel"
          hidden={activeTab !== 'gallery'}
        >
          <div className="skins-panel-inner">
            <div className="skins-gallery-toolbar">
              <div className="skins-toolbar-top">
                <div className="skins-search-box">
                  <Search
                    size={16}
                    className="skins-search-icon"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    className="skins-search-input"
                    placeholder={hub.gallerySearchPlaceholder}
                    aria-label={hub.gallerySearchAria}
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>

                <div className="skins-toolbar-links">
                  <a
                    href={SKINS_REPO_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="skins-pill-link"
                  >
                    <Code2 size={15} aria-hidden="true" />
                    <span>{hub.galleryRepoLink}</span>
                    <ExternalLink size={12} aria-hidden="true" />
                  </a>
                  <button
                    type="button"
                    className="skins-pill-link is-accent"
                    onClick={() => setActiveTab('studio')}
                  >
                    <Palette size={15} aria-hidden="true" />
                    <span>{hub.tabStudio}</span>
                  </button>
                </div>
              </div>

              <div
                className="skins-console-filters"
                role="group"
                aria-label={hub.studioConsoleLabel}
              >
                <button
                  type="button"
                  className="skins-filter-chip"
                  aria-pressed={consoleFilter === 'all'}
                  onClick={() => setConsoleFilter('all')}
                >
                  <span>{hub.galleryFilterAll}</span>
                  <span className="skins-filter-chip-count">
                    {catalogItems.length}
                  </span>
                </button>
                {CONSOLE_LIST.map((spec) => {
                  const count = countsByConsole[spec.id] ?? 0;
                  return (
                    <button
                      key={spec.id}
                      type="button"
                      className="skins-filter-chip"
                      aria-pressed={consoleFilter === spec.id}
                      onClick={() => setConsoleFilter(spec.id)}
                    >
                      <span>{spec.shortName}</span>
                      {count > 0 && (
                        <span className="skins-filter-chip-count">{count}</span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {galleryToast && (
              <p className="studio-feedback is-error" role="status">
                {galleryToast}
              </p>
            )}

            {catalogLoading && catalogItems.length === 0 ? (
              <div className="skins-empty-state">
                <RefreshCw
                  size={22}
                  className="is-spinning"
                  aria-hidden="true"
                />
                <p>{hub.galleryLoading}</p>
              </div>
            ) : catalogError ? (
              <div className="skins-empty-state">
                <p>{catalogError}</p>
                <button
                  type="button"
                  className="landing-cta-secondary"
                  onClick={() => void fetchCatalog()}
                >
                  <RefreshCw size={15} />
                  <span>{hub.galleryRetry}</span>
                </button>
              </div>
            ) : filteredSkins.length === 0 ? (
              <div className="skins-empty-state">
                <p>{hub.galleryEmptyFilter}</p>
                <button
                  type="button"
                  className="landing-cta-primary"
                  onClick={() => {
                    if (consoleFilter !== 'all') {
                      handleChangeConsole(consoleFilter);
                    }
                    setActiveTab('studio');
                  }}
                >
                  <Sparkles size={16} />
                  <span>{hub.galleryEmptyCreateCta}</span>
                </button>
              </div>
            ) : (
              <div className="skins-grid">
                {filteredSkins.map((skin) => {
                  const consoleSpec = CONSOLES[skin.consoleId];
                  const webPlayable = isWebPlayableConsole(skin.consoleId);
                  const desc =
                    lang === 'en'
                      ? skin.descriptionEn || skin.descriptionFr
                      : skin.descriptionFr || skin.descriptionEn;
                  return (
                    <article key={skin.id} className="skins-card">
                      <img
                        src={skin.previewUrl}
                        alt={`${skin.name} — ${consoleSpec?.shortName ?? skin.consoleId.toUpperCase()}`}
                        loading="lazy"
                        decoding="async"
                        width={1200}
                        height={675}
                      />
                      <header className="skins-card-head">
                        <div className="skins-card-badges">
                          <span className="skins-badge is-console">
                            {consoleSpec?.shortName ??
                              skin.consoleId.toUpperCase()}
                          </span>
                          {skin.official && (
                            <span className="skins-badge is-official">
                              {hub.galleryOfficialBadge}
                            </span>
                          )}
                          {webPlayable ? (
                            <span className="skins-badge is-web">
                              {hub.galleryWebReadyBadge}
                            </span>
                          ) : (
                            <span className="skins-badge">
                              {hub.galleryAndroidOnlyBadge}
                            </span>
                          )}
                          {skin.hasPortrait && (
                            <span className="skins-badge">
                              {hub.galleryPortrait}
                            </span>
                          )}
                          {skin.hasLandscape && (
                            <span className="skins-badge">
                              {hub.galleryLandscape}
                            </span>
                          )}
                        </div>
                        <h2 className="skins-card-title">{skin.name}</h2>
                      </header>

                      {skin.derivedFrom?.name && (
                        <p className="skins-card-derived">
                          {hub.galleryDerivedBadge(
                            skin.derivedFrom.name,
                            skin.derivedFrom.author
                          )}
                        </p>
                      )}

                      <p className="skins-card-desc">{desc}</p>

                      <div className="skins-card-meta">
                        {skin.authorUrl ? (
                          <a
                            href={skin.authorUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="skins-card-author"
                          >
                            {hub.galleryAuthorBy(skin.author)}
                          </a>
                        ) : (
                          <span className="skins-card-author">
                            {hub.galleryAuthorBy(skin.author)}
                          </span>
                        )}
                        <span className="tabular-nums">
                          {skin.license} · {formatFileSize(skin.sizeBytes)}
                        </span>
                      </div>

                      <footer className="skins-card-footer">
                        <a
                          href={skin.downloadUrl}
                          download={skin.fileName}
                          className="skins-download-btn"
                        >
                          <Download size={15} aria-hidden="true" />
                          <span>{hub.galleryDownloadBtn}</span>
                        </a>

                        {webPlayable && (
                          <button
                            type="button"
                            className="skins-card-action-btn is-test"
                            disabled={busyCardId !== null}
                            onClick={() => void handleTestGallerySkin(skin)}
                          >
                            <Play size={14} fill="currentColor" aria-hidden="true" />
                            <span>
                              {busyCardId === `test:${skin.id}`
                                ? hub.galleryTestingWebBtn
                                : hub.galleryTestWebBtn}
                            </span>
                          </button>
                        )}

                        <button
                          type="button"
                          className="skins-card-action-btn"
                          disabled={busyCardId !== null}
                          onClick={() => void handleRemixGallerySkin(skin)}
                        >
                          <GitFork size={14} aria-hidden="true" />
                          <span>
                            {busyCardId === `remix:${skin.id}`
                              ? hub.galleryRemixingBtn
                              : hub.galleryRemixBtn}
                          </span>
                        </button>
                      </footer>
                    </article>
                  );
                })}
              </div>
            )}

            {/* Guide d'installation rapide */}
            <aside className="skins-install-card">
              <h2 className="skins-install-title">{hub.installTitle}</h2>
              <ol className="skins-install-steps">
                {hub.installSteps.map((step, idx) => (
                  <li key={step} className="skins-install-step">
                    <span className="skins-step-num" aria-hidden="true">
                      {idx + 1}
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
              <p className="skins-install-note">{hub.installFormatsNote}</p>
            </aside>
          </div>
        </section>

        {/* ===================== ONGLET 2 : STUDIO .SEROMSKIN v2 ===================== */}
        <section
          role="tabpanel"
          aria-labelledby="skins-tab-studio"
          className="skins-tabpanel"
          hidden={activeTab !== 'studio'}
        >
          <div className="studio-workbench">
            {/* Colonne gauche : catégories repliables en accordéon */}
            <div className="studio-sidebar">
              <div className="studio-top-utility">
                <label className="studio-upload-label">
                  <FolderOpen size={15} aria-hidden="true" />
                  <span>{hub.studioOpenExistingBtn}</span>
                  <input
                    type="file"
                    accept=".seromskin,.deltaskin,.manicskin,.gammaskin,.zip"
                    className="studio-upload-input"
                    onChange={(e) => void handleOpenLocalSkinForRemix(e)}
                  />
                </label>

                {config.derivedFrom && (
                  <p className="studio-remix-banner">
                    <span>
                      {hub.studioRemixBanner(
                        config.derivedFrom.name,
                        config.derivedFrom.author
                      )}
                    </span>
                  </p>
                )}
              </div>

              {/* Accordéon 1 : Console & identité */}
              <details className="studio-accordion" open>
                <summary className="studio-accordion-summary">
                  <span>{hub.studioStepIdentity}</span>
                  <span className="studio-accordion-right">
                    <span className="studio-accordion-pill">
                      {CONSOLES[config.consoleId].shortName}
                    </span>
                    <ChevronDown size={16} className="studio-accordion-chevron" />
                  </span>
                </summary>
                <div className="studio-accordion-body">
                  <div className="studio-field">
                    <label htmlFor="studio-console" className="studio-label">
                      {hub.studioConsoleLabel}
                    </label>
                    <select
                      id="studio-console"
                      className="studio-select"
                      value={config.consoleId}
                      onChange={(e) =>
                        handleChangeConsole(e.target.value as ConsoleId)
                      }
                    >
                      {CONSOLE_LIST.map((spec) => (
                        <option key={spec.id} value={spec.id}>
                          {spec.shortName} — {t.consoles[spec.id].label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="studio-field">
                    <label htmlFor="studio-name" className="studio-label">
                      {hub.studioSkinNameLabel}
                    </label>
                    <input
                      id="studio-name"
                      type="text"
                      maxLength={60}
                      className="studio-input"
                      value={config.name}
                      onChange={(e) =>
                        setConfig((prev) => ({ ...prev, name: e.target.value }))
                      }
                    />
                  </div>

                  <div className="studio-field">
                    <label htmlFor="studio-author" className="studio-label">
                      {hub.studioAuthorLabel}
                    </label>
                    <input
                      id="studio-author"
                      type="text"
                      maxLength={40}
                      className="studio-input"
                      placeholder={hub.studioAuthorPlaceholder}
                      value={config.author}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          author: e.target.value,
                        }))
                      }
                    />
                  </div>

                  <div className="studio-field">
                    <label htmlFor="studio-desc" className="studio-label">
                      {hub.studioDescLabel}
                    </label>
                    <input
                      id="studio-desc"
                      type="text"
                      maxLength={140}
                      className="studio-input"
                      placeholder={hub.studioDescPlaceholder}
                      value={config.description}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          description: e.target.value,
                        }))
                      }
                    />
                  </div>

                  <div className="studio-field">
                    <span className="studio-label">
                      {hub.studioOrientationsLabel}
                    </span>
                    <div className="studio-check-row">
                      <label className="studio-checkbox">
                        <input
                          type="checkbox"
                          checked={config.includePortrait}
                          onChange={(e) =>
                            handleToggleOrientationInclude(
                              'portrait',
                              e.target.checked
                            )
                          }
                        />
                        <span>{hub.studioPortraitCheck}</span>
                      </label>
                      <label className="studio-checkbox">
                        <input
                          type="checkbox"
                          checked={config.includeLandscape}
                          onChange={(e) =>
                            handleToggleOrientationInclude(
                              'landscape',
                              e.target.checked
                            )
                          }
                        />
                        <span>{hub.studioLandscapeCheck}</span>
                      </label>
                    </div>
                  </div>
                </div>
              </details>

              {/* Accordéon 2 : Matériaux, couleurs & style */}
              <details className="studio-accordion" open>
                <summary className="studio-accordion-summary">
                  <span>{hub.studioStepDesign}</span>
                  <span className="studio-accordion-right">
                    <span className="studio-accordion-pill">
                      {hub.studioTextures[config.texture]}
                    </span>
                    <ChevronDown size={16} className="studio-accordion-chevron" />
                  </span>
                </summary>
                <div className="studio-accordion-body">
                  <div
                    className="studio-segmented"
                    role="group"
                    aria-label={hub.studioStepDesign}
                  >
                    <button
                      type="button"
                      className="studio-seg-btn"
                      aria-pressed={config.designMode === 'generator'}
                      onClick={() =>
                        setConfig((prev) => ({
                          ...prev,
                          designMode: 'generator',
                        }))
                      }
                    >
                      {hub.studioModeGenerator}
                    </button>
                    <button
                      type="button"
                      className="studio-seg-btn"
                      aria-pressed={config.designMode === 'custom-image'}
                      onClick={() =>
                        setConfig((prev) => ({
                          ...prev,
                          designMode: 'custom-image',
                        }))
                      }
                    >
                      {hub.studioModeCustomImage}
                    </button>
                  </div>

                  {config.designMode === 'generator' ? (
                    <>
                      <div className="studio-field">
                        <span className="studio-label">
                          {hub.studioPresetsLabel}
                        </span>
                        <div className="studio-presets-row">
                          {STUDIO_PRESETS.map((preset) => (
                            <button
                              key={preset.id}
                              type="button"
                              className="studio-preset-btn"
                              aria-pressed={config.palette.id === preset.id}
                              onClick={() =>
                                setConfig((prev) =>
                                  applyPresetToConfig(prev, preset)
                                )
                              }
                            >
                              <span
                                className="studio-preset-dot"
                                style={{
                                  background: preset.bgTop,
                                  boxShadow: `inset 0 0 0 2.5px ${preset.accent}`,
                                }}
                              />
                              <span>{preset.name}</span>
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="studio-field">
                        <span className="studio-label">
                          {hub.studioTextureLabel}
                        </span>
                        <div className="studio-chips-grid">
                          {ALL_TEXTURES.map((tex) => (
                            <button
                              key={tex}
                              type="button"
                              className="studio-texture-btn"
                              aria-pressed={config.texture === tex}
                              onClick={() =>
                                setConfig((prev) => ({ ...prev, texture: tex }))
                              }
                            >
                              {hub.studioTextures[tex]}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="studio-field">
                        <span className="studio-label">
                          {hub.studioButtonStyleLabel}
                        </span>
                        <div className="studio-chips-grid">
                          {ALL_BUTTON_STYLES.map((st) => (
                            <button
                              key={st}
                              type="button"
                              className="studio-texture-btn"
                              aria-pressed={config.buttonStyle === st}
                              onClick={() =>
                                setConfig((prev) => ({
                                  ...prev,
                                  buttonStyle: st,
                                }))
                              }
                            >
                              {hub.studioButtonStyles[st]}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="studio-field">
                        <span className="studio-label">
                          {hub.studioBezelStyleLabel}
                        </span>
                        <div className="studio-chips-grid">
                          {ALL_BEZEL_STYLES.map((bz) => (
                            <button
                              key={bz}
                              type="button"
                              className="studio-texture-btn"
                              aria-pressed={config.bezelStyle === bz}
                              onClick={() =>
                                setConfig((prev) => ({
                                  ...prev,
                                  bezelStyle: bz,
                                }))
                              }
                            >
                              {hub.studioBezelStyles[bz]}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="studio-field">
                        <label htmlFor="studio-grad-angle" className="studio-label">
                          <span>{hub.studioGradientAngleLabel}</span>
                          <span className="tabular-nums">
                            {config.palette.gradientAngle}°
                          </span>
                        </label>
                        <input
                          id="studio-grad-angle"
                          type="range"
                          min={0}
                          max={360}
                          step={5}
                          className="studio-range"
                          value={config.palette.gradientAngle}
                          onChange={(e) =>
                            setConfig((prev) => ({
                              ...prev,
                              palette: {
                                ...prev.palette,
                                id: 'custom',
                                gradientAngle: Number(e.target.value),
                              },
                            }))
                          }
                        />
                      </div>

                      <label className="studio-checkbox">
                        <input
                          type="checkbox"
                          checked={config.palette.useMidColor}
                          onChange={(e) =>
                            setConfig((prev) => ({
                              ...prev,
                              palette: {
                                ...prev.palette,
                                id: 'custom',
                                useMidColor: e.target.checked,
                              },
                            }))
                          }
                        />
                        <span>{hub.studioUseMidColorLabel}</span>
                      </label>

                      <div className="studio-colors-grid">
                        {(
                          [
                            ['bgTop', hub.studioColorBgTop],
                            ...(config.palette.useMidColor
                              ? ([['bgMid', hub.studioColorBgMid]] as const)
                              : []),
                            ['bgBot', hub.studioColorBgBot],
                            ['bezel', hub.studioColorBezel],
                            ['accent', hub.studioColorAccent],
                            ['btnBg', hub.studioColorBtn],
                            ['ink', hub.studioColorInk],
                          ] as const
                        ).map(([key, label]) => (
                          <label key={key} className="studio-color-item">
                            <span>{label}</span>
                            <input
                              type="color"
                              className="studio-color-picker"
                              value={config.palette[key]}
                              onChange={(e) =>
                                setConfig((prev) => ({
                                  ...prev,
                                  palette: {
                                    ...prev.palette,
                                    id: 'custom',
                                    [key]: e.target.value,
                                  },
                                }))
                              }
                            />
                          </label>
                        ))}
                      </div>

                      <div className="studio-field">
                        <label htmlFor="studio-caption" className="studio-label">
                          {hub.studioBezelCaptionLabel}
                        </label>
                        <input
                          id="studio-caption"
                          type="text"
                          maxLength={36}
                          className="studio-input"
                          value={config.bezelCaption}
                          onChange={(e) =>
                            setConfig((prev) => ({
                              ...prev,
                              bezelCaption: e.target.value,
                            }))
                          }
                        />
                      </div>

                      <label className="studio-checkbox">
                        <input
                          type="checkbox"
                          checked={config.translucentLandscape}
                          onChange={(e) =>
                            setConfig((prev) => ({
                              ...prev,
                              translucentLandscape: e.target.checked,
                            }))
                          }
                        />
                        <span>{hub.studioTranslucentLandscape}</span>
                      </label>
                    </>
                  ) : (
                    <div className="studio-upload-row">
                      <p className="studio-hint">{hub.studioCustomBgHint}</p>

                      <div className="studio-upload-bar">
                        <label className="studio-upload-label">
                          <Upload size={15} aria-hidden="true" />
                          <span>
                            {config.customPortraitDataUrl
                              ? `✓ ${hub.studioUploadPortrait}`
                              : hub.studioUploadPortrait}
                          </span>
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            className="studio-upload-input"
                            onChange={(e) =>
                              void handleUploadSafeImage('portrait', e)
                            }
                          />
                        </label>
                        {config.customPortraitDataUrl && (
                          <button
                            type="button"
                            className="studio-clear-btn"
                            onClick={() =>
                              setConfig((prev) => ({
                                ...prev,
                                customPortraitDataUrl: null,
                              }))
                            }
                          >
                            {hub.studioClearImage}
                          </button>
                        )}
                      </div>

                      <div className="studio-upload-bar">
                        <label className="studio-upload-label">
                          <Upload size={15} aria-hidden="true" />
                          <span>
                            {config.customLandscapeDataUrl
                              ? `✓ ${hub.studioUploadLandscape}`
                              : hub.studioUploadLandscape}
                          </span>
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            className="studio-upload-input"
                            onChange={(e) =>
                              void handleUploadSafeImage('landscape', e)
                            }
                          />
                        </label>
                        {config.customLandscapeDataUrl && (
                          <button
                            type="button"
                            className="studio-clear-btn"
                            onClick={() =>
                              setConfig((prev) => ({
                                ...prev,
                                customLandscapeDataUrl: null,
                              }))
                            }
                          >
                            {hub.studioClearImage}
                          </button>
                        )}
                      </div>

                      {(config.consoleId === 'psp' ||
                        config.consoleId === 'ps1' ||
                        config.consoleId === 'n64') && (
                        <div className="studio-upload-bar">
                          <label className="studio-upload-label">
                            <ImageIcon size={15} aria-hidden="true" />
                            <span>
                              {config.customThumbstickDataUrl
                                ? `✓ ${hub.studioUploadStick}`
                                : hub.studioUploadStick}
                            </span>
                            <input
                              type="file"
                              accept="image/png,image/jpeg,image/webp"
                              className="studio-upload-input"
                              onChange={(e) =>
                                void handleUploadSafeImage('stick', e)
                              }
                            />
                          </label>
                          {config.customThumbstickDataUrl && (
                            <button
                              type="button"
                              className="studio-clear-btn"
                              onClick={() =>
                                setConfig((prev) => ({
                                  ...prev,
                                  customThumbstickDataUrl: null,
                                }))
                              }
                            >
                              {hub.studioClearImage}
                            </button>
                          )}
                        </div>
                      )}

                      <label className="studio-checkbox">
                        <input
                          type="checkbox"
                          checked={config.cutoutCustomBg}
                          onChange={(e) =>
                            setConfig((prev) => ({
                              ...prev,
                              cutoutCustomBg: e.target.checked,
                            }))
                          }
                        />
                        <span>{hub.studioCutoutCustomBg}</span>
                      </label>

                      <label className="studio-checkbox">
                        <input
                          type="checkbox"
                          checked={config.drawControlsOverCustomBg}
                          onChange={(e) =>
                            setConfig((prev) => ({
                              ...prev,
                              drawControlsOverCustomBg: e.target.checked,
                            }))
                          }
                        />
                        <span>{hub.studioDrawControlsOverCustomBg}</span>
                      </label>
                    </div>
                  )}

                  <label className="studio-checkbox">
                    <input
                      type="checkbox"
                      checked={config.syncStylesAcrossOrientations}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          syncStylesAcrossOrientations: e.target.checked,
                        }))
                      }
                    />
                    <span>{hub.studioSyncOrientationsLabel}</span>
                  </label>
                </div>
              </details>

              {/* Accordéon 3 : Raccourcis rapides (MENU obligatoire verrouillé) */}
              <details className="studio-accordion">
                <summary className="studio-accordion-summary">
                  <span>{hub.studioStepQuickButtons}</span>
                  <span className="studio-accordion-right">
                    <span className="studio-accordion-pill">
                      {optionalButtons.filter((b) => b.enabled).length}/
                      {optionalButtons.length}
                    </span>
                    <ChevronDown size={16} className="studio-accordion-chevron" />
                  </span>
                </summary>
                <div className="studio-accordion-body">
                  <p className="studio-hint">{hub.studioQuickButtonsHint}</p>
                  <div className="studio-quick-toggles">
                    {optionalButtons.map((btn) => (
                      <button
                        key={btn.id}
                        type="button"
                        className={`studio-quick-chip ${
                          btn.required ? 'is-locked' : ''
                        }`}
                        aria-pressed={btn.enabled}
                        disabled={btn.required}
                        onClick={() => handleToggleOptionalItem(btn.id)}
                      >
                        {btn.required ? (
                          <Lock size={12} aria-hidden="true" />
                        ) : (
                          btn.enabled && <Check size={13} aria-hidden="true" />
                        )}
                        <span>{btn.label}</span>
                      </button>
                    ))}
                  </div>
                  <p className="studio-hint">{hub.studioMenuRequiredNote}</p>
                </div>
              </details>

              {/* Accordéon 4 : Textes & stickers décoratifs libres */}
              <details className="studio-accordion">
                <summary className="studio-accordion-summary">
                  <span>{hub.studioStepDecos}</span>
                  <span className="studio-accordion-right">
                    <span className="studio-accordion-pill">
                      {(activeLayout.decos ?? []).length}
                    </span>
                    <ChevronDown size={16} className="studio-accordion-chevron" />
                  </span>
                </summary>
                <div className="studio-accordion-body">
                  <p className="studio-hint">{hub.studioDecosHint}</p>
                  <div className="studio-deco-actions">
                    <button
                      type="button"
                      className="studio-secondary-btn"
                      onClick={handleAddTextDeco}
                    >
                      <Type size={14} aria-hidden="true" />
                      <span>{hub.studioAddTextDecoBtn}</span>
                    </button>
                    <label className="studio-secondary-btn">
                      <ImageIcon size={14} aria-hidden="true" />
                      <span>{hub.studioAddStickerDecoBtn}</span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        className="studio-upload-input"
                        onChange={(e) => void handleUploadSafeImage('sticker', e)}
                      />
                    </label>
                  </div>

                  {(activeLayout.decos ?? []).length > 0 && (
                    <div className="studio-deco-list">
                      {(activeLayout.decos ?? []).map((deco) => (
                        <div key={deco.id} className="studio-deco-row">
                          <button
                            type="button"
                            className="studio-deco-select-btn"
                            onClick={() =>
                              setSelectedTarget({ kind: 'deco', id: deco.id })
                            }
                          >
                            {deco.kind === 'text' ? deco.text : deco.label}
                          </button>
                          <button
                            type="button"
                            className="studio-clear-btn"
                            onClick={() => handleDeleteDeco(deco.id)}
                          >
                            <Trash2 size={13} aria-hidden="true" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </details>

              {/* Accordéon 5 : Exporter, tester & partager */}
              <details className="studio-accordion" open>
                <summary className="studio-accordion-summary">
                  <span>{hub.studioStepExport}</span>
                  <span className="studio-accordion-right">
                    <ShieldCheck
                      size={15}
                      style={{ color: 'var(--accent-serum-text)' }}
                    />
                    <ChevronDown size={16} className="studio-accordion-chevron" />
                  </span>
                </summary>
                <div className="studio-accordion-body">
                  <div className="studio-export-actions">
                    <button
                      type="button"
                      className="landing-cta-primary"
                      disabled={exporting}
                      onClick={() => void handleDownloadSeromSkin()}
                    >
                      <Download size={17} aria-hidden="true" />
                      <span>
                        {exporting
                          ? hub.studioDownloadingBtn
                          : hub.studioDownloadSkinBtn}
                      </span>
                    </button>

                    {isWebPlayableConsole(config.consoleId) ? (
                      <button
                        type="button"
                        className="studio-secondary-btn"
                        disabled={exporting}
                        onClick={() => void handleTestStudioSkinInBrowser()}
                      >
                        <Play size={15} fill="currentColor" aria-hidden="true" />
                        <span>{hub.studioTestInBrowserBtn}</span>
                      </button>
                    ) : (
                      <p className="studio-hint">
                        {hub.studioTestInBrowserAndroidNote}
                      </p>
                    )}

                    <div className="studio-export-secondary">
                      <button
                        type="button"
                        className="studio-secondary-btn"
                        disabled={exporting}
                        onClick={() => void handleDownloadPreviewPng()}
                      >
                        <ImageIcon size={15} aria-hidden="true" />
                        <span>{hub.studioDownloadPreviewBtn}</span>
                      </button>

                      <a
                        href={communitySubmitUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="studio-secondary-btn"
                      >
                        <Share2 size={15} aria-hidden="true" />
                        <span>{hub.studioSubmitCommunityBtn}</span>
                      </a>
                    </div>

                    {exportMessage && (
                      <p
                        className={`studio-feedback ${
                          exportMessage.kind === 'error' ? 'is-error' : ''
                        }`}
                        role="status"
                      >
                        {exportMessage.text}
                      </p>
                    )}

                    <p className="studio-hint">{hub.studioSecurityNote}</p>
                    <p className="studio-hint">{hub.studioAntiCopyrightNote}</p>
                  </div>
                </div>
              </details>
            </div>

            {/* Colonne droite : Scène interactive + Smart Guides + Inspecteur riche */}
            <div className="studio-stage-col">
              <div className="studio-stage-card">
                <div className="studio-stage-header">
                  <div
                    className="landing-mode-segmented"
                    role="group"
                    aria-label={hub.studioStageTitle}
                  >
                    <button
                      type="button"
                      className="landing-mode-tab"
                      aria-selected={stageOrientation === 'portrait'}
                      disabled={!config.includePortrait}
                      onClick={() => {
                        setStageOrientation('portrait');
                        setSelectedTarget(null);
                      }}
                    >
                      {hub.studioViewPortrait}
                    </button>
                    <button
                      type="button"
                      className="landing-mode-tab"
                      aria-selected={stageOrientation === 'landscape'}
                      disabled={!config.includeLandscape}
                      onClick={() => {
                        setStageOrientation('landscape');
                        setSelectedTarget(null);
                      }}
                    >
                      {hub.studioViewLandscape}
                    </button>
                  </div>

                  <div className="studio-stage-actions">
                    <button
                      type="button"
                      className="studio-mini-btn"
                      aria-pressed={snapToGrid}
                      onClick={() => setSnapToGrid((v) => !v)}
                    >
                      <Grid2x2 size={14} aria-hidden="true" />
                      <span>{hub.studioSnapGrid}</span>
                    </button>

                    <button
                      type="button"
                      className="studio-mini-btn"
                      aria-pressed={!showGuides}
                      onClick={() => setShowGuides((v) => !v)}
                    >
                      {showGuides ? (
                        <Eye size={14} aria-hidden="true" />
                      ) : (
                        <EyeOff size={14} aria-hidden="true" />
                      )}
                      <span>
                        {showGuides ? hub.studioFinalPreview : hub.studioShowGuides}
                      </span>
                    </button>

                    <button
                      type="button"
                      className="studio-mini-btn"
                      onClick={handleResetIdealLayout}
                    >
                      <RotateCcw size={14} aria-hidden="true" />
                      <span>{hub.studioResetLayout}</span>
                    </button>
                  </div>
                </div>

                {/* Aperçu interactif */}
                <div
                  className="studio-canvas-viewport"
                  onPointerDown={() => setSelectedTarget(null)}
                >
                  <div
                    ref={shellBoxRef}
                    className={`studio-canvas-shell ${
                      stageOrientation === 'portrait'
                        ? 'is-portrait'
                        : 'is-landscape'
                    }`}
                  >
                    <canvas ref={canvasRef} className="studio-canvas-el" />

                    {showGuides && (
                      <div className="studio-overlay-layer">
                        {activeGuides.x !== null && (
                          <span
                            className="studio-guide-v"
                            style={{
                              left: `${(activeGuides.x / activeLayout.mappingWidth) * 100}%`,
                            }}
                          />
                        )}
                        {activeGuides.y !== null && (
                          <span
                            className="studio-guide-h"
                            style={{
                              top: `${(activeGuides.y / activeLayout.mappingHeight) * 100}%`,
                            }}
                          />
                        )}

                        {activeLayout.screens.map((sc) => {
                          const isSelected =
                            selectedTarget?.kind === 'screen' &&
                            selectedTarget.id === sc.id;
                          return (
                            <div
                              key={sc.id}
                              className={`studio-box is-screen ${
                                isSelected ? 'is-selected' : ''
                              }`}
                              style={{
                                left: `${(sc.frame.x / activeLayout.mappingWidth) * 100}%`,
                                top: `${(sc.frame.y / activeLayout.mappingHeight) * 100}%`,
                                width: `${(sc.frame.width / activeLayout.mappingWidth) * 100}%`,
                                height: `${(sc.frame.height / activeLayout.mappingHeight) * 100}%`,
                              }}
                              onPointerDown={(e) =>
                                handleBoxPointerDown(
                                  e,
                                  { kind: 'screen', id: sc.id },
                                  'move'
                                )
                              }
                              onPointerMove={handleBoxPointerMove}
                              onPointerUp={handleBoxPointerUp}
                            >
                              <span className="studio-box-tag">{sc.label}</span>
                              {isSelected && (
                                <span
                                  className="studio-resize-handle"
                                  onPointerDown={(e) =>
                                    handleBoxPointerDown(
                                      e,
                                      { kind: 'screen', id: sc.id },
                                      'resize'
                                    )
                                  }
                                  onPointerMove={handleBoxPointerMove}
                                  onPointerUp={handleBoxPointerUp}
                                />
                              )}
                            </div>
                          );
                        })}

                        {(activeLayout.decos ?? []).map((deco) => {
                          const isSelected =
                            selectedTarget?.kind === 'deco' &&
                            selectedTarget.id === deco.id;
                          return (
                            <div
                              key={deco.id}
                              className={`studio-box is-deco ${
                                isSelected ? 'is-selected' : ''
                              }`}
                              style={{
                                left: `${(deco.frame.x / activeLayout.mappingWidth) * 100}%`,
                                top: `${(deco.frame.y / activeLayout.mappingHeight) * 100}%`,
                                width: `${(deco.frame.width / activeLayout.mappingWidth) * 100}%`,
                                height: `${(deco.frame.height / activeLayout.mappingHeight) * 100}%`,
                              }}
                              onPointerDown={(e) =>
                                handleBoxPointerDown(
                                  e,
                                  { kind: 'deco', id: deco.id },
                                  'move'
                                )
                              }
                              onPointerMove={handleBoxPointerMove}
                              onPointerUp={handleBoxPointerUp}
                            >
                              {isSelected && (
                                <>
                                  <span className="studio-box-tag">
                                    {deco.label}
                                  </span>
                                  <span
                                    className="studio-resize-handle"
                                    onPointerDown={(e) =>
                                      handleBoxPointerDown(
                                        e,
                                        { kind: 'deco', id: deco.id },
                                        'resize'
                                      )
                                    }
                                    onPointerMove={handleBoxPointerMove}
                                    onPointerUp={handleBoxPointerUp}
                                  />
                                </>
                              )}
                            </div>
                          );
                        })}

                        {activeLayout.items
                          .filter((it) => it.enabled || it.required)
                          .map((it) => {
                            const isSelected =
                              selectedTarget?.kind === 'control' &&
                              selectedTarget.id === it.id;
                            return (
                              <div
                                key={it.id}
                                className={`studio-box ${
                                  isSelected ? 'is-selected' : ''
                                }`}
                                style={{
                                  left: `${(it.frame.x / activeLayout.mappingWidth) * 100}%`,
                                  top: `${(it.frame.y / activeLayout.mappingHeight) * 100}%`,
                                  width: `${(it.frame.width / activeLayout.mappingWidth) * 100}%`,
                                  height: `${(it.frame.height / activeLayout.mappingHeight) * 100}%`,
                                }}
                                onPointerDown={(e) =>
                                  handleBoxPointerDown(
                                    e,
                                    { kind: 'control', id: it.id },
                                    'move'
                                  )
                                }
                                onPointerMove={handleBoxPointerMove}
                                onPointerUp={handleBoxPointerUp}
                              >
                                {isSelected && (
                                  <>
                                    <span className="studio-box-tag">
                                      {it.label}
                                    </span>
                                    <span
                                      className="studio-resize-handle"
                                      onPointerDown={(e) =>
                                        handleBoxPointerDown(
                                          e,
                                          { kind: 'control', id: it.id },
                                          'resize'
                                        )
                                      }
                                      onPointerMove={handleBoxPointerMove}
                                      onPointerUp={handleBoxPointerUp}
                                    />
                                  </>
                                )}
                              </div>
                            );
                          })}
                      </div>
                    )}
                  </div>
                </div>

                {/* Inspecteur contextuel complet de l'élément sélectionné */}
                <div className="studio-inspector">
                  {selectedTarget && selectedFrame && selectedLabel ? (
                    <>
                      <div className="studio-inspector-head">
                        <span>{hub.studioInspectorSelected(selectedLabel)}</span>
                        <div className="studio-inspector-quick">
                          <button
                            type="button"
                            className="studio-mini-btn"
                            title={hub.studioInspectorCenterH}
                            onClick={() =>
                              applyTargetFrame(selectedTarget, {
                                ...selectedFrame,
                                x: Math.round(
                                  (activeLayout.mappingWidth -
                                    selectedFrame.width) /
                                    2
                                ),
                              })
                            }
                          >
                            <AlignHorizontalJustifyCenter size={13} />
                            <span>{hub.studioInspectorCenterH}</span>
                          </button>
                          <button
                            type="button"
                            className="studio-mini-btn"
                            title={hub.studioInspectorCenterV}
                            onClick={() =>
                              applyTargetFrame(selectedTarget, {
                                ...selectedFrame,
                                y: Math.round(
                                  (activeLayout.mappingHeight -
                                    selectedFrame.height) /
                                    2
                                ),
                              })
                            }
                          >
                            <AlignVerticalJustifyCenter size={13} />
                            <span>{hub.studioInspectorCenterV}</span>
                          </button>
                          {selectedTarget.kind !== 'deco' ? (
                            <button
                              type="button"
                              className="studio-mini-btn"
                              onClick={handleResetSingleTarget}
                            >
                              <RotateCcw size={13} />
                              <span>{hub.studioInspectorResetItem}</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              className="studio-mini-btn"
                              onClick={() => handleDeleteDeco(selectedTarget.id)}
                            >
                              <Trash2 size={13} />
                              <span>{hub.studioDeleteDecoBtn}</span>
                            </button>
                          )}
                          {selectedScreen && (
                            <label className="studio-checkbox">
                              <input
                                type="checkbox"
                                checked={lockScreenRatio}
                                onChange={(e) =>
                                  setLockScreenRatio(e.target.checked)
                                }
                              />
                              <span>{hub.studioInspectorLockRatio}</span>
                            </label>
                          )}
                        </div>
                      </div>

                      {/* Coordonnées X / Y / W / H / Marge tactile */}
                      <div className="studio-inspector-grid">
                        {(
                          [
                            ['x', 'X'],
                            ['y', 'Y'],
                            ['width', 'W'],
                            ['height', 'H'],
                          ] as const
                        ).map(([axis, lbl]) => (
                          <label key={axis} className="studio-num-field">
                            <span>{lbl}</span>
                            <input
                              type="number"
                              className="studio-num-input"
                              value={Math.round(selectedFrame[axis])}
                              onChange={(e) => {
                                const val = Number(e.target.value);
                                if (!Number.isFinite(val)) return;
                                applyTargetFrame(selectedTarget, {
                                  ...selectedFrame,
                                  [axis]: val,
                                });
                              }}
                            />
                          </label>
                        ))}

                        {selectedControl && (
                          <label className="studio-num-field">
                            <span>{hub.studioInspectorEdgePad}</span>
                            <input
                              type="number"
                              min={0}
                              max={40}
                              className="studio-num-input"
                              value={selectedControl.edgePadding}
                              onChange={(e) => {
                                const val = Math.max(
                                  0,
                                  Math.min(40, Number(e.target.value) || 0)
                                );
                                updateControlItem(selectedControl.id, (it) => ({
                                  ...it,
                                  edgePadding: val,
                                }));
                              }}
                            />
                          </label>
                        )}
                      </div>

                      {/* Édition individuelle d'un bouton : libellé, icône MENU, couleurs, opacité, forme, image perso */}
                      {selectedControl && (
                        <>
                          <div className="studio-inspector-divider" />

                          <div className="studio-inspector-style-row">
                            {selectedControl.kind !== 'dpad' &&
                              selectedControl.kind !== 'stick' &&
                              !selectedControl.glyph && (
                                <label className="studio-num-field">
                                  <span>{hub.studioInspectorLabelField}</span>
                                  <input
                                    type="text"
                                    maxLength={12}
                                    className="studio-num-input"
                                    value={selectedControl.label}
                                    onChange={(e) =>
                                      updateControlItem(
                                        selectedControl.id,
                                        (it) => ({ ...it, label: e.target.value }),
                                        true
                                      )
                                    }
                                  />
                                </label>
                              )}

                            {selectedControl.id === 'menu' && (
                              <label className="studio-num-field">
                                <span>{hub.studioInspectorMenuVisual}</span>
                                <select
                                  className="studio-num-input"
                                  value={selectedControl.menuIcon ?? 'text'}
                                  onChange={(e) =>
                                    updateControlItem(
                                      selectedControl.id,
                                      (it) => ({
                                        ...it,
                                        menuIcon: e.target.value as StudioMenuIcon,
                                      }),
                                      true
                                    )
                                  }
                                >
                                  {ALL_MENU_ICONS.map((ic) => (
                                    <option key={ic} value={ic}>
                                      {hub.studioMenuIcons[ic]}
                                    </option>
                                  ))}
                                </select>
                              </label>
                            )}

                            {(selectedControl.kind === 'face' ||
                              selectedControl.kind === 'pill') && (
                              <label className="studio-num-field">
                                <span>{hub.studioInspectorShape}</span>
                                <select
                                  className="studio-num-input"
                                  value={selectedControl.styleOverride?.shape ?? 'auto'}
                                  onChange={(e) =>
                                    patchControlStyle(selectedControl.id, {
                                      shape: e.target.value as StudioButtonShape,
                                    })
                                  }
                                >
                                  {ALL_SHAPES.map((sh) => (
                                    <option key={sh} value={sh}>
                                      {hub.studioShapes[sh]}
                                    </option>
                                  ))}
                                </select>
                              </label>
                            )}

                            <label className="studio-num-field">
                              <span>
                                {hub.studioInspectorOpacity} (
                                {Math.round(
                                  (selectedControl.styleOverride?.opacity ?? 1) *
                                    100
                                )}
                                %)
                              </span>
                              <input
                                type="range"
                                min={10}
                                max={100}
                                step={5}
                                className="studio-range"
                                value={Math.round(
                                  (selectedControl.styleOverride?.opacity ?? 1) *
                                    100
                                )}
                                onChange={(e) =>
                                  patchControlStyle(selectedControl.id, {
                                    opacity: Number(e.target.value) / 100,
                                  })
                                }
                              />
                            </label>
                          </div>

                          <div className="studio-inspector-style-row">
                            <label className="studio-color-item">
                              <span>{hub.studioInspectorBtnBg}</span>
                              <input
                                type="color"
                                className="studio-color-picker"
                                value={
                                  selectedControl.styleOverride?.bgColor ||
                                  config.palette.btnBg
                                }
                                onChange={(e) =>
                                  patchControlStyle(selectedControl.id, {
                                    bgColor: e.target.value,
                                  })
                                }
                              />
                            </label>
                            <label className="studio-color-item">
                              <span>{hub.studioInspectorBtnBorder}</span>
                              <input
                                type="color"
                                className="studio-color-picker"
                                value={
                                  selectedControl.styleOverride?.borderColor ||
                                  (selectedControl.accent
                                    ? config.palette.accent
                                    : config.palette.btnBorder)
                                }
                                onChange={(e) =>
                                  patchControlStyle(selectedControl.id, {
                                    borderColor: e.target.value,
                                  })
                                }
                              />
                            </label>
                            <label className="studio-color-item">
                              <span>{hub.studioInspectorBtnInk}</span>
                              <input
                                type="color"
                                className="studio-color-picker"
                                value={
                                  selectedControl.styleOverride?.inkColor ||
                                  (selectedControl.accent
                                    ? config.palette.accent
                                    : config.palette.ink)
                                }
                                onChange={(e) =>
                                  patchControlStyle(selectedControl.id, {
                                    inkColor: e.target.value,
                                  })
                                }
                              />
                            </label>

                            {selectedControl.styleOverride && (
                              <button
                                type="button"
                                className="studio-clear-btn"
                                onClick={() =>
                                  updateControlItem(
                                    selectedControl.id,
                                    (it) => ({ ...it, styleOverride: undefined }),
                                    true
                                  )
                                }
                              >
                                {hub.studioInspectorResetStyle}
                              </button>
                            )}
                          </div>

                          <div className="studio-upload-bar">
                            <label className="studio-upload-label">
                              <ImageIcon size={14} aria-hidden="true" />
                              <span>
                                {selectedControl.customImageDataUrl
                                  ? `✓ ${hub.studioInspectorCustomImg}`
                                  : hub.studioInspectorCustomImg}
                              </span>
                              <input
                                type="file"
                                accept="image/png,image/jpeg,image/webp"
                                className="studio-upload-input"
                                onChange={(e) =>
                                  void handleUploadSafeImage(
                                    'button',
                                    e,
                                    selectedControl.id
                                  )
                                }
                              />
                            </label>
                            {selectedControl.customImageDataUrl && (
                              <button
                                type="button"
                                className="studio-clear-btn"
                                onClick={() =>
                                  updateControlItem(
                                    selectedControl.id,
                                    (it) => ({
                                      ...it,
                                      customImageDataUrl: null,
                                    }),
                                    true
                                  )
                                }
                              >
                                {hub.studioClearImage}
                              </button>
                            )}
                          </div>
                        </>
                      )}

                      {/* Édition d'un calque décoratif texte ou sticker */}
                      {selectedDeco && (
                        <>
                          <div className="studio-inspector-divider" />
                          <div className="studio-inspector-style-row">
                            {selectedDeco.kind === 'text' && (
                              <>
                                <label className="studio-num-field">
                                  <span>{hub.studioInspectorTextField}</span>
                                  <input
                                    type="text"
                                    maxLength={32}
                                    className="studio-num-input"
                                    value={selectedDeco.text ?? ''}
                                    onChange={(e) =>
                                      updateActiveLayout((prev) => ({
                                        ...prev,
                                        decos: (prev.decos ?? []).map((d) =>
                                          d.id === selectedDeco.id
                                            ? { ...d, text: e.target.value }
                                            : d
                                        ),
                                      }))
                                    }
                                  />
                                </label>
                                <label className="studio-num-field">
                                  <span>{hub.studioInspectorFontSize}</span>
                                  <input
                                    type="number"
                                    min={8}
                                    max={36}
                                    className="studio-num-input"
                                    value={selectedDeco.fontSize ?? 14}
                                    onChange={(e) =>
                                      updateActiveLayout((prev) => ({
                                        ...prev,
                                        decos: (prev.decos ?? []).map((d) =>
                                          d.id === selectedDeco.id
                                            ? {
                                                ...d,
                                                fontSize: Math.max(
                                                  8,
                                                  Math.min(
                                                    36,
                                                    Number(e.target.value) || 14
                                                  )
                                                ),
                                              }
                                            : d
                                        ),
                                      }))
                                    }
                                  />
                                </label>
                                <label className="studio-color-item">
                                  <span>{hub.studioInspectorBtnInk}</span>
                                  <input
                                    type="color"
                                    className="studio-color-picker"
                                    value={
                                      selectedDeco.color || config.palette.accent
                                    }
                                    onChange={(e) =>
                                      updateActiveLayout((prev) => ({
                                        ...prev,
                                        decos: (prev.decos ?? []).map((d) =>
                                          d.id === selectedDeco.id
                                            ? { ...d, color: e.target.value }
                                            : d
                                        ),
                                      }))
                                    }
                                  />
                                </label>
                              </>
                            )}
                            <label className="studio-num-field">
                              <span>
                                {hub.studioInspectorOpacity} (
                                {Math.round((selectedDeco.opacity ?? 0.92) * 100)}
                                %)
                              </span>
                              <input
                                type="range"
                                min={10}
                                max={100}
                                step={5}
                                className="studio-range"
                                value={Math.round(
                                  (selectedDeco.opacity ?? 0.92) * 100
                                )}
                                onChange={(e) =>
                                  updateActiveLayout((prev) => ({
                                    ...prev,
                                    decos: (prev.decos ?? []).map((d) =>
                                      d.id === selectedDeco.id
                                        ? {
                                            ...d,
                                            opacity: Number(e.target.value) / 100,
                                          }
                                        : d
                                    ),
                                  }))
                                }
                              />
                            </label>
                          </div>
                        </>
                      )}
                    </>
                  ) : (
                    <p className="studio-hint">{hub.studioInspectorEmpty}</p>
                  )}
                </div>

                <p className="studio-hint">{hub.studioStageHint}</p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="landing-footer">
        <div className="landing-footer-inner">
          <div className="landing-footer-brand">
            <BrandLogo />
          </div>
          <p className="landing-footer-note">{landing.footerNote}</p>
          <div className="landing-footer-links">
            <a
              href={GOOGLE_PLAY_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="landing-footer-link"
            >
              <GooglePlayGlyph size={14} />
              <span>Google Play</span>
            </a>
            <a
              href={SKINS_SUBMIT_ISSUE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="landing-footer-link"
            >
              <span>{hub.gallerySubmitLink}</span>
              <ExternalLink size={13} aria-hidden="true" />
            </a>
            <a
              href={ANDROID_SOURCE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="landing-footer-link"
            >
              <span>{landing.footerOpenSource}</span>
              <ExternalLink size={13} aria-hidden="true" />
            </a>
            <a
              href={WEBSPELL_LEGAL_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="landing-footer-link"
            >
              <span>{landing.footerLegal}</span>
              <ExternalLink size={13} aria-hidden="true" />
            </a>
            <a
              href={WEBSPELL_PRIVACY_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="landing-footer-link"
            >
              <span>{landing.footerPrivacy}</span>
              <ExternalLink size={13} aria-hidden="true" />
            </a>
          </div>
        </div>
        <p className="landing-footer-disclaimer">{landing.footerDisclaimer}</p>
      </footer>
    </div>
  );
}
