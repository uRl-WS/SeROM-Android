/**
 * @author Thomas Perrot <thomas.perrot35@gmail.com>
 * @copyright Copyright (c) 2026 Thomas Perrot. All rights reserved.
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
  Pause,
  Play,
  RectangleHorizontal,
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
  X,
} from 'lucide-react';
import { CONSOLES, SHELL_THEMES } from '../data/shells';
import { useI18n } from '../i18n';
import type {
  ConsoleId,
  DsScreenMode,
  MegaDrivePadMode,
  N64RenderMode,
  OrientationMode,
  SaveStateEntry,
  ScreenFilter,
  ShellThemeId,
} from '../types/serom';

interface InGameMenuDialogProps {
  open: boolean;
  gameTitle: string;
  consoleId: ConsoleId;
  shellTheme: ShellThemeId;
  screenFilter: ScreenFilter;
  hapticsEnabled: boolean;
  soundEffectsEnabled: boolean;
  autoSaveEnabled: boolean;
  dsScreenMode: DsScreenMode;
  megaDrivePadMode: MegaDrivePadMode;
  n64RenderMode: N64RenderMode;
  orientation: OrientationMode;
  canFullscreen: boolean;
  isFullscreen: boolean;
  fastForward: boolean;
  fastForwardSpeed: 2 | 4;
  muted: boolean;
  paused: boolean;
  saveStates: SaveStateEntry[];
  onClose: () => void;
  onTogglePause: () => void;
  onCreateSaveState: () => Promise<void>;
  onLoadSaveState: (entry: SaveStateEntry) => Promise<void>;
  onDeleteSaveState: (id: string) => Promise<void>;
  onChangeShell: (theme: ShellThemeId) => void;
  onChangeFilter: (filter: ScreenFilter) => void;
  onToggleHaptics: () => void;
  onToggleSoundEffects: () => void;
  onToggleAutoSave: () => void;
  onChangeDsScreenMode: (mode: DsScreenMode) => void;
  onCycleDsScreenMode: () => void;
  onChangeMegaDrivePadMode: (mode: MegaDrivePadMode) => void;
  onChangeN64RenderMode: (mode: N64RenderMode) => void;
  onToggleOrientation: () => void;
  onToggleFullscreen: () => Promise<void>;
  onScreenshot: () => Promise<void>;
  onToggleFastForward: () => void;
  onToggleMute: () => void;
  onApplyIdealFit: () => void;
  onEnterEditMode: () => void;
  onExportSram: () => Promise<void>;
  onImportSram: (file: File) => Promise<void>;
  onRestart: () => void;
  onExitGame: () => Promise<void>;
}

type GlassSubView = 'grid' | 'states' | 'options';

export function InGameMenuDialog({
  open,
  gameTitle,
  consoleId,
  shellTheme,
  screenFilter,
  hapticsEnabled,
  soundEffectsEnabled,
  autoSaveEnabled,
  dsScreenMode,
  megaDrivePadMode,
  n64RenderMode,
  orientation,
  canFullscreen,
  isFullscreen,
  fastForward,
  fastForwardSpeed,
  muted,
  paused,
  saveStates,
  onClose,
  onTogglePause,
  onCreateSaveState,
  onLoadSaveState,
  onDeleteSaveState,
  onChangeShell,
  onChangeFilter,
  onToggleHaptics,
  onToggleSoundEffects,
  onToggleAutoSave,
  onChangeDsScreenMode,
  onCycleDsScreenMode,
  onChangeMegaDrivePadMode,
  onChangeN64RenderMode,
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
}: InGameMenuDialogProps) {
  const { t, formatShortDate, formatShortTime } = useI18n();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const menuBodyRef = useRef<HTMLDivElement>(null);
  const sramInputRef = useRef<HTMLInputElement>(null);
  const [subView, setSubView] = useState<GlassSubView>('grid');
  const [savingQuick, setSavingQuick] = useState(false);
  const [capturing, setCapturing] = useState(false);
  const [pendingAction, setPendingAction] = useState<{
    type: 'load' | 'delete';
    entry: SaveStateEntry;
  } | null>(null);
  const [busyPending, setBusyPending] = useState(false);

  const spec = CONSOLES[consoleId];

  const filters: { value: ScreenFilter; label: string }[] = [
    { value: 'sharp', label: t.settings.filterSharp },
    { value: 'lcd', label: t.settings.filterLcd },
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
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      setPendingAction(null);
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    setPendingAction(null);
    if (menuBodyRef.current) {
      menuBodyRef.current.scrollTop = 0;
    }
  }, [open, subView]);

  const handleDialogClick = (e: ReactMouseEvent<HTMLDialogElement>) => {
    if (e.target === dialogRef.current) {
      onClose();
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
        await onLoadSaveState(pendingAction.entry);
        setPendingAction(null);
        onClose();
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
          onClose();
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
              <ArrowLeft size={18} />
              <span>{t.common.menu}</span>
            </button>
          ) : (
            <span className="glass-console-chip">{spec.shortName}</span>
          )}

          <div className="glass-title-wrap">
            <h1 className="glass-menu-title">
              {subView === 'states'
                ? t.inGameMenu.statesTitle
                : subView === 'options'
                  ? t.inGameMenu.optionsTitle
                  : gameTitle}
            </h1>
          </div>

          <button
            type="button"
            className="glass-close-btn"
            aria-label={t.inGameMenu.closeMenu}
            title={t.inGameMenu.closeMenu}
            onClick={onClose}
          >
            <X size={20} />
          </button>
        </header>

        <div ref={menuBodyRef} className="glass-menu-body">
          {subView === 'grid' && (
            <div className="glass-tiles-grid">
              <button
                type="button"
                className="glass-tile"
                disabled={savingQuick}
                onClick={() => void handleQuickSaveClick()}
              >
                <Save size={28} strokeWidth={1.9} />
                <span className="glass-tile-label">
                  {savingQuick ? t.inGameMenu.savingShort : t.inGameMenu.saveTile}
                </span>
              </button>

              <button
                type="button"
                className="glass-tile"
                onClick={() => setSubView('states')}
              >
                <span className="glass-tile-icon-wrap">
                  <History size={28} strokeWidth={1.9} />
                  {saveStates.length > 0 && (
                    <span className="glass-tile-badge tabular-nums">
                      {saveStates.length}
                    </span>
                  )}
                </span>
                <span className="glass-tile-label">{t.inGameMenu.loadTile}</span>
              </button>

              <button
                type="button"
                className={`glass-tile ${fastForward ? 'is-active' : ''}`}
                aria-pressed={fastForward}
                onClick={onToggleFastForward}
              >
                <FastForward size={28} strokeWidth={1.9} />
                <span className="glass-tile-label">
                  {fastForward
                    ? t.inGameMenu.fastActive(fastForwardSpeed)
                    : t.inGameMenu.fastIdle(fastForwardSpeed)}
                </span>
              </button>

              {consoleId === 'ds' ? (
                <button
                  type="button"
                  className={`glass-tile ${dsScreenMode !== 'both' ? 'is-active' : ''}`}
                  onClick={onCycleDsScreenMode}
                >
                  {dsScreenMode === 'both' ? (
                    <Rows2 size={28} strokeWidth={1.9} />
                  ) : dsScreenMode === 'top' ? (
                    <PanelTop size={28} strokeWidth={1.9} />
                  ) : (
                    <PanelBottom size={28} strokeWidth={1.9} />
                  )}
                  <span className="glass-tile-label">{dsModeLabel}</span>
                </button>
              ) : consoleId === 'md' ? (
                <button
                  type="button"
                  className={`glass-tile ${megaDrivePadMode === '6btn' ? 'is-active' : ''}`}
                  onClick={() => {
                    onChangeMegaDrivePadMode(
                      megaDrivePadMode === '6btn' ? '3btn' : '6btn'
                    );
                    onClose();
                  }}
                >
                  <Gamepad2 size={28} strokeWidth={1.9} />
                  <span className="glass-tile-label">
                    {megaDrivePadMode === '6btn'
                      ? t.inGameMenu.md6Btn
                      : t.inGameMenu.md3Btn}
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  className="glass-tile"
                  onClick={() => {
                    onToggleOrientation();
                    onClose();
                  }}
                >
                  {orientation === 'portrait' ? (
                    <RectangleHorizontal size={28} strokeWidth={1.9} />
                  ) : (
                    <Smartphone size={28} strokeWidth={1.9} />
                  )}
                  <span className="glass-tile-label">
                    {orientation === 'portrait'
                      ? t.inGameMenu.landscape
                      : t.inGameMenu.portrait}
                  </span>
                </button>
              )}

              <button
                type="button"
                className="glass-tile"
                disabled={capturing}
                onClick={() => void handleScreenshotClick()}
              >
                <Camera size={28} strokeWidth={1.9} />
                <span className="glass-tile-label">
                  {capturing
                    ? t.inGameMenu.capturingShort
                    : t.inGameMenu.captureTile}
                </span>
              </button>

              {canFullscreen ? (
                <button
                  type="button"
                  className={`glass-tile ${isFullscreen ? 'is-active' : ''}`}
                  aria-pressed={isFullscreen}
                  onClick={() => {
                    void onToggleFullscreen();
                    onClose();
                  }}
                >
                  {isFullscreen ? (
                    <Minimize2 size={28} strokeWidth={1.9} />
                  ) : (
                    <Maximize2 size={28} strokeWidth={1.9} />
                  )}
                  <span className="glass-tile-label">
                    {isFullscreen
                      ? t.inGameMenu.exitFullscreen
                      : t.inGameMenu.fullscreen}
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  className="glass-tile"
                  onClick={() => {
                    onToggleOrientation();
                    onClose();
                  }}
                >
                  {orientation === 'portrait' ? (
                    <RectangleHorizontal size={28} strokeWidth={1.9} />
                  ) : (
                    <Smartphone size={28} strokeWidth={1.9} />
                  )}
                  <span className="glass-tile-label">
                    {orientation === 'portrait'
                      ? t.inGameMenu.landscape
                      : t.inGameMenu.portrait}
                  </span>
                </button>
              )}

              <button
                type="button"
                className="glass-tile"
                onClick={() => {
                  onClose();
                  onEnterEditMode();
                }}
              >
                <Move size={28} strokeWidth={1.9} />
                <span className="glass-tile-label">
                  {t.inGameMenu.controlsAndScreen}
                </span>
              </button>

              <button
                type="button"
                className="glass-tile"
                onClick={() => setSubView('options')}
              >
                <SlidersHorizontal size={28} strokeWidth={1.9} />
                <span className="glass-tile-label">
                  {t.inGameMenu.shellAndOptions}
                </span>
              </button>
            </div>
          )}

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

          {subView === 'options' && (
            <div className="glass-subpanel">
              <section className="glass-card-section">
                <h2 className="glass-section-title">
                  {t.inGameMenu.liveShellTitle}
                </h2>
                <div className="shell-swatches-grid">
                  {SHELL_THEMES.map((theme) => (
                    <button
                      key={theme.id}
                      type="button"
                      className="shell-swatch-btn glass-swatch-btn"
                      aria-pressed={shellTheme === theme.id}
                      onClick={() => onChangeShell(theme.id)}
                    >
                      <span
                        className="shell-swatch-pill"
                        style={
                          {
                            background: theme.swatchPrimary,
                            '--swatch-accent': theme.swatchAccent,
                          } as CSSProperties
                        }
                      />
                      <span className="shell-swatch-name">
                        {t.shells[theme.id]}
                      </span>
                    </button>
                  ))}
                </div>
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
                          { value: 'compat', label: t.inGameMenu.n64RenderCompat },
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

                <div className="dialog-actions-grid">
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
                    {orientation === 'portrait'
                      ? t.inGameMenu.landscapeShell
                      : t.inGameMenu.portraitShell}
                  </button>
                  <button
                    type="button"
                    className="glass-pill-btn"
                    onClick={() => {
                      onApplyIdealFit();
                      onClose();
                    }}
                  >
                    <Sparkles size={16} />
                    {t.inGameMenu.idealFit}
                  </button>
                </div>
              </section>

              <section className="glass-card-section">
                <h2 className="glass-section-title">
                  {t.inGameMenu.cartridgeSaveTitle}
                </h2>
                <input
                  ref={sramInputRef}
                  type="file"
                  accept=".sav,.srm,.dsv"
                  className="sr-only"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      void onImportSram(file);
                      onClose();
                    }
                    e.target.value = '';
                  }}
                />
                <div className="dialog-actions-grid">
                  <button
                    type="button"
                    className="glass-pill-btn"
                    onClick={() => void onExportSram()}
                  >
                    <Download size={16} />
                    {t.inGameMenu.exportSram}
                  </button>
                  <button
                    type="button"
                    className="glass-pill-btn"
                    onClick={() => sramInputRef.current?.click()}
                  >
                    <Upload size={16} />
                    {t.inGameMenu.importSram}
                  </button>
                </div>
              </section>

              <button
                type="button"
                className="glass-pill-btn is-danger"
                onClick={() => {
                  onRestart();
                  onClose();
                }}
              >
                <RotateCcw size={16} />
                {t.inGameMenu.restartConsole}
              </button>
            </div>
          )}
        </div>

        <footer className="glass-menu-dock">
          <button
            type="button"
            className="glass-dock-circle"
            aria-label={t.inGameMenu.returnToLibrary}
            title={t.inGameMenu.returnToLibrary}
            onClick={() => void onExitGame()}
          >
            <Home size={22} />
          </button>

          <div className="glass-dock-mid">
            <button
              type="button"
              className={`glass-dock-mini ${muted ? 'is-muted' : ''}`}
              aria-label={muted ? t.inGameMenu.unmute : t.inGameMenu.mute}
              title={muted ? t.inGameMenu.unmute : t.inGameMenu.mute}
              onClick={onToggleMute}
            >
              {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
            </button>
            <button
              type="button"
              className="glass-dock-mini"
              aria-label={
                orientation === 'portrait'
                  ? t.inGameMenu.switchToLandscape
                  : t.inGameMenu.switchToPortrait
              }
              title={
                orientation === 'portrait'
                  ? t.inGameMenu.switchToLandscape
                  : t.inGameMenu.switchToPortrait
              }
              onClick={() => {
                onToggleOrientation();
                onClose();
              }}
            >
              {orientation === 'portrait' ? (
                <RectangleHorizontal size={18} />
              ) : (
                <Smartphone size={18} />
              )}
            </button>
          </div>

          <button
            type="button"
            className={paused ? 'glass-dock-play' : 'glass-dock-pause'}
            aria-label={
              paused ? t.inGameMenu.resumeGame : t.inGameMenu.pauseGame
            }
            title={paused ? t.inGameMenu.resumeGame : t.inGameMenu.pauseGame}
            aria-pressed={paused}
            onClick={onTogglePause}
          >
            {paused ? (
              <Play size={22} fill="currentColor" />
            ) : (
              <Pause size={22} fill="currentColor" />
            )}
          </button>
        </footer>
      </div>
    </dialog>
  );
}
