/**
 * @author Thomas Perrot <thomas.perrot35@gmail.com>
 * @copyright Copyright (c) 2026 Thomas Perrot. All rights reserved.
 * @license GPL-3.0-or-later
 */

import { useEffect, useRef, type CSSProperties } from 'react';
import {
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronRight,
  Cpu,
  ExternalLink,
  Gamepad2,
  HardDrive,
  HelpCircle,
  LifeBuoy,
  Mail,
  Palette,
  Scale,
  Share2,
  Sliders,
  Star,
  Trash2,
  Upload,
} from 'lucide-react';
import { CONSOLE_LIST, SHELL_THEMES } from '../data/shells';
import { useConnectedGamepads } from '../hooks/useConnectedGamepads';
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
const PLAY_STORE_URL =
  'https://play.google.com/store/apps/details?id=com.webspell.serom';
const SUPPORT_MAILTO =
  'mailto:android@webspell.fr?subject=S%C3%A9ROM%20-%20Assistance';

export type SettingsPageId =
  | 'root'
  | 'shells'
  | 'gamepad'
  | 'display'
  | 'consoles'
  | 'saves'
  | 'faq'
  | 'support'
  | 'licenses';

const TESTER_BUTTONS: { index: number; label: string }[] = [
  { index: 0, label: 'A' },
  { index: 1, label: 'B' },
  { index: 2, label: 'X' },
  { index: 3, label: 'Y' },
  { index: 4, label: 'L1' },
  { index: 5, label: 'R1' },
  { index: 6, label: 'L2' },
  { index: 7, label: 'R2' },
  { index: 8, label: 'SEL' },
  { index: 9, label: 'START' },
  { index: 12, label: '↑' },
  { index: 13, label: '↓' },
  { index: 14, label: '←' },
  { index: 15, label: '→' },
];

interface SettingsDialogProps {
  open: boolean;
  page: SettingsPageId;
  onNavigate: (page: SettingsPageId) => void;
  settings: AppSettings;
  biosStatus: BiosStatus;
  missingCoversCount: number;
  onChange: (patch: Partial<AppSettings>) => void;
  onFetchMissingCovers: () => Promise<void>;
  onImportBios: (fileName: BiosFileName, file: File) => Promise<void>;
  onDeleteBios: (fileName: BiosFileName) => Promise<void>;
  onNotify?: (message: string) => void;
  onClose: () => void;
}

