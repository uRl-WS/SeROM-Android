/**
 * @author Thomas Perrot <thomas.perrot35@gmail.com>
 * @copyright Copyright (c) 2026 Thomas Perrot. All rights reserved.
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
  Grid3x3,
  Info,
  LayoutGrid,
  List,
  MoreHorizontal,
  Play,
  Plus,
  Save,
  Search,
  Settings,
  Smartphone,
  Upload,
} from 'lucide-react';
import { CONSOLES, CONSOLE_LIST } from '../data/shells';
import { useI18n } from '../i18n';
import { isNativeAndroid } from '../platform/nativeBridge';
import type { ConsoleId, RomMetadata } from '../types/serom';
import { triggerHaptic } from '../utils/haptics';
import { BrandLogo } from './BrandLogo';
import { CartridgeArt } from './CartridgeArt';
import { SeromFlaskLoader } from './SeromFlaskLoader';

interface LibraryViewProps {
  roms: RomMetadata[];
  isReady: boolean;
  saveStateCounts: Record<string, number>;
  hapticsEnabled: boolean;
  importingLabel: string | null;
  onImportFiles: (files: FileList | File[]) => Promise<void>;
  onPickNativeRoms?: () => Promise<void>;
  onLaunchRom: (rom: RomMetadata) => void;
  onOpenOptions: (rom: RomMetadata) => void;
  onOpenSettings: () => void;
  onOpenConsolesInfo: () => void;
  onBackToOverview?: () => void;
}

type ConsoleFilter = 'all' | ConsoleId;
type LibraryViewMode = 'grid' | 'compact' | 'list';

const VIEW_MODE_ORDER: readonly LibraryViewMode[] = ['grid', 'compact', 'list'];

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

export function LibraryView({
  roms,
  isReady,
  saveStateCounts,
  hapticsEnabled,
  importingLabel,
  onImportFiles,
  onPickNativeRoms,
  onLaunchRom,
  onOpenOptions,
  onOpenSettings,
  onOpenConsolesInfo,
  onBackToOverview,
}: LibraryViewProps) {
  const { t, formatDuration } = useI18n();
  const isAndroid = isNativeAndroid();
  const platformConsoles = useMemo(
    () => (isAndroid ? CONSOLE_LIST : CONSOLE_LIST.filter((c) => !c.androidOnly)),
    [isAndroid]
  );
  const [filter, setFilter] = useState<ConsoleFilter>('all');
  const [viewMode, setViewMode] = useState<LibraryViewMode>(readInitialViewMode);
  const [query, setQuery] = useState('');

  const viewModeMeta: Record<
    LibraryViewMode,
    { label: string; nextTitle: string }
  > = {
    grid: { label: t.library.viewGrid, nextTitle: t.library.viewNextCompact },
    compact: { label: t.library.viewCompact, nextTitle: t.library.viewNextList },
    list: { label: t.library.viewList, nextTitle: t.library.viewNextGrid },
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
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dragDepthRef = useRef(0);
  const longPressTimerRef = useRef<number | null>(null);
  const longPressOriginRef = useRef<{ x: number; y: number } | null>(null);
  const longPressTriggeredRef = useRef(false);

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
    return roms.filter((rom) => {
      if (filter !== 'all' && rom.consoleId !== filter) return false;
      if (normalized && !rom.title.toLowerCase().includes(normalized)) return false;
      return true;
    });
  }, [roms, filter, query]);

  const triggerFilePicker = () => {
    if (onPickNativeRoms) {
      void onPickNativeRoms();
      return;
    }
    fileInputRef.current?.click();
  };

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
            <button
              type="button"
              className="btn-primary"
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
        {onBackToOverview && (
          <aside className="web-companion-bar" aria-label={t.webCompanion.noticeTitle}>
            <div className="web-companion-copy">
              <strong>{t.webCompanion.noticeTitle}</strong>
              <span>{t.webCompanion.noticeBody}</span>
            </div>
            <button
              type="button"
              className="web-companion-cta"
              onClick={onBackToOverview}
            >
              <Smartphone size={15} />
              <span>{t.webCompanion.discoverAndroid}</span>
            </button>
          </aside>
        )}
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
                width={112}
                height={112}
              />
            </div>

            <h1 id="station-heading" className="injection-title">
              {t.library.emptyTitle}
            </h1>

            <p className="injection-copy">
              {t.library.emptyCopyBefore}
              <strong>.zip</strong> / <strong>.7z</strong>
              {t.library.emptyCopyAfter}
            </p>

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
              {isNativeAndroid()
                ? t.library.footnoteAndroid
                : t.library.footnoteWeb}
            </p>
          </section>
        ) : (
          <>
            <div className="library-toolbar">
              <div className="library-heading-group">
                <h1 className="library-title">{t.library.collectionTitle}</h1>
                <span className="library-count tabular-nums">
                  {t.library.cartridgeCount(filteredRoms.length)}
                </span>
                <button
                  type="button"
                  className="consoles-info-link"
                  onClick={onOpenConsolesInfo}
                  title={t.library.consolesInfoTitle(platformConsoles.length)}
                >
                  <Info size={14} />
                  <span>{t.library.consolesCount(platformConsoles.length)}</span>
                </button>
                <button
                  type="button"
                  className="view-mode-btn"
                  onClick={handleCycleViewMode}
                  aria-label={t.library.viewAria(
                    viewModeMeta[viewMode].label,
                    viewModeMeta[viewMode].nextTitle
                  )}
                  title={viewModeMeta[viewMode].nextTitle}
                >
                  {viewMode === 'grid' ? (
                    <LayoutGrid size={15} />
                  ) : viewMode === 'compact' ? (
                    <Grid3x3 size={15} />
                  ) : (
                    <List size={15} />
                  )}
                  <span>{viewModeMeta[viewMode].label}</span>
                </button>
              </div>

              <div className="library-controls-row">
                {availableConsoles.length >= 2 && (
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

                {roms.length >= 4 && (
                  <div className="library-search-wrap">
                    <Search size={15} className="library-search-icon" />
                    <input
                      type="search"
                      className="library-search"
                      placeholder={t.library.searchPlaceholder}
                      aria-label={t.library.searchAria}
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                    />
                  </div>
                )}
              </div>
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
                    setQuery('');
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
                    </div>
                  );

                  return (
                    <article
                      key={rom.id}
                      className={`game-card ${viewMode === 'list' ? 'is-list-row' : ''}`}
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
