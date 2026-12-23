/**
 * @author Thomas Perrot <thomas.perrot35@gmail.com>
 * @copyright Copyright (c) 2026 Thomas Perrot.
 * @license GPL-3.0-or-later
 */

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import {
  Archive,
  ArrowLeft,
  Check,
  ChevronDown,
  Download,
  HardDrive,
  Image as ImageIcon,
  Pencil,
  Play,
  RotateCcw,
  Sparkles,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { CONSOLES, SHELL_THEMES } from '../data/shells';
import { useI18n } from '../i18n';
import { isNativeAndroid } from '../platform/nativeBridge';
import { deleteSaveState, listCheats, listSaveStates } from '../storage/db';
import type {
  ExportBackupResult,
  ImportSingleGameSaveResult,
} from '../storage/savesArchive';
import type { RomMetadata, SaveStateEntry, ShellThemeId } from '../types/serom';
import { CartridgeArt } from './CartridgeArt';
import { CheatsPanel } from './CheatsPanel';
import { ModalDialog } from './ModalDialog';

type GameDetailTab = 'saves' | 'appearance' | 'cheats';

interface GameOptionsDialogProps {
  rom: RomMetadata | null;
  defaultShell: ShellThemeId;
  autoSaveEnabled: boolean;
  onClose: () => void;
  onPlay: (rom: RomMetadata, options?: { skipAutoResume?: boolean }) => void;
  onPlayFromState: (rom: RomMetadata, entry: SaveStateEntry) => void;
  onSaveStatesChanged: () => void;
  onRename: (romId: string, newTitle: string) => Promise<void>;
  onToggleFavorite?: (romId: string) => Promise<void>;
  onChangeCover: (romId: string, file: File) => Promise<void>;
  onAutoFetchCover: (rom: RomMetadata) => Promise<void>;
  onRemoveCover: (romId: string) => Promise<void>;
  onChangeShell: (romId: string, shellId: ShellThemeId) => Promise<void>;
  onImportGameSave: (
    romId: string,
    file?: File
  ) => Promise<ImportSingleGameSaveResult>;
  onExportGameArchive: (rom: RomMetadata) => Promise<ExportBackupResult>;
  onExportSram: (
    rom: RomMetadata
  ) => Promise<{ saved: boolean; cancelled: boolean; displayName?: string }>;
  onDeleteAllSaves: (romId: string) => Promise<void>;
  onDelete: (romId: string, options?: { keepSaves?: boolean }) => Promise<void>;
  onNotify?: (message: string) => void;
}

export function GameOptionsDialog({
  rom,
  defaultShell,
  autoSaveEnabled,
  onClose,
  onPlay,
  onPlayFromState,
  onSaveStatesChanged,
  onRename,
  onToggleFavorite,
  onChangeCover,
  onAutoFetchCover,
  onRemoveCover,
  onChangeShell,
  onImportGameSave,
  onExportGameArchive,
  onExportSram,
  onDeleteAllSaves,
  onDelete,
  onNotify,
}: GameOptionsDialogProps) {
  const { t, formatDuration, formatFileSize, formatShortDate, formatShortTime } =
    useI18n();
  const [activeTab, setActiveTab] = useState<GameDetailTab>('saves');
  const [editingTitle, setEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [keepSavesOnDelete, setKeepSavesOnDelete] = useState(true);
  const [confirmDeleteStateId, setConfirmDeleteStateId] = useState<
    string | null
  >(null);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [confirmDeleteAllSaves, setConfirmDeleteAllSaves] = useState(false);
  const [saveTransferBusy, setSaveTransferBusy] = useState<
    'export' | 'import' | null
  >(null);
  const [saveFeedback, setSaveFeedback] = useState<{
    kind: 'success' | 'error';
    message: string;
    detail?: string;
  } | null>(null);
  const [searchingCover, setSearchingCover] = useState(false);
  const [saveStates, setSaveStates] = useState<SaveStateEntry[]>([]);
  const [cheatsCount, setCheatsCount] = useState(0);
  const coverInputRef = useRef<HTMLInputElement>(null);
  const sramInputRef = useRef<HTMLInputElement>(null);
  const isAndroid = isNativeAndroid();
  const romId = rom?.id ?? null;

  useEffect(() => {
    let cancelled = false;
    if (romId && rom) {
      setTitleDraft(rom.title);
      setEditingTitle(false);
      setConfirmDelete(false);
      setKeepSavesOnDelete(true);
      setConfirmDeleteStateId(null);
      setExportMenuOpen(false);
      setConfirmDeleteAllSaves(false);
      setSaveFeedback(null);
      setActiveTab('saves');
      void Promise.all([listSaveStates(romId), listCheats(romId)]).then(
        ([items, cheats]) => {
          if (!cancelled) {
            setSaveStates(items);
            setCheatsCount(cheats.length);
          }
        }
      );
    } else {
      setSaveStates([]);
      setCheatsCount(0);
    }
    return () => {
      cancelled = true;
    };
    // Réinitialise uniquement lorsqu'on ouvre une autre cartouche
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [romId]);

  useEffect(() => {
    if (rom && !editingTitle) {
      setTitleDraft(rom.title);
    }
  }, [rom, editingTitle]);

  if (!rom) {
    return (
      <ModalDialog
        open={false}
        title=""
        className="fullscreen-sheet-dialog"
        customChrome
        onClose={onClose}
      >
        {null}
      </ModalDialog>
    );
  }

  const spec = CONSOLES[rom.consoleId];
  const activeShell = rom.preferredShell ?? defaultShell;
  const hasAutoSave = saveStates.some((s) => s.isAuto);
  const hasAnySave = Boolean(rom.hasSram) || saveStates.length > 0;

  const handleImportSingleSave = async (webFile?: File) => {
    if (saveTransferBusy) return;
    setSaveTransferBusy('import');
    setSaveFeedback(null);
    setExportMenuOpen(false);
    try {
      const res = await onImportGameSave(rom.id, webFile);
      if (!res.cancelled) {
        const refreshed = await listSaveStates(rom.id);
        setSaveStates(refreshed);
        setConfirmDeleteAllSaves(false);
        setSaveFeedback({
          kind: 'success',
          message: t.toasts.gameSaveImportedFull(
            res.sramImported,
            res.stateCount
          ),
          detail: res.displayName,
        });
      }
    } catch (err) {
      setSaveFeedback({
        kind: 'error',
        message:
          err instanceof Error ? err.message : t.v110.savesScreen.archiveError,
      });
    } finally {
      setSaveTransferBusy(null);
    }
  };

  const handleExportSingleGameZip = async () => {
    if (saveTransferBusy || !hasAnySave) return;
    setSaveTransferBusy('export');
    setSaveFeedback(null);
    try {
      const res = await onExportGameArchive(rom);
      if (!res.cancelled && res.saved) {
        setExportMenuOpen(false);
        const detailParts = [
          res.displayName,
          res.sizeBytes > 0 ? formatFileSize(res.sizeBytes) : null,
        ].filter(Boolean);
        setSaveFeedback({
          kind: 'success',
          message: t.v110.savesScreen.exportSuccess(
            res.sramCount,
            res.stateCount
          ),
          detail: detailParts.length > 0 ? detailParts.join(' · ') : undefined,
        });
      }
    } catch (err) {
      setSaveFeedback({
        kind: 'error',
        message:
          err instanceof Error ? err.message : t.v110.savesScreen.archiveError,
      });
    } finally {
      setSaveTransferBusy(null);
    }
  };

  const handleExportSingleGameSram = async () => {
    if (saveTransferBusy || !rom.hasSram) return;
    setSaveTransferBusy('export');
    setSaveFeedback(null);
    try {
      const res = await onExportSram(rom);
      if (!res.cancelled && res.saved) {
        setExportMenuOpen(false);
        setSaveFeedback({
          kind: 'success',
          message: isAndroid
            ? t.toasts.sramReadyToShare
            : t.toasts.sramExported,
          detail: res.displayName,
        });
      }
    } catch (err) {
      setSaveFeedback({
        kind: 'error',
        message:
          err instanceof Error ? err.message : t.v110.savesScreen.archiveError,
      });
    } finally {
      setSaveTransferBusy(null);
    }
  };

  const handleSaveTitle = async () => {
    const trimmed = titleDraft.trim();
    if (trimmed && trimmed !== rom.title) {
      await onRename(rom.id, trimmed);
    } else {
      setTitleDraft(rom.title);
    }
    setEditingTitle(false);
  };

  return (
    <ModalDialog
      open={Boolean(rom)}
      title={rom.title}
      ariaLabel={rom.title}
      className="fullscreen-sheet-dialog"
      customChrome
      onClose={onClose}
    >
      {/* Barre supérieure fixe : Retour | Favori ★ + Retirer 🗑 */}
      <div className="fullscreen-sheet-topbar">
        <button
          type="button"
          className="fullscreen-sheet-back"
          onClick={onClose}
        >
          <ArrowLeft size={17} />
          <span>{t.library.collectionTitle}</span>
        </button>

        <div className="game-detail-top-actions">
          {onToggleFavorite && (
            <button
              type="button"
              className={`game-detail-icon-btn ${
                rom.isFavorite ? 'is-favorite' : ''
              }`}
              aria-pressed={Boolean(rom.isFavorite)}
              aria-label={
                rom.isFavorite
                  ? t.v110.removeFromFavorites
                  : t.v110.addToFavorites
              }
              title={
                rom.isFavorite
                  ? t.v110.removeFromFavorites
                  : t.v110.addToFavorites
              }
              onClick={() => void onToggleFavorite(rom.id)}
            >
              <Star
                size={18}
                fill={rom.isFavorite ? 'currentColor' : 'none'}
              />
            </button>
          )}
          <button
            type="button"
            className={`game-detail-icon-btn is-danger ${
              confirmDelete ? 'is-active' : ''
            }`}
            aria-label={t.gameOptions.removeCartridge}
            title={t.gameOptions.removeCartridge}
            onClick={() => {
              setKeepSavesOnDelete(true);
              setConfirmDelete((prev) => !prev);
            }}
          >
            <Trash2 size={18} />
          </button>
        </div>
      </div>

      {/* Hero fixe compact : miniature + titre (renommage inline) + CTA Reprendre */}
      <div className="game-detail-hero">
        <div className="game-detail-hero-row">
          <div className="game-detail-thumb">
            {rom.coverDataUrl ? (
              <>
                <img
                  src={rom.coverDataUrl}
                  alt=""
                  aria-hidden="true"
                  className="game-cover-backdrop"
                />
                <img
                  src={rom.coverDataUrl}
                  alt={rom.title}
                  className="game-cover-img"
                />
              </>
            ) : (
              <CartridgeArt
                title={rom.title}
                consoleId={rom.consoleId}
                accentHue={rom.accentHue}
              />
            )}
          </div>

          <div className="game-detail-hero-meta">
            {editingTitle ? (
              <form
                className="game-detail-rename-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  void handleSaveTitle();
                }}
              >
                <input
                  type="text"
                  className="dialog-input game-detail-rename-input"
                  value={titleDraft}
                  onChange={(e) => setTitleDraft(e.target.value)}
                  aria-label={t.gameOptions.displayName}
                  autoFocus
                />
                <button
                  type="submit"
                  className="game-detail-rename-ok"
                  aria-label={t.common.apply}
                >
                  <Check size={16} />
                </button>
                <button
                  type="button"
                  className="game-detail-rename-cancel"
                  aria-label={t.common.cancel}
                  onClick={() => {
                    setTitleDraft(rom.title);
                    setEditingTitle(false);
                  }}
                >
                  <X size={16} />
                </button>
              </form>
            ) : (
              <div className="game-detail-title-line">
                <h1 className="game-detail-title">{rom.title}</h1>
                <button
                  type="button"
                  className="game-detail-rename-btn"
                  aria-label={t.v110.renameAria}
                  title={t.v110.renameAria}
                  onClick={() => setEditingTitle(true)}
                >
                  <Pencil size={14} />
                </button>
              </div>
            )}

            <div className="game-detail-console-line">
              <span
                className="game-console-dot"
                style={{ background: spec.accentColor }}
                aria-hidden="true"
              />
              <span>
                {spec.shortName} · {t.consoles[rom.consoleId].label}
              </span>
            </div>

            <div className="game-detail-stats-line tabular-nums">
              {formatFileSize(rom.sizeBytes)} · {t.gameOptions.playTime} :{' '}
              {formatDuration(rom.playTimeSeconds)}
            </div>
          </div>
        </div>

        <div className="game-detail-cta-row">
          {autoSaveEnabled && hasAutoSave && (
            <button
              type="button"
              className="btn-secondary game-detail-fresh-btn"
              onClick={() => {
                onClose();
                onPlay(rom, { skipAutoResume: true });
              }}
            >
              <RotateCcw size={15} />
              <span>{t.gameOptions.startFresh}</span>
            </button>
          )}
          <button
            type="button"
            className="btn-primary game-detail-play-btn"
            onClick={() => {
              onClose();
              onPlay(rom);
            }}
          >
            <Play size={16} fill="currentColor" />
            <span>
              {autoSaveEnabled && hasAutoSave ? t.common.resume : t.common.play}
            </span>
          </button>
        </div>

        {confirmDelete && (
          <div className="delete-confirm-box">
            {rom.storageSource === 'saf' && (
              <p className="dialog-row-desc">{t.romFolder.deleteLinkedNote}</p>
            )}
            <label className="delete-keep-saves-row">
              <span className="delete-keep-saves-text">
                <span className="dialog-row-title">
                  {t.gameOptions.keepSavesLabel}
                </span>
                <span
                  className={`dialog-row-desc ${
                    !keepSavesOnDelete ? 'is-danger-hint' : ''
                  }`}
                >
                  {keepSavesOnDelete
                    ? t.gameOptions.keepSavesDescKeep
                    : t.gameOptions.keepSavesDescDelete}
                </span>
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={keepSavesOnDelete}
                aria-label={t.gameOptions.keepSavesLabel}
                className="switch-toggle"
                onClick={() => setKeepSavesOnDelete((v) => !v)}
              >
                <span className="switch-thumb" />
              </button>
            </label>
            <div className="delete-confirm-actions">
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setConfirmDelete(false)}
              >
                {t.common.cancel}
              </button>
              <button
                type="button"
                className="btn-danger"
                onClick={() => {
                  void onDelete(rom.id, { keepSaves: keepSavesOnDelete });
                  onClose();
                }}
              >
                {t.gameOptions.confirmDelete}
              </button>
            </div>
          </div>
        )}

        {/* 3 onglets segmentés : Sauvegardes | Apparence | Triche */}
        <div
          className="segmented-control game-detail-tabs"
          role="tablist"
          aria-label={rom.title}
        >
          <button
            type="button"
            role="tab"
            className="segmented-option"
            aria-selected={activeTab === 'saves'}
            onClick={() => setActiveTab('saves')}
          >
            <span>{t.v110.gameTabs.saves}</span>
            {saveStates.length > 0 && (
              <span className="tab-mini-count tabular-nums">
                {saveStates.length}
              </span>
            )}
          </button>
          <button
            type="button"
            role="tab"
            className="segmented-option"
            aria-selected={activeTab === 'appearance'}
            onClick={() => setActiveTab('appearance')}
          >
            <span>{t.v110.gameTabs.appearance}</span>
          </button>
          <button
            type="button"
            role="tab"
            className="segmented-option"
            aria-selected={activeTab === 'cheats'}
            onClick={() => setActiveTab('cheats')}
          >
            <span>{t.v110.gameTabs.cheats}</span>
            {cheatsCount > 0 && (
              <span className="tab-mini-count tabular-nums">{cheatsCount}</span>
            )}
          </button>
        </div>
      </div>

      {/* Contenu défilant de l'onglet actif */}
      <div className="fullscreen-sheet-body">
        {activeTab === 'saves' && (
          <>
            {/* Bloc sauvegarde & transfert complet de ce jeu (.zip = .sav + instantanés) */}
            <section className="game-sram-card">
              <div className="game-sram-head">
                <span className="game-sram-title">
                  {t.gameOptions.universalSaveTitle}
                </span>
                <span
                  className={`game-sram-status tabular-nums ${
                    hasAnySave ? 'is-present' : ''
                  }`}
                >
                  {t.gameOptions.gameBackupSummary(
                    Boolean(rom.hasSram),
                    saveStates.length
                  )}
                </span>
              </div>

              {/* Pas de filtre accept restrictif pour éviter qu'Android ne grise les .sav/.srm/.dsv/.zip */}
              <input
                ref={sramInputRef}
                type="file"
                className="sr-only"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = '';
                  if (file) {
                    void handleImportSingleSave(file);
                  }
                }}
              />
              <div className="dialog-actions-grid">
                <button
                  type="button"
                  className={`btn-secondary game-sram-btn ${
                    exportMenuOpen ? 'is-expanded' : ''
                  }`}
                  aria-expanded={exportMenuOpen}
                  disabled={!hasAnySave || saveTransferBusy !== null}
                  onClick={() => {
                    setSaveFeedback(null);
                    setConfirmDeleteAllSaves(false);
                    setExportMenuOpen((prev) => !prev);
                  }}
                >
                  <Download size={15} />
                  <span>
                    {saveTransferBusy === 'export'
                      ? t.v110.savesScreen.exportingBtn
                      : t.gameOptions.exportBtn}
                  </span>
                  <ChevronDown
                    size={14}
                    className={`game-export-chevron ${
                      exportMenuOpen ? 'is-open' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>
                <button
                  type="button"
                  className="btn-secondary game-sram-btn"
                  disabled={saveTransferBusy !== null}
                  onClick={() => {
                    setExportMenuOpen(false);
                    if (isAndroid) {
                      void handleImportSingleSave();
                    } else {
                      sramInputRef.current?.click();
                    }
                  }}
                >
                  <Upload size={15} />
                  <span>
                    {saveTransferBusy === 'import'
                      ? t.v110.savesScreen.importingBtn
                      : t.gameOptions.importBtn}
                  </span>
                </button>
              </div>

              {exportMenuOpen && hasAnySave && (
                <div className="game-export-menu" role="group">
                  <button
                    type="button"
                    className="game-export-choice is-recommended"
                    disabled={saveTransferBusy !== null}
                    onClick={() => void handleExportSingleGameZip()}
                  >
                    <span className="game-export-choice-icon">
                      <Archive size={16} />
                    </span>
                    <span className="game-export-choice-copy">
                      <strong>{t.gameOptions.exportZipTitle}</strong>
                      <span>{t.gameOptions.exportZipDesc}</span>
                    </span>
                  </button>

                  <button
                    type="button"
                    className="game-export-choice"
                    disabled={!rom.hasSram || saveTransferBusy !== null}
                    onClick={() => void handleExportSingleGameSram()}
                  >
                    <span className="game-export-choice-icon">
                      <HardDrive size={16} />
                    </span>
                    <span className="game-export-choice-copy">
                      <strong>{t.gameOptions.exportSramTitle}</strong>
                      <span>{t.gameOptions.exportSramDesc}</span>
                    </span>
                  </button>
                </div>
              )}

              {saveFeedback && (
                <div
                  className={`saves-backup-feedback ${
                    saveFeedback.kind === 'error' ? 'is-error' : 'is-success'
                  }`}
                  role="status"
                  aria-live="polite"
                >
                  <Check size={16} aria-hidden="true" />
                  <div className="saves-backup-feedback-copy">
                    <strong>{saveFeedback.message}</strong>
                    {saveFeedback.detail && <span>{saveFeedback.detail}</span>}
                  </div>
                </div>
              )}
            </section>

            {/* Grille évolutive 2 colonnes d'instantanés (1 à 10+, carte cliquable en entier) */}
            <section className="dialog-section">
              <div className="game-saves-section-head">
                <h2 className="dialog-section-title">
                  {t.gameOptions.saveStatesTitle(saveStates.length)}
                </h2>
                {hasAnySave && (
                  <button
                    type="button"
                    className="cheats-delete-all-btn"
                    onClick={() => {
                      setExportMenuOpen(false);
                      setConfirmDeleteAllSaves((prev) => !prev);
                    }}
                  >
                    <Trash2 size={13} />
                    <span>{t.gameOptions.deleteAllSaves}</span>
                  </button>
                )}
              </div>

              {confirmDeleteAllSaves && hasAnySave && (
                <div
                  className="cheats-confirm-box"
                  role="alertdialog"
                  aria-live="polite"
                >
                  <div className="cheats-confirm-copy">
                    <strong>{t.gameOptions.deleteAllSavesConfirmTitle}</strong>
                    <span>
                      {t.gameOptions.deleteAllSavesConfirmBody(
                        Boolean(rom.hasSram),
                        saveStates.length
                      )}
                    </span>
                  </div>
                  <div className="cheats-confirm-actions">
                    <button
                      type="button"
                      className="btn-secondary cheats-small-btn"
                      onClick={() => setConfirmDeleteAllSaves(false)}
                    >
                      {t.common.cancel}
                    </button>
                    <button
                      type="button"
                      className="btn-danger cheats-small-btn"
                      onClick={async () => {
                        await onDeleteAllSaves(rom.id);
                        setSaveStates([]);
                        setConfirmDeleteAllSaves(false);
                        setExportMenuOpen(false);
                        setSaveFeedback(null);
                      }}
                    >
                      <Trash2 size={14} />
                      <span>{t.common.delete}</span>
                    </button>
                  </div>
                </div>
              )}

              {saveStates.length === 0 ? (
                <div className="cheats-empty-box">
                  <p>{t.inGameMenu.emptyStatesHint}</p>
                </div>
              ) : (
                <div className="game-snapshots-grid">
                  {saveStates.map((entry, idx) => {
                    const displayLabel = entry.isAuto
                      ? t.common.autoSaveBadge
                      : `#${saveStates.length - idx}`;
                    const isConfirming = confirmDeleteStateId === entry.id;
                    return (
                      <div
                        key={entry.id}
                        className={`game-snapshot-card ${
                          entry.isAuto ? 'is-auto' : ''
                        }`}
                      >
                        <button
                          type="button"
                          className="game-snapshot-launch"
                          aria-label={t.gameOptions.resumeStateAria(
                            displayLabel
                          )}
                          onClick={() => {
                            if (isConfirming) return;
                            onClose();
                            onPlayFromState(rom, entry);
                          }}
                        >
                          <div className="game-snapshot-media">
                            {entry.thumbnailDataUrl ? (
                              <img
                                src={entry.thumbnailDataUrl}
                                alt={displayLabel}
                                className="game-snapshot-img"
                              />
                            ) : (
                              <div className="game-snapshot-placeholder">
                                <Play size={22} />
                              </div>
                            )}
                            <span
                              className={`game-snapshot-badge ${
                                entry.isAuto ? 'is-auto' : ''
                              }`}
                            >
                              {displayLabel}
                            </span>
                          </div>
                        </button>

                        <div className="game-snapshot-footer">
                          {isConfirming ? (
                            <div className="game-snapshot-confirm">
                              <button
                                type="button"
                                className="mini-action-btn is-danger"
                                onClick={async () => {
                                  await deleteSaveState(entry.id);
                                  setConfirmDeleteStateId(null);
                                  setSaveStates((prev) =>
                                    prev.filter((s) => s.id !== entry.id)
                                  );
                                  onSaveStatesChanged();
                                }}
                              >
                                {t.common.delete}
                              </button>
                              <button
                                type="button"
                                className="mini-action-btn"
                                onClick={() => setConfirmDeleteStateId(null)}
                              >
                                {t.common.no}
                              </button>
                            </div>
                          ) : (
                            <>
                              <button
                                type="button"
                                className="game-snapshot-time tabular-nums"
                                onClick={() => {
                                  onClose();
                                  onPlayFromState(rom, entry);
                                }}
                              >
                                {formatShortDate(entry.createdAt)} ·{' '}
                                {formatShortTime(entry.createdAt)}
                              </button>
                              <button
                                type="button"
                                className="game-snapshot-del-btn"
                                aria-label={t.gameOptions.deleteStateAria}
                                onClick={() =>
                                  setConfirmDeleteStateId(entry.id)
                                }
                              >
                                <Trash2 size={14} />
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </>
        )}

        {activeTab === 'appearance' && (
          <>
            {/* Jaquette placée AU-DESSUS des coques (ordre validé par Thomas) */}
            <section className="dialog-section">
              <h2 className="dialog-section-title">
                {t.gameOptions.coverTitle}
              </h2>
              <input
                ref={coverInputRef}
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    void onChangeCover(rom.id, file);
                  }
                  e.target.value = '';
                }}
              />
              <button
                type="button"
                className="btn-secondary"
                disabled={searchingCover}
                onClick={async () => {
                  setSearchingCover(true);
                  try {
                    const trimmed = titleDraft.trim();
                    await onAutoFetchCover({
                      ...rom,
                      title: trimmed || rom.title,
                    });
                  } finally {
                    setSearchingCover(false);
                  }
                }}
              >
                <Sparkles size={16} />
                {searchingCover
                  ? t.gameOptions.searchingCover
                  : t.gameOptions.fetchOfficialCover}
              </button>
              <div className="dialog-actions-grid">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => coverInputRef.current?.click()}
                >
                  <ImageIcon size={16} />
                  {t.gameOptions.myImage}
                </button>
                <button
                  type="button"
                  className="btn-secondary"
                  disabled={!rom.coverDataUrl}
                  onClick={() => void onRemoveCover(rom.id)}
                >
                  {t.gameOptions.seromCartridge}
                </button>
              </div>
            </section>

            {/* Coque pour ce jeu (7 coques incluant Minimale) */}
            <section className="dialog-section">
              <h2 className="dialog-section-title">
                {t.gameOptions.shellForGame}
              </h2>
              <div className="shell-swatches-grid">
                {SHELL_THEMES.map((theme) => (
                  <button
                    key={theme.id}
                    type="button"
                    className="shell-swatch-btn"
                    aria-pressed={activeShell === theme.id}
                    onClick={() => void onChangeShell(rom.id, theme.id)}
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
                ))}
              </div>
            </section>
          </>
        )}

        {activeTab === 'cheats' && (
          <CheatsPanel
            romId={rom.id}
            consoleId={rom.consoleId}
            variant="page"
            onCheatsChanged={(list) => setCheatsCount(list.length)}
            onNotify={onNotify}
          />
        )}
      </div>
    </ModalDialog>
  );
}
