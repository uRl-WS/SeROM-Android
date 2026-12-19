/**
 * @author Thomas Perrot <thomas.perrot35@gmail.com>
 * @copyright Copyright (c) 2026 Thomas Perrot. All rights reserved.
 * @license GPL-3.0-or-later
 */

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Check, ExternalLink, Gamepad2, Trash2, Upload } from 'lucide-react';
import { CONSOLE_LIST, SHELL_THEMES } from '../data/shells';
import { useI18n } from '../i18n';
import { isNativeAndroid } from '../platform/nativeBridge';
import type {
  AppLanguage,
  AppSettings,
  BiosFileName,
  BiosStatus,
  ColorSchemePreference,
  ScreenFilter,
  ShellThemeId,
} from '../types/serom';
import { ModalDialog } from './ModalDialog';

const WEBSPELL_PRIVACY_URL = 'https://webspell.fr/politique-confidentialite';
const ANDROID_SOURCE_URL = 'https://github.com/uRl-WS/SeROM-Android';

export type SettingsTabId = 'style' | 'jeu' | 'consoles' | 'clavier' | 'infos';

interface SettingsDialogProps {
  open: boolean;
  initialTab?: SettingsTabId;
  settings: AppSettings;
  biosStatus: BiosStatus;
  missingCoversCount: number;
  onChange: (patch: Partial<AppSettings>) => void;
  onFetchMissingCovers: () => Promise<void>;
  onImportBios: (fileName: BiosFileName, file: File) => Promise<void>;
  onDeleteBios: (fileName: BiosFileName) => Promise<void>;
  onClose: () => void;
}

