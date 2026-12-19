/**
 * @author Thomas Perrot <thomas.perrot35@gmail.com>
 * @copyright Copyright (c) 2026 Thomas Perrot. All rights reserved.
 * @license GPL-3.0-or-later
 */

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import {
  Download,
  Image as ImageIcon,
  Play,
  RotateCcw,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { CONSOLES, SHELL_THEMES } from '../data/shells';
import { useI18n } from '../i18n';
import { deleteSaveState, listSaveStates } from '../storage/db';
import type { RomMetadata, SaveStateEntry, ShellThemeId } from '../types/serom';
import { ModalDialog } from './ModalDialog';

interface GameOptionsDialogProps {
  rom: RomMetadata | null;
  defaultShell: ShellThemeId;
  autoSaveEnabled: boolean;
  onClose: () => void;
  onPlay: (rom: RomMetadata, options?: { skipAutoResume?: boolean }) => void;
  onPlayFromState: (rom: RomMetadata, entry: SaveStateEntry) => void;
  onSaveStatesChanged: () => void;
  onRename: (romId: string, newTitle: string) => Promise<void>;
  onChangeCover: (romId: string, file: File) => Promise<void>;
  onAutoFetchCover: (rom: RomMetadata) => Promise<void>;
  onRemoveCover: (romId: string) => Promise<void>;
  onChangeShell: (romId: string, shellId: ShellThemeId) => Promise<void>;
  onImportSram: (romId: string, file: File) => Promise<void>;
  onExportSram: (rom: RomMetadata) => Promise<void>;
  onDelete: (romId: string, options?: { keepSaves?: boolean }) => Promise<void>;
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
  onChangeCover,
  onAutoFetchCover,
  onRemoveCover,
  onChangeShell,
  onImportSram,
  onExportSram,
  onDelete,
}: GameOptionsDialogProps) {
  const { t, formatDuration, formatFileSize, formatShortDate, formatShortTime } =
    useI18n();
  const [titleDraft, setTitleDraft] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [keepSavesOnDelete, setKeepSavesOnDelete] = useState(true);
  const [confirmDeleteStateId, setConfirmDeleteStateId] = useState<string | null>(
    null
  );
  const [searchingCover, setSearchingCover] = useState(false);
  const [saveStates, setSaveStates] = useState<SaveStateEntry[]>([]);
  const coverInputRef = useRef<HTMLInputElement>(null);
  const sramInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let cancelled = false;
    if (rom) {
      setTitleDraft(rom.title);
      setConfirmDelete(false);
      setKeepSavesOnDelete(true);
      setConfirmDeleteStateId(null);
      void listSaveStates(rom.id).then((items) => {
        if (!cancelled) setSaveStates(items);
      });
    } else {
      setSaveStates([]);
    }
    return () => {
      cancelled = true;
    };
  }, [rom]);

  if (!rom) {
    return (
      <ModalDialog open={false} title="" onClose={onClose}>
        {null}
      </ModalDialog>
    );
  }

  const spec = CONSOLES[rom.consoleId];
  const activeShell = rom.preferredShell ?? defaultShell;
  const hasAutoSave = saveStates.some((s) => s.isAuto);

  const handleSaveTitle = async () => {
    const trimmed = titleDraft.trim();
    if (trimmed && trimmed !== rom.title) {
      await onRename(rom.id, trimmed);
    }
  };

  return (
    <ModalDialog open={Boolean(rom)} title={rom.title} onClose={onClose}>
      <div className="dialog-row">
        <div className="dialog-row-label">
          <span className="dialog-row-title">
            {spec.shortName} · {t.consoles[rom.consoleId].label}
          </span>
          <span className="dialog-row-desc tabular-nums">
            {formatFileSize(rom.sizeBytes)} · {t.gameOptions.playTime} :{' '}
            {formatDuration(rom.playTimeSeconds)}
          </span>
        </div>
        <div className="game-header-actions">
          {autoSaveEnabled && hasAutoSave && (
            <button
              type="button"
              className="btn-secondary"
              style={{ minHeight: '38px', fontSize: 'var(--text-sm)' }}
              onClick={() => {
                onClose();
                onPlay(rom, { skipAutoResume: true });
              }}
            >
              <RotateCcw size={14} />
              {t.gameOptions.startFresh}
            </button>
          )}
          <button
            type="button"
            className="btn-primary"
            onClick={() => {
              onClose();
              onPlay(rom);
            }}
          >
            <Play size={16} fill="currentColor" />
            {autoSaveEnabled && hasAutoSave ? t.common.resume : t.common.play}
          </button>
        </div>
      </div>

      {saveStates.length > 0 && (
        <section className="dialog-section">
          <h2 className="dialog-section-title">
            {t.gameOptions.saveStatesTitle(saveStates.length)}
          </h2>
          <div className="savestate-grid">
            {saveStates.map((entry) => {
              const displayLabel = entry.isAuto
                ? t.common.autoSaveBadge
                : entry.label;
              return (
                <div
                  key={entry.id}
                  className={`savestate-card ${entry.isAuto ? 'is-auto' : ''}`}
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
                      aria-label={t.gameOptions.resumeStateAria(displayLabel)}
                      onClick={() => {
                        onClose();
                        onPlayFromState(rom, entry);
                      }}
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
                      {confirmDeleteStateId === entry.id ? (
                        <>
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
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            className="mini-action-btn"
                            onClick={() => {
                              onClose();
                              onPlayFromState(rom, entry);
                            }}
                          >
                            {t.common.resume}
                          </button>
                          <button
                            type="button"
                            className="mini-action-btn"
                            aria-label={t.gameOptions.deleteStateAria}
                            onClick={() => setConfirmDeleteStateId(entry.id)}
                          >
                            <Trash2 size={14} />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      <section className="dialog-section">
        <label htmlFor="rom-title-input" className="dialog-section-title">
          {t.gameOptions.displayName}
        </label>
        <div style={{ display: 'flex', gap: '8px' }}>
          <input
            id="rom-title-input"
            type="text"
            className="dialog-input"
            value={titleDraft}
            onChange={(e) => setTitleDraft(e.target.value)}
            onBlur={() => void handleSaveTitle()}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                void handleSaveTitle();
              }
            }}
          />
          <button
            type="button"
            className="btn-secondary"
            onClick={() => void handleSaveTitle()}
          >
            {t.common.apply}
          </button>
        </div>
      </section>

      <section className="dialog-section">
        <h2 className="dialog-section-title">{t.gameOptions.coverTitle}</h2>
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

      <section className="dialog-section">
        <h2 className="dialog-section-title">{t.gameOptions.shellForGame}</h2>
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
                className="shell-swatch-pill"
                style={
                  {
                    background: theme.swatchPrimary,
                    '--swatch-accent': theme.swatchAccent,
                  } as CSSProperties
                }
              />
              <span className="shell-swatch-name">{t.shells[theme.id]}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="dialog-section">
        <h2 className="dialog-section-title">
          {t.gameOptions.universalSaveTitle}
        </h2>
        <p className="dialog-row-desc">
          {rom.hasSram ? t.gameOptions.sramPresent : t.gameOptions.sramAbsent}
        </p>
        <input
          ref={sramInputRef}
          type="file"
          accept=".sav,.srm,.dsv"
          className="sr-only"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) {
              void onImportSram(rom.id, file);
            }
            e.target.value = '';
          }}
        />
        <div className="dialog-actions-grid">
          <button
            type="button"
            className="btn-secondary"
            onClick={() => sramInputRef.current?.click()}
          >
            <Upload size={16} />
            {t.gameOptions.importSram}
          </button>
          <button
            type="button"
            className="btn-secondary"
            disabled={!rom.hasSram}
            onClick={() => void onExportSram(rom)}
          >
            <Download size={16} />
            {t.gameOptions.exportSram}
          </button>
        </div>
      </section>

      <section className="dialog-section">
        {!confirmDelete ? (
          <button
            type="button"
            className="btn-danger"
            onClick={() => {
              setKeepSavesOnDelete(true);
              setConfirmDelete(true);
            }}
          >
            <Trash2 size={16} />
            {t.gameOptions.removeCartridge}
          </button>
        ) : (
          <div className="delete-confirm-box">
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
      </section>
    </ModalDialog>
  );
}