export function SettingsDialog({
  open,
  page,
  onNavigate,
  settings,
  biosStatus,
  missingCoversCount,
  onChange,
  onFetchMissingCovers,
  onImportBios,
  onDeleteBios,
  onNotify,
  onClose,
}: SettingsDialogProps) {
  const { t } = useI18n();
  const bodyRef = useRef<HTMLDivElement>(null);
  const inputRefs = useRef<Record<BiosFileName, HTMLInputElement | null>>({
    'bios7.bin': null,
    'bios9.bin': null,
    'firmware.bin': null,
  });

  const isAndroid = isNativeAndroid();
  const { gamepads, count: gamepadCount, pressedButtons, primaryAxes } =
    useConnectedGamepads({ trackLiveInput: open && page === 'gamepad' });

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
    {
      fileName: 'bios7.bin',
      label: t.settings.biosArm7,
      hint: 'bios7.bin (16 KB)',
    },
    {
      fileName: 'bios9.bin',
      label: t.settings.biosArm9,
      hint: 'bios9.bin (4 KB)',
    },
    {
      fileName: 'firmware.bin',
      label: t.settings.dsFirmware,
      hint: 'firmware.bin (256 KB)',
    },
  ];

  const licenses = isAndroid ? t.licenses.android : t.licenses.web;
  const platformConsolesCount = isAndroid
    ? CONSOLE_LIST.length
    : CONSOLE_LIST.filter((c) => !c.androidOnly).length;
  const installedBiosCount = Object.values(biosStatus).filter(Boolean).length;

  const filterSummary =
    settings.screenFilter === 'sharp'
      ? t.settings.filterSharp
      : settings.screenFilter === 'lcd'
        ? t.settings.filterLcd
        : t.settings.filterSoft;

  const pageTitleMap: Record<SettingsPageId, string> = {
    root: t.settings.title,
    shells: t.v110.settingsNav.shellsTouch,
    gamepad: t.v110.settingsNav.gamepad,
    display: t.v110.settingsNav.displayPlay,
    consoles: t.v110.settingsNav.consolesBios,
    saves: t.v110.settingsNav.savesCovers,
    faq: t.v110.settingsNav.guideFaq,
    support: t.v110.settingsNav.support,
    licenses: t.v110.settingsNav.licensesPrivacy,
  };

  useEffect(() => {
    if (bodyRef.current) {
      bodyRef.current.scrollTop = 0;
    }
  }, [page, open]);

  const handleShare = async () => {
    try {
      if (typeof navigator !== 'undefined' && navigator.share) {
        await navigator.share({
          title: 'SéROM',
          text: t.v110.supportScreen.shareText,
          url: 'https://serom.app',
        });
        return;
      }
      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText('https://serom.app');
        onNotify?.(t.v110.supportScreen.shareCopied);
      }
    } catch {
      // Partage annulé par l'utilisateur
    }
  };

  const minimalOpacityPct = Math.round(
    Math.min(0.95, Math.max(0.2, settings.minimalOpacity ?? 0.45)) * 100
  );

  return (
    <ModalDialog
      open={open}
      title={pageTitleMap[page]}
      ariaLabel={pageTitleMap[page]}
      className="fullscreen-sheet-dialog"
      customChrome
      onEscape={() => {
        if (page !== 'root') {
          onNavigate('root');
          return true;
        }
        return false;
      }}
      onClose={onClose}
    >
      {/* Barre supérieure plein écran : Retour Collection ou Retour Réglages */}
      <div className="fullscreen-sheet-topbar">
        <button
          type="button"
          className="fullscreen-sheet-back"
          onClick={() => {
            if (page !== 'root') {
              onNavigate('root');
            } else {
              onClose();
            }
          }}
        >
          <ArrowLeft size={17} />
          <span>
            {page === 'root'
              ? t.library.collectionTitle
              : t.v110.settingsNav.backToSettings}
          </span>
        </button>

        <h1 className="fullscreen-sheet-heading">{pageTitleMap[page]}</h1>

        <span className="settings-topbar-spacer" aria-hidden="true" />
      </div>

      <div
        ref={bodyRef}
        className={`fullscreen-sheet-body ${
          page === 'root' ? 'is-settings-root' : ''
        }`}
      >
        {/* ===== RACINE RÉGLAGES (compacte, tient sur 1 écran mobile sans scroll) ===== */}
        {page === 'root' && (
          <>
            <section className="settings-group">
              <h2 className="settings-group-label">
                {t.v110.settingsGroups.consoleAndControls}
              </h2>
              <div className="settings-group-card">
                <button
                  type="button"
                  className="settings-nav-row"
                  onClick={() => onNavigate('shells')}
                >
                  <span className="settings-nav-icon">
                    <Palette size={17} />
                  </span>
                  <span className="settings-nav-title">
                    {t.v110.settingsNav.shellsTouch}
                  </span>
                  <span className="settings-nav-value">
                    {t.shells[settings.defaultShell]}
                  </span>
                  <ChevronRight size={16} className="settings-nav-chevron" />
                </button>

                <button
                  type="button"
                  className="settings-nav-row"
                  onClick={() => onNavigate('gamepad')}
                >
                  <span className="settings-nav-icon">
                    <Gamepad2 size={17} />
                  </span>
                  <span className="settings-nav-title">
                    {t.v110.settingsNav.gamepad}
                  </span>
                  <span
                    className={`settings-nav-value ${
                      gamepadCount > 0 ? 'is-live' : ''
                    }`}
                  >
                    {gamepadCount > 0 ? gamepads[0].shortName : 'BT / USB'}
                  </span>
                  <ChevronRight size={16} className="settings-nav-chevron" />
                </button>

                <button
                  type="button"
                  className="settings-nav-row"
                  onClick={() => onNavigate('display')}
                >
                  <span className="settings-nav-icon">
                    <Sliders size={17} />
                  </span>
                  <span className="settings-nav-title">
                    {t.v110.settingsNav.displayPlay}
                  </span>
                  <span className="settings-nav-value">{filterSummary}</span>
                  <ChevronRight size={16} className="settings-nav-chevron" />
                </button>
              </div>
            </section>

            <section className="settings-group">
              <h2 className="settings-group-label">
                {t.v110.settingsGroups.systemsAndData}
              </h2>
              <div className="settings-group-card">
                <button
                  type="button"
                  className="settings-nav-row"
                  onClick={() => onNavigate('consoles')}
                >
                  <span className="settings-nav-icon">
                    <Cpu size={17} />
                  </span>
                  <span className="settings-nav-title">
                    {t.v110.settingsNav.consolesBios}
                  </span>
                  <span className="settings-nav-value tabular-nums">
                    {platformConsolesCount}
                    {installedBiosCount > 0
                      ? ` · BIOS ${installedBiosCount}/3`
                      : ''}
                  </span>
                  <ChevronRight size={16} className="settings-nav-chevron" />
                </button>

                <button
                  type="button"
                  className="settings-nav-row"
                  onClick={() => onNavigate('saves')}
                >
                  <span className="settings-nav-icon">
                    <HardDrive size={17} />
                  </span>
                  <span className="settings-nav-title">
                    {t.v110.settingsNav.savesCovers}
                  </span>
                  <span className="settings-nav-value tabular-nums">
                    {missingCoversCount > 0
                      ? `${missingCoversCount}`
                      : settings.autoFetchCovers
                        ? 'Auto'
                        : '—'}
                  </span>
                  <ChevronRight size={16} className="settings-nav-chevron" />
                </button>
              </div>
            </section>

            <section className="settings-group">
              <h2 className="settings-group-label">
                {t.v110.settingsGroups.helpAndAbout}
              </h2>
              <div className="settings-group-card">
                <button
                  type="button"
                  className="settings-nav-row"
                  onClick={() => onNavigate('faq')}
                >
                  <span className="settings-nav-icon">
                    <HelpCircle size={17} />
                  </span>
                  <span className="settings-nav-title">
                    {t.v110.settingsNav.guideFaq}
                  </span>
                  <span className="settings-nav-value tabular-nums">
                    {t.v110.faq.items.length}
                  </span>
                  <ChevronRight size={16} className="settings-nav-chevron" />
                </button>

                <button
                  type="button"
                  className="settings-nav-row"
                  onClick={() => onNavigate('support')}
                >
                  <span className="settings-nav-icon">
                    <LifeBuoy size={17} />
                  </span>
                  <span className="settings-nav-title">
                    {t.v110.settingsNav.support}
                  </span>
                  <span className="settings-nav-value">webspell.fr</span>
                  <ChevronRight size={16} className="settings-nav-chevron" />
                </button>

                <button
                  type="button"
                  className="settings-nav-row"
                  onClick={() => onNavigate('licenses')}
                >
                  <span className="settings-nav-icon">
                    <Scale size={17} />
                  </span>
                  <span className="settings-nav-title">
                    {t.v110.settingsNav.licensesPrivacy}
                  </span>
                  <span className="settings-nav-value">v1.1.0</span>
                  <ChevronRight size={16} className="settings-nav-chevron" />
                </button>
              </div>
            </section>

            <p className="settings-root-footer">
              {t.v110.settingsNav.footerSummary}
            </p>
          </>
        )}

        {/* ===== SOUS-PAGE 1 : COQUES & TACTILE ===== */}
        {page === 'shells' && (
          <>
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

            <section className="settings-detail-card">
              <div className="dialog-row">
                <div className="dialog-row-label">
                  <span className="dialog-row-title">
                    {t.v110.minimal.opacityTitle}
                  </span>
                  <span className="dialog-row-desc">
                    {t.v110.minimal.opacityDesc}
                  </span>
                </div>
                <span className="settings-slider-badge tabular-nums">
                  {minimalOpacityPct}%
                </span>
                <input
                  type="range"
                  min={20}
                  max={95}
                  step={5}
                  value={minimalOpacityPct}
                  aria-label={t.v110.minimal.opacityTitle}
                  className="settings-range-slider"
                  onChange={(e) =>
                    onChange({
                      minimalOpacity: Number(e.target.value) / 100,
                    })
                  }
                />
              </div>

              <div className="dialog-row">
                <div className="dialog-row-label">
                  <span className="dialog-row-title">
                    {t.v110.minimal.snapGridTitle}
                  </span>
                  <span className="dialog-row-desc">
                    {t.v110.minimal.snapGridDesc}
                  </span>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={settings.snapLayoutToGrid}
                  aria-label={t.v110.minimal.snapGridTitle}
                  className="switch-toggle"
                  onClick={() =>
                    onChange({ snapLayoutToGrid: !settings.snapLayoutToGrid })
                  }
                >
                  <span className="switch-thumb" />
                </button>
              </div>

              <div className="dialog-row">
                <div className="dialog-row-label">
                  <span className="dialog-row-title">
                    {t.v110.minimal.hitboxesTitle}
                  </span>
                  <span className="dialog-row-desc">
                    {t.v110.minimal.hitboxesDesc}
                  </span>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={settings.showTouchHitboxes}
                  aria-label={t.v110.minimal.hitboxesTitle}
                  className="switch-toggle"
                  onClick={() =>
                    onChange({ showTouchHitboxes: !settings.showTouchHitboxes })
                  }
                >
                  <span className="switch-thumb" />
                </button>
              </div>
            </section>

            <div className="legal-note">{t.v110.minimal.layoutNote}</div>
          </>
        )}

        {/* ===== SOUS-PAGE 2 : MANETTE & CONTRÔLES ===== */}
        {page === 'gamepad' && (
          <>
            <section
              className={`gamepad-status-card ${
                gamepadCount > 0 ? 'is-connected' : ''
              }`}
            >
              <div className="gamepad-status-icon">
                <Gamepad2 size={22} />
              </div>
              <div className="gamepad-status-body">
                <strong>
                  {gamepadCount > 0
                    ? t.v110.gamepadScreen.connectedTitle(gamepadCount)
                    : t.v110.gamepadScreen.waitingTitle}
                </strong>
                {gamepadCount > 0 ? (
                  <span className="gamepad-status-names">
                    {gamepads.map((g) => g.shortName).join(' · ')}
                  </span>
                ) : (
                  <span className="dialog-row-desc">
                    {t.v110.gamepadScreen.waitingDesc}
                  </span>
                )}
              </div>
            </section>

            <section className="settings-detail-card">
              <div className="dialog-row">
                <div className="dialog-row-label">
                  <span className="dialog-row-title">
                    {t.v110.gamepadScreen.hideTouchTitle}
                  </span>
                  <span className="dialog-row-desc">
                    {t.v110.gamepadScreen.hideTouchDesc}
                  </span>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={settings.hideTouchOnGamepad}
                  aria-label={t.v110.gamepadScreen.hideTouchTitle}
                  className="switch-toggle"
                  onClick={() =>
                    onChange({
                      hideTouchOnGamepad: !settings.hideTouchOnGamepad,
                    })
                  }
                >
                  <span className="switch-thumb" />
                </button>
              </div>
            </section>

            <section className="settings-detail-card">
              <div className="gamepad-tester-head">
                <h2 className="dialog-section-title">
                  {t.v110.gamepadScreen.liveTesterTitle}
                </h2>
                {(pressedButtons.length > 0 ||
                  primaryAxes.x !== 0 ||
                  primaryAxes.y !== 0) && (
                  <span className="gamepad-tester-live-pill">
                    {t.v110.gamepadScreen.pressedLabel}
                  </span>
                )}
              </div>
              <p className="dialog-row-desc">
                {t.v110.gamepadScreen.liveTesterHint}
              </p>
              <div className="gamepad-tester-grid">
                {TESTER_BUTTONS.map((btn) => {
                  const active = pressedButtons.includes(btn.index);
                  return (
                    <span
                      key={btn.index}
                      className={`gamepad-tester-key ${
                        active ? 'is-pressed' : ''
                      }`}
                    >
                      {btn.label}
                    </span>
                  );
                })}
              </div>
            </section>

            <section className="dialog-section">
              <h2 className="dialog-section-title">
                {t.settings.keyboardTitle}
              </h2>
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
                  <span className="kbd-key">
                    {t.settings.kbdStartSelectKey}
                  </span>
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

        {/* ===== SOUS-PAGE 3 : AFFICHAGE & JEU ===== */}
        {page === 'display' && (
          <>
            <section className="settings-detail-card">
              <div className="dialog-row">
                <div className="dialog-row-label">
                  <span className="dialog-row-title">
                    {t.settings.languageTitle}
                  </span>
                  <span className="dialog-row-desc">
                    {t.settings.languageDesc}
                  </span>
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
                  <span className="dialog-row-title">
                    {t.settings.themeTitle}
                  </span>
                  <span className="dialog-row-desc">
                    {t.settings.themeDesc}
                  </span>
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
            </section>

            <section className="settings-detail-card">
              <div className="dialog-row">
                <div className="dialog-row-label">
                  <span className="dialog-row-title">
                    {t.settings.autoSaveTitle}
                  </span>
                  <span className="dialog-row-desc">
                    {t.settings.autoSaveDesc}
                  </span>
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
                  <span className="dialog-row-title">
                    {t.settings.hapticsTitle}
                  </span>
                  <span className="dialog-row-desc">
                    {t.settings.hapticsDesc}
                  </span>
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
                  <span className="dialog-row-title">
                    {t.settings.uiSoundsTitle}
                  </span>
                  <span className="dialog-row-desc">
                    {t.settings.uiSoundsDesc}
                  </span>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={settings.soundEffectsEnabled}
                  aria-label={t.settings.uiSoundsAria}
                  className="switch-toggle"
                  onClick={() =>
                    onChange({
                      soundEffectsEnabled: !settings.soundEffectsEnabled,
                    })
                  }
                >
                  <span className="switch-thumb" />
                </button>
              </div>
            </section>
          </>
        )}

        {/* ===== SOUS-PAGE 4 : CONSOLES & BIOS ===== */}
        {page === 'consoles' && (
          <>
            <section className="dialog-section">
              <h2 className="dialog-section-title">
                {t.settings.supportedConsolesTitle(platformConsolesCount)}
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

            <section className="settings-detail-card">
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

                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                      }}
                    >
                      <button
                        type="button"
                        className="mini-action-btn"
                        onClick={() =>
                          inputRefs.current[item.fileName]?.click()
                        }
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

        {/* ===== SOUS-PAGE 5 : SAUVEGARDES & JAQUETTES ===== */}
        {page === 'saves' && (
          <>
            <section className="settings-detail-card">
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

            <div className="legal-note">
              <strong>{t.v110.savesScreen.autoBackupTitle}</strong>
              <p style={{ marginTop: '4px' }}>
                {t.v110.savesScreen.autoBackupDesc}
              </p>
            </div>
          </>
        )}

        {/* ===== SOUS-PAGE 6 : GUIDE & FAQ (accordéon natif <details>/<summary>) ===== */}
        {page === 'faq' && (
          <section className="dialog-section">
            <h2 className="dialog-section-title">{t.v110.faq.title}</h2>
            <div className="serom-accordion-list">
              {t.v110.faq.items.map((item, idx) => (
                <details
                  key={item.q}
                  className="serom-accordion"
                  open={idx === 0}
                >
                  <summary>
                    <span>{item.q}</span>
                    <ChevronDown
                      size={17}
                      className="serom-accordion-chevron"
                      aria-hidden="true"
                    />
                  </summary>
                  <div className="serom-accordion-panel">{item.a}</div>
                </details>
              ))}
            </div>
          </section>
        )}

        {/* ===== SOUS-PAGE 7 : ASSISTANCE ===== */}
        {page === 'support' && (
          <div className="settings-group-card">
            <a href={SUPPORT_MAILTO} className="settings-action-link">
              <span className="settings-nav-icon">
                <Mail size={17} />
              </span>
              <span className="settings-action-copy">
                <strong>{t.v110.supportScreen.bugTitle}</strong>
                <span>{t.v110.supportScreen.bugDesc}</span>
              </span>
              <ExternalLink size={15} className="settings-nav-chevron" />
            </a>

            <a
              href={PLAY_STORE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="settings-action-link"
            >
              <span className="settings-nav-icon is-gold">
                <Star size={17} />
              </span>
              <span className="settings-action-copy">
                <strong>{t.v110.supportScreen.rateTitle}</strong>
                <span>{t.v110.supportScreen.rateDesc}</span>
              </span>
              <ExternalLink size={15} className="settings-nav-chevron" />
            </a>

            <button
              type="button"
              className="settings-action-link"
              onClick={() => void handleShare()}
            >
              <span className="settings-nav-icon">
                <Share2 size={17} />
              </span>
              <span className="settings-action-copy">
                <strong>{t.v110.supportScreen.shareTitle}</strong>
                <span>{t.v110.supportScreen.shareDesc}</span>
              </span>
              <ChevronRight size={16} className="settings-nav-chevron" />
            </button>
          </div>
        )}

        {/* ===== SOUS-PAGE 8 : LICENCES & CONFIDENTIALITÉ ===== */}
        {page === 'licenses' && (
          <>
            <section className="dialog-section">
              <h2 className="dialog-section-title">
                {t.settings.licensesTitle}
              </h2>
              <p className="dialog-row-desc">
                {t.settings.activePlatformLabel}{' '}
                <strong>
                  {isAndroid
                    ? t.settings.platformAndroid
                    : t.settings.platformWeb}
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
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: '8px 18px',
                  marginTop: '8px',
                }}
              >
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
      </div>
    </ModalDialog>
  );
}