export function SettingsDialog({
  open,
  initialTab = 'style',
  settings,
  biosStatus,
  missingCoversCount,
  onChange,
  onFetchMissingCovers,
  onImportBios,
  onDeleteBios,
  onClose,
}: SettingsDialogProps) {
  const { t } = useI18n();
  const [activeTab, setActiveTab] = useState<SettingsTabId>(initialTab);
  const bodyRef = useRef<HTMLDivElement>(null);
  const inputRefs = useRef<Record<BiosFileName, HTMLInputElement | null>>({
    'bios7.bin': null,
    'bios9.bin': null,
    'firmware.bin': null,
  });

  const isAndroid = isNativeAndroid();

  const tabs: { id: SettingsTabId; label: string }[] = [
    { id: 'style', label: t.settings.tabs.style },
    { id: 'jeu', label: t.settings.tabs.game },
    { id: 'consoles', label: t.settings.tabs.consoles },
    { id: 'clavier', label: t.settings.tabs.controls },
    { id: 'infos', label: t.settings.tabs.licenses },
  ];

  const languageOptions: { value: AppLanguage; label: string }[] = [
    { value: 'system', label: t.settings.languageAuto },
    { value: 'fr', label: t.settings.languageFr },
    { value: 'en', label: t.settings.languageEn },
  ];

  const colorSchemes: { value: ColorSchemePreference; label: string }[] = [
    { value: 'system', label: t.settings.themeSystem },
    { value: 'light', label: t.settings.themeLight },
    { value: 'dark', label: t.settings.themeDark },
  ];

  const screenFilters: { value: ScreenFilter; label: string }[] = [
    { value: 'sharp', label: t.settings.filterSharp },
    { value: 'lcd', label: t.settings.filterLcd },
    { value: 'soft', label: t.settings.filterSoft },
  ];

  const dsBiosFiles: { fileName: BiosFileName; label: string; hint: string }[] = [
    { fileName: 'bios7.bin', label: t.settings.biosArm7, hint: 'bios7.bin (16 KB)' },
    { fileName: 'bios9.bin', label: t.settings.biosArm9, hint: 'bios9.bin (4 KB)' },
    {
      fileName: 'firmware.bin',
      label: t.settings.dsFirmware,
      hint: 'firmware.bin (256 KB)',
    },
  ];

  const licenses = isAndroid ? t.licenses.android : t.licenses.web;

  useEffect(() => {
    if (open) {
      setActiveTab(initialTab);
    }
  }, [open, initialTab]);

  useEffect(() => {
    if (bodyRef.current) {
      bodyRef.current.scrollTop = 0;
    }
  }, [activeTab, open]);

  const tabBar = (
    <div
      className="segmented-control settings-tabs"
      role="tablist"
      aria-label={t.settings.tabsAria}
    >
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          role="tab"
          className="segmented-option"
          aria-selected={activeTab === tab.id}
          onClick={() => setActiveTab(tab.id)}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );

  return (
    <ModalDialog
      open={open}
      title={t.settings.title}
      className="serom-dialog-fixed"
      headerExtra={tabBar}
      bodyRef={bodyRef}
      onClose={onClose}
    >
      {activeTab === 'style' && (
        <>
          <section className="dialog-section">
            <h2 className="dialog-section-title">{t.settings.appearanceTitle}</h2>

            <div className="dialog-row">
              <div className="dialog-row-label">
                <span className="dialog-row-title">{t.settings.languageTitle}</span>
                <span className="dialog-row-desc">{t.settings.languageDesc}</span>
              </div>
              <div
                className="segmented-control"
                role="group"
                aria-label={t.settings.languageTitle}
              >
                {languageOptions.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    className="segmented-option"
                    aria-pressed={settings.language === opt.value}
                    onClick={() => onChange({ language: opt.value })}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="dialog-row">
              <div className="dialog-row-label">
                <span className="dialog-row-title">{t.settings.themeTitle}</span>
                <span className="dialog-row-desc">{t.settings.themeDesc}</span>
              </div>
              <div
                className="segmented-control"
                role="group"
                aria-label={t.settings.themeTitle}
              >
                {colorSchemes.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    className="segmented-option"
                    aria-pressed={settings.colorScheme === opt.value}
                    onClick={() => onChange({ colorScheme: opt.value })}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="dialog-row">
              <div className="dialog-row-label">
                <span className="dialog-row-title">
                  {t.settings.autoCoversTitle}
                </span>
                <span className="dialog-row-desc">
                  {t.settings.autoCoversDesc}
                </span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.autoFetchCovers}
                aria-label={t.settings.autoCoversAria}
                className="switch-toggle"
                onClick={() =>
                  onChange({ autoFetchCovers: !settings.autoFetchCovers })
                }
              >
                <span className="switch-thumb" />
              </button>
            </div>

            {missingCoversCount > 0 && (
              <div className="dialog-row">
                <div className="dialog-row-label">
                  <span className="dialog-row-title">
                    {t.settings.missingCoversTitle}
                  </span>
                  <span className="dialog-row-desc tabular-nums">
                    {t.settings.missingCoversDesc(missingCoversCount)}
                  </span>
                </div>
                <button
                  type="button"
                  className="mini-action-btn"
                  onClick={() => void onFetchMissingCovers()}
                >
                  {t.settings.searchCoversBtn}
                </button>
              </div>
            )}
          </section>

          <section className="dialog-section">
            <h2 className="dialog-section-title">
              {t.settings.defaultShellTitle}
            </h2>
            <div
              className="shell-swatches-grid"
              role="group"
              aria-label={t.settings.defaultShellTitle}
            >
              {SHELL_THEMES.map((theme) => (
                <button
                  key={theme.id}
                  type="button"
                  className="shell-swatch-btn"
                  aria-pressed={settings.defaultShell === theme.id}
                  onClick={() =>
                    onChange({ defaultShell: theme.id as ShellThemeId })
                  }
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
        </>
      )}

      {activeTab === 'jeu' && (
        <section className="dialog-section">
          <h2 className="dialog-section-title">
            {t.settings.screenAndFeelTitle}
          </h2>

          <div className="dialog-row">
            <div className="dialog-row-label">
              <span className="dialog-row-title">
                {t.settings.screenFilterTitle}
              </span>
              <span className="dialog-row-desc">
                {t.settings.screenFilterDesc}
              </span>
            </div>
            <div
              className="segmented-control"
              role="group"
              aria-label={t.settings.screenFilterTitle}
            >
              {screenFilters.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  className="segmented-option"
                  aria-pressed={settings.screenFilter === opt.value}
                  onClick={() => onChange({ screenFilter: opt.value })}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="dialog-row">
            <div className="dialog-row-label">
              <span className="dialog-row-title">{t.settings.autoSaveTitle}</span>
              <span className="dialog-row-desc">{t.settings.autoSaveDesc}</span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.autoSaveEnabled}
              aria-label={t.settings.autoSaveAria}
              className="switch-toggle"
              onClick={() =>
                onChange({ autoSaveEnabled: !settings.autoSaveEnabled })
              }
            >
              <span className="switch-thumb" />
            </button>
          </div>

          <div className="dialog-row">
            <div className="dialog-row-label">
              <span className="dialog-row-title">{t.settings.hapticsTitle}</span>
              <span className="dialog-row-desc">{t.settings.hapticsDesc}</span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.hapticsEnabled}
              aria-label={t.settings.hapticsAria}
              className="switch-toggle"
              onClick={() =>
                onChange({ hapticsEnabled: !settings.hapticsEnabled })
              }
            >
              <span className="switch-thumb" />
            </button>
          </div>

          <div className="dialog-row">
            <div className="dialog-row-label">
              <span className="dialog-row-title">{t.settings.uiSoundsTitle}</span>
              <span className="dialog-row-desc">{t.settings.uiSoundsDesc}</span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.soundEffectsEnabled}
              aria-label={t.settings.uiSoundsAria}
              className="switch-toggle"
              onClick={() =>
                onChange({ soundEffectsEnabled: !settings.soundEffectsEnabled })
              }
            >
              <span className="switch-thumb" />
            </button>
          </div>
        </section>
      )}

      {activeTab === 'consoles' && (
        <>
          <section className="dialog-section">
            <h2 className="dialog-section-title">
              {t.settings.supportedConsolesTitle(
                isAndroid
                  ? CONSOLE_LIST.length
                  : CONSOLE_LIST.filter((c) => !c.androidOnly).length
              )}
            </h2>
            <p className="dialog-row-desc">
              {t.settings.supportedConsolesDescBefore}
              <strong>.zip</strong> / <strong>.7z</strong>
              {t.settings.supportedConsolesDescAfter}
            </p>
            <div className="supported-consoles-grid">
              {CONSOLE_LIST.map((spec) => (
                <div key={spec.id} className="supported-console-item">
                  <div className="supported-console-head">
                    <span
                      className="game-console-dot"
                      style={{ background: spec.accentColor }}
                      aria-hidden="true"
                    />
                    <strong>{spec.shortName}</strong>
                    {spec.androidOnly && !isAndroid && (
                      <span className="license-badge">Android</span>
                    )}
                    <span className="supported-console-ext">
                      {spec.extensions.join(' ')}
                    </span>
                  </div>
                  <span className="dialog-row-desc">
                    {t.consoles[spec.id].label}
                  </span>
                </div>
              ))}
            </div>
          </section>

          <section className="dialog-section">
            <h2 className="dialog-section-title">
              {t.settings.dsSystemFilesTitle}
            </h2>
            {dsBiosFiles.map((item) => {
              const isPresent = biosStatus[item.fileName];
              return (
                <div key={item.fileName} className="dialog-row">
                  <div className="dialog-row-label">
                    <span className="dialog-row-title">{item.label}</span>
                    <span className="dialog-row-desc">{item.hint}</span>
                  </div>

                  <input
                    ref={(el) => {
                      inputRefs.current[item.fileName] = el;
                    }}
                    type="file"
                    accept=".bin"
                    className="sr-only"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        void onImportBios(item.fileName, file);
                      }
                      e.target.value = '';
                    }}
                  />

                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <button
                      type="button"
                      className="mini-action-btn"
                      onClick={() => inputRefs.current[item.fileName]?.click()}
                    >
                      {isPresent ? (
                        <>
                          <Check size={14} style={{ marginRight: '5px' }} />
                          {t.settings.installed}
                        </>
                      ) : (
                        <>
                          <Upload size={14} style={{ marginRight: '5px' }} />
                          {t.settings.importBtn}
                        </>
                      )}
                    </button>
                    {isPresent && (
                      <button
                        type="button"
                        className="mini-action-btn"
                        aria-label={t.settings.removeBiosAria(item.fileName)}
                        onClick={() => void onDeleteBios(item.fileName)}
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </section>
        </>
      )}

      {activeTab === 'clavier' && (
        <>
          <section className="dialog-section">
            <h2
              className="dialog-section-title"
              style={{ display: 'flex', alignItems: 'center', gap: '7px' }}
            >
              <Gamepad2 size={16} />
              {t.settings.gamepadsTitle}
            </h2>
            <p className="dialog-row-desc">{t.settings.gamepadsDesc}</p>
          </section>

          <section className="dialog-section">
            <h2 className="dialog-section-title">{t.settings.keyboardTitle}</h2>
            <div className="keyboard-grid">
              <div className="keyboard-item">
                <span>{t.settings.kbdDirections}</span>
                <span className="kbd-key">{t.settings.kbdDirectionsKey}</span>
              </div>
              <div className="keyboard-item">
                <span>{t.settings.kbdButtonsAB}</span>
                <span className="kbd-key">X / Z</span>
              </div>
              <div className="keyboard-item">
                <span>{t.settings.kbdButtonsXY}</span>
                <span className="kbd-key">D / C</span>
              </div>
              <div className="keyboard-item">
                <span>{t.settings.kbdShoulders}</span>
                <span className="kbd-key">A / S</span>
              </div>
              <div className="keyboard-item">
                <span>{t.settings.kbdStartSelect}</span>
                <span className="kbd-key">{t.settings.kbdStartSelectKey}</span>
              </div>
              <div className="keyboard-item">
                <span>{t.settings.kbdFastMenu}</span>
                <span className="kbd-key">{t.settings.kbdFastMenuKey}</span>
              </div>
            </div>
          </section>

          <div className="legal-note">
            <strong>{t.settings.privacyNoteStrong}</strong>{' '}
            {t.settings.privacyNoteBody}
          </div>
        </>
      )}

      {activeTab === 'infos' && (
        <>
          <section className="dialog-section">
            <h2 className="dialog-section-title">{t.settings.licensesTitle}</h2>
            <p className="dialog-row-desc">
              {t.settings.activePlatformLabel}{' '}
              <strong>
                {isAndroid ? t.settings.platformAndroid : t.settings.platformWeb}
              </strong>
              . {t.settings.licensesIntro}
            </p>
            <div className="licenses-list">
              {licenses.map((item) => (
                <div key={item.name} className="license-item">
                  <div className="license-item-head">
                    <strong>{item.name}</strong>
                    <span className="license-badge">{item.license}</span>
                  </div>
                  <span className="dialog-row-desc">{item.role}</span>
                </div>
              ))}
            </div>
          </section>

          <div className="legal-note">
            <strong>{t.settings.brandNoteStrong}</strong>{' '}
            {t.settings.brandNoteBody}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px 18px' }}>
              <a
                href={WEBSPELL_PRIVACY_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="privacy-external-link"
              >
                <span>{t.privacyPolicyLabel}</span>
                <ExternalLink size={13} aria-hidden="true" />
              </a>
              <a
                href={ANDROID_SOURCE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="privacy-external-link"
              >
                <span>{t.androidSourceCodeLabel}</span>
                <ExternalLink size={13} aria-hidden="true" />
              </a>
            </div>
          </div>
        </>
      )}
    </ModalDialog>
  );
}
