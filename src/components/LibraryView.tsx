/**
 * @author Thomas Perrot <thomas.perrot35@gmail.com>
 * @copyright Copyright (c) 2026 Thomas Perrot.
 * @license GPL-3.0-or-later
 */

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import {
  ArrowUpDown,
  ChevronDown,
  FolderOpen,
  Gamepad2,
  Grid3x3,
  HelpCircle,
  LayoutGrid,
  List,
  MoreHorizontal,
  Play,
  Plus,
  RefreshCw,
  Save,
  Search,
  Settings,
  Star,
  Upload,
  X,
} from 'lucide-react';
import { GOOGLE_PLAY_URL } from '../data/links';
import { CONSOLES, CONSOLE_LIST } from '../data/shells';
import { WEB_DEMO_GAMES, type WebDemoGame } from '../data/webDemos';
import { useConnectedGamepads } from '../hooks/useConnectedGamepads';
import { useI18n } from '../i18n';
import {
  isMobileAndroidBrowser,
  isNativeAndroid,
  type LinkedRomFolderInfo,
} from '../platform/nativeBridge';
import type { ConsoleId, RomMetadata } from '../types/serom';
import { triggerHaptic } from '../utils/haptics';
import { BrandLogo } from './BrandLogo';
import { CartridgeArt } from './CartridgeArt';
import { GooglePlayGlyph } from './GooglePlayGlyph';
import { SeromFlaskLoader } from './SeromFlaskLoader';

interface LibraryViewProps {
  roms: RomMetadata[];
  isReady: boolean;
  saveStateCounts: Record<string, number>;
  hapticsEnabled: boolean;
  importingLabel: string | null;
  onImportFiles: (files: FileList | File[]) => Promise<void>;
  onPickNativeRoms?: () => Promise<void>;
  linkedFolder?: LinkedRomFolderInfo;
  scanningFolder?: boolean;
  onPickLinkedRomFolder?: () => Promise<void>;
  onRefreshLinkedFolder?: () => Promise<void>;
  onLaunchRom: (rom: RomMetadata) => void;
  onOpenOptions: (rom: RomMetadata) => void;
  onOpenSettings: () => void;
  onOpenConsolesInfo: () => void;
  onOpenFaq?: () => void;
  onOpenGamepad?: () => void;
  onBackToOverview?: () => void;
  onLaunchWebDemo?: (demo: WebDemoGame) => Promise<void>;
}

type ConsoleFilter = 'all' | ConsoleId;
type LibraryViewMode = 'grid' | 'compact' | 'list';
type LibrarySortMode = 'recent' | 'alpha' | 'mostPlayed';

const VIEW_MODE_ORDER: readonly LibraryViewMode[] = ['grid', 'compact', 'list'];
const SORT_MODE_ORDER: readonly LibrarySortMode[] = [
  'recent',
  'alpha',
  'mostPlayed',
];

function readInitialViewMode(): LibraryViewMode {
  try {
    const saved = localStorage.getItem('serom-library-view');
    if (saved === 'grid' || saved === 'compact' || saved === 'list') {
      return saved;
    }
  } catch {
    // Ignorer si localStorage est indisponible
  }
  return 'grid';
}

function readInitialSortMode(): LibrarySortMode {
  try {
    const saved = localStorage.getItem('serom-library-sort');
    if (saved === 'recent' || saved === 'alpha' || saved === 'mostPlayed') {
      return saved;
    }
  } catch {
    // Ignorer si localStorage est indisponible
  }
  return 'recent';
}

