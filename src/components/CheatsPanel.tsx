/**
 * @author Thomas Perrot <thomas.perrot35@gmail.com>
 * @copyright Copyright (c) 2026 Thomas Perrot.
 * @license GPL-3.0-or-later
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ExternalLink,
  FileUp,
  Info,
  Plus,
  PowerOff,
  ShieldAlert,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { GOOGLE_PLAY_URL } from '../data/links';
import { useI18n } from '../i18n';
import { isNativeAndroid } from '../platform/nativeBridge';
import {
  deleteAllCheats,
  deleteCheat,
  disableAllCheats,
  listCheats,
  saveCheat,
  saveCheatsBulk,
} from '../storage/db';
import type { CheatEntry, ConsoleId } from '../types/serom';
import {
  detectCheatFormat,
  formatCheatBadge,
  normalizeCheatCode,
  parseChtFile,
} from '../utils/chtParser';

interface CheatsPanelProps {
  romId: string;
  consoleId: ConsoleId;
  variant?: 'page' | 'glass';
  onCheatsChanged?: (cheats: CheatEntry[]) => void;
  onNotify?: (message: string) => void;
}

export function CheatsPanel({
  romId,
  variant = 'page',
  onCheatsChanged,
  onNotify,
}: CheatsPanelProps) {
  const { t } = useI18n();
  const isAndroid = isNativeAndroid();
  const [cheats, setCheats] = useState<CheatEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [addOpen, setAddOpen] = useState(false);
  const [confirmDeleteAll, setConfirmDeleteAll] = useState(false);
  const [nameDraft, setNameDraft] = useState('');
  const [codeDraft, setCodeDraft] = useState('');
  const chtInputRef = useRef<HTMLInputElement>(null);
  const addFormRef = useRef<HTMLFormElement>(null);
  const onCheatsChangedRef = useRef(onCheatsChanged);
  onCheatsChangedRef.current = onCheatsChanged;

  const refresh = useCallback(
    async (emit = false) => {
      const next = await listCheats(romId);
      setCheats(next);
      setLoading(false);
      if (emit) {
        onCheatsChangedRef.current?.(next);
      }
      return next;
    },
    [romId]
  );

  useEffect(() => {
    setLoading(true);
    setAddOpen(false);
    setConfirmDeleteAll(false);
    void refresh(false);
  }, [romId, refresh]);

  useEffect(() => {
    if (!addOpen) return;
    const timer = window.setTimeout(() => {
      addFormRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
      });
    }, 120);
    return () => window.clearTimeout(timer);
  }, [addOpen]);

  const activeCount = useMemo(
    () => cheats.filter((c) => c.enabled).length,
    [cheats]
  );

  const detectedFormat = useMemo(
    () => detectCheatFormat(codeDraft),
    [codeDraft]
  );

  const makeCheatId = () =>
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `cht-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  const handleAddManual = async () => {
    const normalized = normalizeCheatCode(codeDraft);
    if (!normalized) return;
    const title = nameDraft.trim() || `Code #${cheats.length + 1}`;
    await saveCheat({
      id: makeCheatId(),
      romId,
      title,
      code: normalized,
      format: detectedFormat,
      enabled: true,
      createdAt: Date.now(),
    });
    setNameDraft('');
    setCodeDraft('');
    setAddOpen(false);
    await refresh(true);
    onNotify?.(t.v110.cheats.addedToast);
  };

  const handleImportCht = async (file: File) => {
    const text = await file.text();
    const parsed = parseChtFile(text);
    if (parsed.length === 0) {
      onNotify?.(t.v110.cheats.importEmptyToast);
      return;
    }
    const now = Date.now();
    const entries: CheatEntry[] = parsed.map((item, idx) => ({
      id: makeCheatId(),
      romId,
      title: item.title,
      code: item.code,
      format: item.format,
      enabled: item.enabled,
      createdAt: now - idx,
    }));
    await saveCheatsBulk(entries);
    await refresh(true);
    onNotify?.(t.v110.cheats.importedToast(entries.length));
  };

  const handleToggle = async (entry: CheatEntry) => {
    await saveCheat({
      ...entry,
      enabled: !entry.enabled,
    });
    await refresh(true);
  };

  const handleDelete = async (id: string) => {
    await deleteCheat(id);
    await refresh(true);
  };

  const handleDisableAll = async () => {
    await disableAllCheats(romId);
    await refresh(true);
    onNotify?.(t.v110.cheats.disabledAllToast);
  };

  const handleDeleteAll = async () => {
    await deleteAllCheats(romId);
    setConfirmDeleteAll(false);
    await refresh(true);
    onNotify?.(t.v110.cheats.deletedAllToast);
  };

  return (
    <div className={`cheats-panel ${variant === 'glass' ? 'is-glass' : ''}`}>
      {/* Pas de filtre accept restrictif pour qu'Android n'empêche jamais la sélection de fichiers .cht */}
      <input
        ref={chtInputRef}
        type="file"
        className="sr-only"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = '';
          if (file) {
            void handleImportCht(file);
          }
        }}
      />

      <div className="cheats-actions-row">
        <button
          type="button"
          className={variant === 'glass' ? 'glass-action-btn is-accent' : 'btn-primary cheats-add-btn'}
          onClick={() => setAddOpen((prev) => !prev)}
        >
          <Plus size={16} />
          <span>{t.v110.cheats.addCodeBtn}</span>
        </button>

        <button
          type="button"
          className={variant === 'glass' ? 'glass-action-btn' : 'btn-secondary cheats-import-btn'}
          onClick={() => chtInputRef.current?.click()}
        >
          <FileUp size={16} />
          <span>{t.v110.cheats.importChtBtn}</span>
        </button>
      </div>

      {addOpen && (
        <form
          ref={addFormRef}
          className="cheats-add-form"
          onSubmit={(e) => {
            e.preventDefault();
            void handleAddManual();
          }}
        >
          <input
            type="text"
            className="dialog-input"
            placeholder={t.v110.cheats.namePlaceholder}
            value={nameDraft}
            onChange={(e) => setNameDraft(e.target.value)}
            autoFocus
          />
          <textarea
            className="dialog-input cheats-code-textarea"
            rows={3}
            placeholder={t.v110.cheats.codePlaceholder}
            value={codeDraft}
            onChange={(e) => setCodeDraft(e.target.value)}
            spellCheck={false}
            autoCapitalize="characters"
          />
          <div className="cheats-form-footer">
            <span className="cheats-format-hint">
              {codeDraft.trim() ? (
                <span className="cheat-format-pill">
                  {formatCheatBadge(detectedFormat)}
                </span>
              ) : (
                t.v110.cheats.formatHint
              )}
            </span>
            <div className="cheats-form-btns">
              <button
                type="button"
                className="btn-secondary cheats-small-btn"
                onClick={() => setAddOpen(false)}
              >
                {t.common.cancel}
              </button>
              <button
                type="submit"
                className="btn-primary cheats-small-btn"
                disabled={!normalizeCheatCode(codeDraft)}
              >
                {t.v110.cheats.addSubmit}
              </button>
            </div>
          </div>
        </form>
      )}

      {!isAndroid && (
        <div className="cheats-info-banner">
          <Info size={15} />
          <div>
            <span>{t.v110.cheats.webNote}</span>
            <div>
              <a
                href={GOOGLE_PLAY_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="cheats-web-play-link"
              >
                <span>{t.webCompanion.cheatsGetAndroid}</span>
                <ExternalLink size={12} aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      )}

      {cheats.length > 0 && (
        <div className="cheats-list-header">
          <span className="cheats-active-summary tabular-nums">
            <Sparkles size={13} />
            {activeCount > 0
              ? t.v110.cheats.activeCount(activeCount)
              : `${cheats.length}`}
          </span>
          <div className="cheats-header-actions">
            {activeCount > 0 && (
              <button
                type="button"
                className="cheats-disable-all-btn"
                onClick={() => void handleDisableAll()}
              >
                <PowerOff size={13} />
                <span>{t.v110.cheats.disableAll}</span>
              </button>
            )}
            <button
              type="button"
              className="cheats-delete-all-btn"
              onClick={() => setConfirmDeleteAll((prev) => !prev)}
            >
              <Trash2 size={13} />
              <span>{t.v110.cheats.deleteAll}</span>
            </button>
          </div>
        </div>
      )}

      {confirmDeleteAll && cheats.length > 0 && (
        <div className="cheats-confirm-box" role="alertdialog" aria-live="polite">
          <div className="cheats-confirm-copy">
            <strong>{t.v110.cheats.deleteAllConfirmTitle(cheats.length)}</strong>
            <span>{t.v110.cheats.deleteAllConfirmBody}</span>
          </div>
          <div className="cheats-confirm-actions">
            <button
              type="button"
              className="btn-secondary cheats-small-btn"
              onClick={() => setConfirmDeleteAll(false)}
            >
              {t.common.cancel}
            </button>
            <button
              type="button"
              className="btn-danger cheats-small-btn"
              onClick={() => void handleDeleteAll()}
            >
              <Trash2 size={14} />
              <span>{t.common.delete}</span>
            </button>
          </div>
        </div>
      )}

      {!loading && cheats.length === 0 ? (
        <div className="cheats-empty-box">
          <strong>{t.v110.cheats.emptyTitle}</strong>
          <p>{t.v110.cheats.emptyDesc}</p>
        </div>
      ) : (
        <div className="cheats-list">
          {cheats.map((entry) => (
            <div
              key={entry.id}
              className={`cheat-card ${entry.enabled ? 'is-enabled' : ''}`}
            >
              <div className="cheat-card-main">
                <div className="cheat-card-top">
                  <span className="cheat-card-title">{entry.title}</span>
                  <span className="cheat-format-pill">
                    {formatCheatBadge(entry.format)}
                  </span>
                </div>
                <code className="cheat-card-code">{entry.code}</code>
              </div>

              <div className="cheat-card-controls">
                <button
                  type="button"
                  className="cheat-delete-btn"
                  aria-label={t.common.delete}
                  onClick={() => void handleDelete(entry.id)}
                >
                  <Trash2 size={15} />
                </button>
                <button
                  type="button"
                  role="switch"
                  aria-checked={entry.enabled}
                  aria-label={entry.title}
                  className="switch-toggle"
                  onClick={() => void handleToggle(entry)}
                >
                  <span className="switch-thumb" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="cheats-safety-tip">
        <ShieldAlert size={14} />
        <span>{t.v110.cheats.safetyTip}</span>
      </div>
    </div>
  );
}