export function LibraryView({
  roms,
  isReady,
  saveStateCounts,
  hapticsEnabled,
  importingLabel,
  onImportFiles,
  onPickNativeRoms,
  linkedFolder,
  scanningFolder = false,
  onPickLinkedRomFolder,
  onRefreshLinkedFolder,
  onLaunchRom,
  onOpenOptions,
  onOpenSettings,
  onOpenConsolesInfo,
  onOpenFaq,
  onOpenGamepad,
  onBackToOverview,
  onLaunchWebDemo,
}: LibraryViewProps) {
  const { t, formatDuration } = useI18n();
  const isAndroid = isNativeAndroid();
  const { count: connectedGamepadsCount } = useConnectedGamepads();
  const platformConsoles = useMemo(
    () => (isAndroid ? CONSOLE_LIST : CONSOLE_LIST.filter((c) => !c.androidOnly)),
    [isAndroid]
  );

  const [filter, setFilter] = useState<ConsoleFilter>('all');
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [viewMode, setViewMode] = useState<LibraryViewMode>(readInitialViewMode);
  const [sortMode, setSortMode] = useState<LibrarySortMode>(readInitialSortMode);
  const [query, setQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [consolePickerOpen, setConsolePickerOpen] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const consolePickerRef = useRef<HTMLDivElement>(null);
  const dragDepthRef = useRef(0);
  const longPressTimerRef = useRef<number | null>(null);
  const longPressOriginRef = useRef<{ x: number; y: number } | null>(null);
  const longPressTriggeredRef = useRef(false);

  const viewModeMeta: Record<
    LibraryViewMode,
    { label: string; nextTitle: string }
  > = {
    grid: { label: t.library.viewGrid, nextTitle: t.library.viewNextCompact },
    compact: { label: t.library.viewCompact, nextTitle: t.library.viewNextList },
    list: { label: t.library.viewList, nextTitle: t.library.viewNextGrid },
  };

  const sortModeLabel: Record<LibrarySortMode, string> = {
    recent: t.v110.sortRecent,
    alpha: t.v110.sortAlpha,
    mostPlayed: t.v110.sortMostPlayed,
  };

  const handleCycleViewMode = () => {
    setViewMode((prev) => {
      const next =
        VIEW_MODE_ORDER[
          (VIEW_MODE_ORDER.indexOf(prev) + 1) % VIEW_MODE_ORDER.length
        ];
      try {
        localStorage.setItem('serom-library-view', next);
      } catch {
        // Ignorer
      }
      return next;
    });
    triggerHaptic(hapticsEnabled, 8);
  };

  const handleCycleSortMode = () => {
    setSortMode((prev) => {
      const next =
        SORT_MODE_ORDER[
          (SORT_MODE_ORDER.indexOf(prev) + 1) % SORT_MODE_ORDER.length
        ];
      try {
        localStorage.setItem('serom-library-sort', next);
      } catch {
        // Ignorer
      }
      return next;
    });
    triggerHaptic(hapticsEnabled, 8);
  };

  const handleToggleSearch = () => {
    if (searchOpen) {
      setQuery('');
      setSearchOpen(false);
    } else {
      setSearchOpen(true);
      window.requestAnimationFrame(() => {
        searchInputRef.current?.focus();
      });
    }
    triggerHaptic(hapticsEnabled, 6);
  };

  // Ferme le sélecteur de consoles étendu au clic extérieur ou Échap
  useEffect(() => {
    if (!consolePickerOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (
        consolePickerRef.current &&
        !consolePickerRef.current.contains(e.target as Node)
      ) {
        setConsolePickerOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setConsolePickerOpen(false);
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [consolePickerOpen]);

  const cancelLongPress = () => {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    longPressOriginRef.current = null;
  };

  const armGhostClickShield = () => {
    const swallow = (ev: Event) => {
      ev.preventDefault();
      ev.stopPropagation();
      ev.stopImmediatePropagation();
    };

    const cleanup = () => {
      window.removeEventListener('click', swallow, true);
      window.removeEventListener('pointerup', onRelease, true);
      window.removeEventListener('touchend', onRelease, true);
      window.removeEventListener('touchcancel', onRelease, true);
    };

    let releaseTimer: number | null = null;
    const onRelease = (ev: Event) => {
      swallow(ev);
      if (releaseTimer === null) {
        releaseTimer = window.setTimeout(cleanup, 360);
      }
    };

    window.addEventListener('click', swallow, true);
    window.addEventListener('pointerup', onRelease, true);
    window.addEventListener('touchend', onRelease, true);
    window.addEventListener('touchcancel', onRelease, true);
    window.setTimeout(() => {
      if (releaseTimer === null) cleanup();
    }, 1500);
  };

  const handleCardPointerDown = (
    rom: RomMetadata,
    e: ReactPointerEvent<HTMLButtonElement>
  ) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    cancelLongPress();
    longPressTriggeredRef.current = false;
    longPressOriginRef.current = { x: e.clientX, y: e.clientY };
    longPressTimerRef.current = window.setTimeout(() => {
      longPressTriggeredRef.current = true;
      longPressTimerRef.current = null;
      try {
        window.getSelection()?.removeAllRanges();
      } catch {
        // Ignorer
      }
      armGhostClickShield();
      triggerHaptic(hapticsEnabled, 14);
      onOpenOptions(rom);
    }, 460);
  };

  const handleCardPointerMove = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const origin = longPressOriginRef.current;
    if (!origin) return;
    if (Math.hypot(e.clientX - origin.x, e.clientY - origin.y) > 10) {
      cancelLongPress();
    }
  };

  const availableConsoles = useMemo(() => {
    const present = new Set(roms.map((r) => r.consoleId));
    return CONSOLE_LIST.filter((spec) => present.has(spec.id));
  }, [roms]);

  useEffect(() => {
    if (filter !== 'all' && !availableConsoles.some((c) => c.id === filter)) {
      setFilter('all');
    }
  }, [filter, availableConsoles]);

  useEffect(() => {
    const onDragEnter = (e: DragEvent) => {
      if (!e.dataTransfer?.types.includes('Files')) return;
      e.preventDefault();
      dragDepthRef.current += 1;
      setIsDragging(true);
    };

    const onDragOver = (e: DragEvent) => {
      if (!e.dataTransfer?.types.includes('Files')) return;
      e.preventDefault();
    };

    const onDragLeave = (e: DragEvent) => {
      e.preventDefault();
      dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
      if (dragDepthRef.current === 0) {
        setIsDragging(false);
      }
    };

    const onDrop = (e: DragEvent) => {
      e.preventDefault();
      dragDepthRef.current = 0;
      setIsDragging(false);
      if (e.dataTransfer?.files && e.dataTransfer.files.length > 0) {
        void onImportFiles(e.dataTransfer.files);
      }
    };

    window.addEventListener('dragenter', onDragEnter);
    window.addEventListener('dragover', onDragOver);
    window.addEventListener('dragleave', onDragLeave);
    window.addEventListener('drop', onDrop);
    return () => {
      window.removeEventListener('dragenter', onDragEnter);
      window.removeEventListener('dragover', onDragOver);
      window.removeEventListener('dragleave', onDragLeave);
      window.removeEventListener('drop', onDrop);
    };
  }, [onImportFiles]);

  const filteredRoms = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    const list = roms.filter((rom) => {
      if (filter !== 'all' && rom.consoleId !== filter) return false;
      if (favoritesOnly && !rom.isFavorite) return false;
      if (normalized && !rom.title.toLowerCase().includes(normalized)) {
        return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortMode === 'alpha') {
        return a.title.localeCompare(b.title, undefined, {
          sensitivity: 'base',
        });
      }
      if (sortMode === 'mostPlayed') {
        if (b.playTimeSeconds !== a.playTimeSeconds) {
          return b.playTimeSeconds - a.playTimeSeconds;
        }
        return (b.lastPlayedAt ?? b.addedAt) - (a.lastPlayedAt ?? a.addedAt);
      }
      // Par défaut : Récents (dernière partie ou ajout récent)
      const timeA = a.lastPlayedAt ?? a.addedAt;
      const timeB = b.lastPlayedAt ?? b.addedAt;
      return timeB - timeA;
    });
  }, [roms, filter, favoritesOnly, query, sortMode]);

  const triggerFilePicker = () => {
    if (onPickNativeRoms) {
      void onPickNativeRoms();
      return;
    }
    fileInputRef.current?.click();
  };

  const hasMultipleConsoles = availableConsoles.length >= 2;
  const useCompactConsolePicker = availableConsoles.length >= 6;

  const favoritesButton = (
    <button
      type="button"
      className={`favorites-filter-btn ${favoritesOnly ? 'is-active' : ''}`}
      aria-pressed={favoritesOnly}
      aria-label={t.v110.favoritesFilterAria}
      title={t.v110.favoritesFilterAria}
      onClick={() => {
        setFavoritesOnly((prev) => !prev);
        triggerHaptic(hapticsEnabled, 8);
      }}
    >
      <Star
        size={16}
        fill={favoritesOnly ? 'currentColor' : 'none'}
        strokeWidth={2.1}
      />
    </button>
  );

  return (
    <div className="library-shell">
      {/* Pas de filtre accept restrictif pour éviter qu'Android ne grise les ROMs ou archives */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        data-rom-input="true"
        className="sr-only"
        onChange={(e) => {
          const picked = e.target.files ? Array.from(e.target.files) : [];
          e.target.value = '';
          if (picked.length > 0) {
            void onImportFiles(picked);
          }
        }}
      />

      <header className="library-header">
        <div className="library-header-inner">
          {onBackToOverview ? (
            <button
              type="button"
              className="brand-home-btn"
              onClick={onBackToOverview}
              aria-label={t.webCompanion.backToOverview}
              title={t.webCompanion.backToOverview}
            >
              <BrandLogo />
            </button>
          ) : (
            <BrandLogo />
          )}

          <div className="header-actions">
            {connectedGamepadsCount > 0 && (
              <button
                type="button"
                className="header-gamepad-pill"
                onClick={onOpenGamepad ?? onOpenSettings}
                aria-label={t.v110.gamepadScreen.connectedTitle(
                  connectedGamepadsCount
                )}
                title={t.v110.gamepadScreen.connectedTitle(
                  connectedGamepadsCount
                )}
              >
                <Gamepad2 size={15} />
                <span className="header-gamepad-label">
                  {t.v110.gamepadConnectedBadge}
                </span>
              </button>
            )}

            {isAndroid && linkedFolder?.linked && onRefreshLinkedFolder && (
              <button
                type="button"
                className="btn-icon"
                disabled={scanningFolder || Boolean(importingLabel)}
                onClick={() => {
                  triggerHaptic(hapticsEnabled, 6);
                  void onRefreshLinkedFolder();
                }}
                aria-label={t.romFolder.refreshAria}
                title={t.romFolder.refreshAria}
              >
                <RefreshCw
                  size={17}
                  className={scanningFolder ? 'is-spinning' : ''}
                />
              </button>
            )}

            {roms.length >= 2 && (
              <button
                type="button"
                className={`btn-icon header-search-btn ${
                  searchOpen || query ? 'is-active' : ''
                }`}
                onClick={handleToggleSearch}
                aria-expanded={searchOpen}
                aria-label={t.v110.searchToggleAria}
                title={t.v110.searchToggleAria}
              >
                <Search size={18} />
              </button>
            )}

            <button
              type="button"
              className="btn-primary header-add-btn"
              aria-label={t.library.addRom}
              disabled={Boolean(importingLabel)}
              onClick={triggerFilePicker}
            >
              {importingLabel ? (
                <SeromFlaskLoader size={22} compact />
              ) : (
                <Plus size={18} strokeWidth={2.5} />
              )}
              <span className="header-add-label">
                {importingLabel ? t.library.importingShort : t.library.addRom}
              </span>
            </button>

            <button
              type="button"
              className="btn-icon"
              onClick={onOpenSettings}
              aria-label={t.library.openSettings}
            >
              <Settings size={19} />
            </button>
          </div>
        </div>
      </header>

      <main className="library-main">
        {onBackToOverview && (() => {
          const isAndroidWeb = isMobileAndroidBrowser();
          return (
            <aside
              className={`web-companion-bar ${isAndroidWeb ? 'is-android-browser' : ''}`}
              aria-label={
                isAndroidWeb
                  ? t.webCompanion.androidNoticeTitle
                  : t.webCompanion.noticeTitle
              }
            >
              <div className="web-companion-copy">
                <strong>
                  {isAndroidWeb
                    ? t.webCompanion.androidNoticeTitle
                    : t.webCompanion.noticeTitle}
                </strong>
                <span>
                  {isAndroidWeb
                    ? t.webCompanion.androidNoticeBody
                    : t.webCompanion.noticeBody}
                </span>
              </div>
              <a
                href={GOOGLE_PLAY_URL}
                target="_blank"
                rel="noopener noreferrer"
                className={`web-companion-cta ${isAndroidWeb ? 'is-primary' : ''}`}
              >
                <GooglePlayGlyph size={15} />
                <span>
                  {isAndroidWeb
                    ? t.webCompanion.getAndroidApp
                    : t.webCompanion.getOnPlayStore}
                </span>
              </a>
            </aside>
          );
        })()}

        {!isReady ? (
          <div className="library-loading-placeholder" aria-busy="true">
            <SeromFlaskLoader size={64} />
            <span className="library-loading-label">
              {t.library.loadingCollection}
            </span>
          </div>
        ) : roms.length === 0 ? (
          <section
            className={`injection-station ${isDragging ? 'is-drag-over' : ''}`}
            aria-labelledby="station-heading"
          >
            <div className="injection-icon-showcase">
              <img
                src="/icons/serom-icon-512.png"
                alt={t.library.emptyIconAlt}
                width={68}
                height={68}
              />
            </div>

            <div className="injection-head-copy">
              <h1 id="station-heading" className="injection-title">
                {t.library.emptyTitle}
              </h1>

              <p className="injection-copy">
                {t.library.emptyCopyBefore}
                <strong>.zip</strong> / <strong>.7z</strong>
                {t.library.emptyCopyAfter}
              </p>
            </div>

            <div className="injection-actions-row">
              <button
                type="button"
                className="btn-primary"
                disabled={Boolean(importingLabel)}
                onClick={triggerFilePicker}
              >
                {importingLabel ? (
                  <>
                    <SeromFlaskLoader size={22} compact />
                    {importingLabel}
                  </>
                ) : (
                  <>
                    <Upload size={18} />
                    {t.library.chooseFiles}
                  </>
                )}
              </button>

              {isAndroid && onPickLinkedRomFolder && (
                <button
                  type="button"
                  className="btn-secondary"
                  disabled={scanningFolder || Boolean(importingLabel)}
                  onClick={() => {
                    triggerHaptic(hapticsEnabled, 8);
                    void onPickLinkedRomFolder();
                  }}
                >
                  <FolderOpen size={17} />
                  <span>{t.romFolder.linkBtn}</span>
                </button>
              )}

              {onOpenFaq && (
                <button
                  type="button"
                  className="btn-secondary injection-faq-btn"
                  onClick={onOpenFaq}
                >
                  <HelpCircle size={16} />
                  <span>{t.v110.openFaqBtn}</span>
                </button>
              )}
            </div>

            {!__SEROM_ANDROID__ &&
              !isAndroid &&
              onLaunchWebDemo &&
              WEB_DEMO_GAMES.length > 0 && (
                <div className="web-demos-block">
                  <div className="web-demos-head">
                    <strong>{t.webDemos.title}</strong>
                    <span>{t.webDemos.subtitle}</span>
                  </div>
                  <div className="web-demos-grid">
                    {WEB_DEMO_GAMES.map((demo) => {
                      const spec = CONSOLES[demo.consoleId];
                      const tag =
                        demo.id === 'tobu-tobu-girl-dx'
                          ? t.webDemos.tobuTag
                          : t.webDemos.glaciaTag;
                      return (
                        <button
                          key={demo.id}
                          type="button"
                          className="web-demo-card"
                          disabled={Boolean(importingLabel)}
                          onClick={() => {
                            triggerHaptic(hapticsEnabled, 8);
                            void onLaunchWebDemo(demo);
                          }}
                        >
                          <div className="web-demo-card-top">
                            <span className="web-demo-console-pill">
                              <span
                                className="game-console-dot"
                                style={{ background: spec.accentColor }}
                                aria-hidden="true"
                              />
                              {spec.shortName}
                            </span>
                            <span className="web-demo-license">
                              {demo.licenseLabel}
                            </span>
                          </div>
                          <div className="web-demo-title">{demo.title}</div>
                          <div className="web-demo-tag">{tag}</div>
                          <span className="web-demo-cta">
                            <Play size={13} fill="currentColor" />
                            <span>{t.webDemos.playBtn}</span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

            <ol className="empty-onboarding-strip" aria-label={t.v110.emptyStepsTitle}>
              <li>
                <span className="empty-step-num" aria-hidden="true">1</span>
                <strong>{t.v110.emptyStep1Title}</strong>
                <span>
                  {isAndroid ? t.v110.emptyStep1Desc : t.v110.emptyStep1DescWeb}
                </span>
              </li>
              <li>
                <span className="empty-step-num" aria-hidden="true">2</span>
                <strong>{t.v110.emptyStep2Title}</strong>
                <span>{t.v110.emptyStep2Desc}</span>
              </li>
              <li>
                <span className="empty-step-num" aria-hidden="true">3</span>
                <strong>{t.v110.emptyStep3Title}</strong>
                <span>{t.v110.emptyStep3Desc}</span>
              </li>
            </ol>

            <div className="injection-consoles-row">
              {platformConsoles.map((spec) => (
                <span key={spec.id} className="injection-console-label">
                  <span
                    className="game-console-dot"
                    style={{ background: spec.accentColor }}
                    aria-hidden="true"
                  />
                  {spec.shortName}
                </span>
              ))}
            </div>

            <p className="injection-footnote">
              {isAndroid ? t.library.footnoteAndroid : t.library.footnoteWeb}
            </p>
          </section>
        ) : (
          <>
            {searchOpen && (
              <div className="library-search-bar">
                <Search size={16} className="library-search-icon" />
                <input
                  ref={searchInputRef}
                  type="search"
                  className="library-search-input"
                  placeholder={t.library.searchPlaceholder}
                  aria-label={t.library.searchAria}
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
                <button
                  type="button"
                  className="library-search-close"
                  onClick={() => {
                    setQuery('');
                    setSearchOpen(false);
                  }}
                  aria-label={t.common.closeWindow}
                >
                  <X size={16} />
                </button>
              </div>
            )}

            <div className="library-toolbar-v2">
              {/* Ligne 1 : Titre + Compteur | Tri + Vue (et Favoris si 1 seule console) */}
              <div className="library-heading-row">
                <div className="library-title-cluster">
                  <h1 className="library-title">{t.library.collectionTitle}</h1>
                  <span
                    className="library-count-pill tabular-nums"
                    title={t.library.cartridgeCount(filteredRoms.length)}
                  >
                    {filteredRoms.length}
                  </span>
                </div>

                <div className="library-row1-actions">
                  <button
                    type="button"
                    className="library-sort-btn"
                    onClick={handleCycleSortMode}
                    aria-label={t.v110.sortAria}
                    title={t.v110.sortAria}
                  >
                    <ArrowUpDown size={13} />
                    <span>{sortModeLabel[sortMode]}</span>
                  </button>

                  <button
                    type="button"
                    className="view-mode-btn is-icon-only"
                    onClick={handleCycleViewMode}
                    aria-label={t.library.viewAria(
                      viewModeMeta[viewMode].label,
                      viewModeMeta[viewMode].nextTitle
                    )}
                    title={viewModeMeta[viewMode].nextTitle}
                  >
                    {viewMode === 'grid' ? (
                      <LayoutGrid size={16} />
                    ) : viewMode === 'compact' ? (
                      <Grid3x3 size={16} />
                    ) : (
                      <List size={16} />
                    )}
                  </button>

                  {!hasMultipleConsoles && favoritesButton}
                </div>
              </div>

              {/* Ligne 2 : Pilule consoles actives (sans scroll disgracieux) + bouton Favoris indépendant */}
              {hasMultipleConsoles && (
                <div className="library-filter-row">
                  {useCompactConsolePicker ? (
                    <div
                      className="console-picker-wrap"
                      ref={consolePickerRef}
                    >
                      <div
                        className="segmented-control"
                        role="tablist"
                        aria-label={t.library.filterByConsole}
                      >
                        <button
                          type="button"
                          role="tab"
                          className="segmented-option"
                          aria-selected={filter === 'all'}
                          onClick={() => {
                            setFilter('all');
                            setConsolePickerOpen(false);
                          }}
                        >
                          {t.library.allConsoles}
                        </button>
                        <button
                          type="button"
                          className="segmented-option console-picker-trigger"
                          aria-expanded={consolePickerOpen}
                          aria-selected={filter !== 'all'}
                          onClick={() =>
                            setConsolePickerOpen((prev) => !prev)
                          }
                        >
                          {filter !== 'all' && (
                            <span
                              className="game-console-dot"
                              style={{
                                background: CONSOLES[filter].accentColor,
                              }}
                              aria-hidden="true"
                            />
                          )}
                          <span>
                            {filter === 'all'
                              ? t.v110.allConsolesSelect(
                                  availableConsoles.length
                                )
                              : CONSOLES[filter].shortName}
                          </span>
                          <ChevronDown size={14} />
                        </button>
                      </div>

                      {consolePickerOpen && (
                        <div
                          className="console-picker-popover"
                          role="listbox"
                          aria-label={t.library.filterByConsole}
                        >
                          {availableConsoles.map((spec) => (
                            <button
                              key={spec.id}
                              type="button"
                              role="option"
                              aria-selected={filter === spec.id}
                              className={`console-picker-item ${
                                filter === spec.id ? 'is-selected' : ''
                              }`}
                              onClick={() => {
                                setFilter(spec.id);
                                setConsolePickerOpen(false);
                              }}
                            >
                              <span
                                className="game-console-dot"
                                style={{ background: spec.accentColor }}
                                aria-hidden="true"
                              />
                              <span>{spec.shortName}</span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div
                      className="segmented-control library-consoles-pill"
                      role="tablist"
                      aria-label={t.library.filterByConsole}
                    >
                      <button
                        type="button"
                        role="tab"
                        className="segmented-option"
                        aria-selected={filter === 'all'}
                        onClick={() => setFilter('all')}
                      >
                        {t.library.allConsoles}
                      </button>
                      {availableConsoles.map((spec) => (
                        <button
                          key={spec.id}
                          type="button"
                          role="tab"
                          className="segmented-option"
                          aria-selected={filter === spec.id}
                          onClick={() => setFilter(spec.id)}
                        >
                          {spec.shortName}
                        </button>
                      ))}
                    </div>
                  )}

                  {favoritesButton}
                </div>
              )}
            </div>

            {filteredRoms.length === 0 ? (
              <div className="injection-station">
                <h2 className="injection-title">{t.library.noResultsTitle}</h2>
                <p className="injection-copy">{t.library.noResultsCopy}</p>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => {
                    setFilter('all');
                    setFavoritesOnly(false);
                    setQuery('');
                    setSearchOpen(false);
                  }}
                >
                  {t.library.showAllCollection}
                </button>
              </div>
            ) : (
              <div
                className={`games-grid ${
                  viewMode === 'compact'
                    ? 'is-compact'
                    : viewMode === 'list'
                      ? 'is-list'
                      : ''
                }`}
              >
                {filteredRoms.map((rom) => {
                  const spec = CONSOLES[rom.consoleId];
                  const hasAnySave =
                    rom.hasSram || (saveStateCounts[rom.id] ?? 0) > 0;
                  const artwork = (
                    <div className="game-artwork-frame">
                      {rom.coverDataUrl ? (
                        <>
                          <img
                            src={rom.coverDataUrl}
                            alt=""
                            aria-hidden="true"
                            className="game-cover-backdrop"
                            loading="lazy"
                          />
                          <img
                            src={rom.coverDataUrl}
                            alt={rom.title}
                            className="game-cover-img"
                            loading="lazy"
                          />
                        </>
                      ) : (
                        <CartridgeArt
                          title={rom.title}
                          consoleId={rom.consoleId}
                          accentHue={rom.accentHue}
                        />
                      )}
                      <span className="game-play-hover" aria-hidden="true">
                        <Play size={18} fill="currentColor" />
                      </span>
                    </div>
                  );

                  const metaRow = (
                    <div className="game-card-meta tabular-nums">
                      <span
                        className="game-console-dot"
                        style={{ background: spec.accentColor }}
                        aria-hidden="true"
                      />
                      <span>{spec.shortName}</span>
                      <span>·</span>
                      <span>{formatDuration(rom.playTimeSeconds)}</span>
                      {hasAnySave && (
                        <span
                          className="game-save-indicator"
                          title={t.library.savedIndicator}
                          aria-label={t.library.savedIndicator}
                        >
                          <Save size={13} />
                        </span>
                      )}
                      {rom.isFavorite && (
                        <span
                          className="game-favorite-indicator"
                          title={t.v110.favoritesFilterAria}
                          aria-label={t.v110.favoritesFilterAria}
                        >
                          <Star size={12} fill="currentColor" />
                        </span>
                      )}
                    </div>
                  );

                  return (
                    <article
                      key={rom.id}
                      className={`game-card ${
                        viewMode === 'list' ? 'is-list-row' : ''
                      }`}
                    >
                      <button
                        type="button"
                        className="game-card-launch"
                        onPointerDown={(e) => handleCardPointerDown(rom, e)}
                        onPointerMove={handleCardPointerMove}
                        onPointerUp={cancelLongPress}
                        onPointerCancel={cancelLongPress}
                        onPointerLeave={cancelLongPress}
                        onContextMenu={(e) => {
                          e.preventDefault();
                          cancelLongPress();
                          onOpenOptions(rom);
                        }}
                        onClick={() => {
                          if (longPressTriggeredRef.current) {
                            longPressTriggeredRef.current = false;
                            return;
                          }
                          onLaunchRom(rom);
                        }}
                        aria-label={t.library.launchGame(rom.title)}
                      >
                        {artwork}
                        {viewMode === 'list' && (
                          <div className="game-card-text">
                            <div className="game-card-title" title={rom.title}>
                              {rom.title}
                            </div>
                            {metaRow}
                          </div>
                        )}
                      </button>

                      {viewMode === 'list' ? (
                        <button
                          type="button"
                          className="game-card-more"
                          aria-label={t.library.optionsForGame(rom.title)}
                          onClick={() => onOpenOptions(rom)}
                        >
                          <MoreHorizontal size={18} />
                        </button>
                      ) : (
                        <div className="game-card-info">
                          <div className="game-card-text">
                            <div className="game-card-title" title={rom.title}>
                              {rom.title}
                            </div>
                            {metaRow}
                          </div>
                          <button
                            type="button"
                            className="game-card-more"
                            aria-label={t.library.optionsForGame(rom.title)}
                            onClick={() => onOpenOptions(rom)}
                          >
                            <MoreHorizontal size={18} />
                          </button>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </>
        )}
      </main>

      <footer className="library-footer">
        <button
          type="button"
          className="footer-consoles-btn"
          onClick={onOpenConsolesInfo}
        >
          {t.library.footerLocal(
            platformConsoles.map((c) => c.shortName).join(', ')
          )}
        </button>
        <span className="library-footer-drag-hint">
          {t.library.footerDragHint}
        </span>
      </footer>

      {importingLabel && roms.length > 0 && (
        <div className="importing-banner" role="status" aria-live="polite">
          <SeromFlaskLoader size={28} />
          <span>{importingLabel}</span>
        </div>
      )}

      {isDragging && (
        <div className="drop-overlay" aria-hidden="true">
          <div className="drop-overlay-box">
            <Upload size={38} color="var(--accent-serum)" />
            <h2 style={{ color: '#f4f7fb', fontSize: '1.35rem' }}>
              {t.library.dropTitle}
            </h2>
            <p style={{ color: '#9eb0c4', fontSize: '0.9375rem' }}>
              {t.library.dropSubtitle(platformConsoles.length)}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
