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
  type PointerEvent as ReactPointerEvent,
} from 'react';
import {
  ArrowRight,
  Code2,
  ExternalLink,
  Globe,
  Menu,
  Moon,
  Play,
  Smartphone,
  Sun,
  X,
} from 'lucide-react';
import {
  ANDROID_SOURCE_URL,
  GOOGLE_PLAY_URL,
  WEBSPELL_LEGAL_URL,
  WEBSPELL_PRIVACY_URL,
} from '../data/links';
import { SHELL_THEMES } from '../data/shells';
import { useI18n } from '../i18n';
import { useLandingI18n } from '../i18n/landing';
import type {
  AppLanguage,
  ColorSchemePreference,
  ShellThemeId,
} from '../types/serom';
import {
  buildWebRoutePath,
  type WebGuideSlug,
} from '../utils/webRoutes';
import { BrandLogo } from './BrandLogo';
import { GooglePlayGlyph } from './GooglePlayGlyph';

export {
  ANDROID_SOURCE_URL,
  GOOGLE_PLAY_URL,
  WEBSPELL_LEGAL_URL,
  WEBSPELL_PRIVACY_URL,
};

type PreviewConsoleMode = 'n64' | 'ds';
type LandscapePreviewId = 'psp' | 'ps1' | 'n64' | 'gba' | 'ds';

const LANDSCAPE_SCREEN_SRC: Record<LandscapePreviewId, string> = {
  psp: '/media/screens/landscape-psp.webp',
  ps1: '/media/screens/landscape-ps1.webp',
  n64: '/media/screens/landscape-n64.webp',
  gba: '/media/screens/landscape-gba-minimal.webp',
  ds: '/media/screens/landscape-ds.webp',
};

interface WebLandingPageProps {
  colorScheme: ColorSchemePreference;
  language: AppLanguage;
  onChangeColorScheme: (scheme: ColorSchemePreference) => void;
  onChangeLanguage: (language: AppLanguage) => void;
  onOpenWebEmulator: () => void;
  onOpenSkinsHub?: () => void;
  onOpenGuide?: (slug: WebGuideSlug) => void;
}

function PreviewArrowGlyph({ dir }: { dir: 'up' | 'right' | 'down' | 'left' }) {
  const rotation =
    dir === 'up' ? 0 : dir === 'right' ? 90 : dir === 'down' ? 180 : 270;
  return (
    <svg
      className="landing-c-arrow"
      viewBox="0 0 20 20"
      aria-hidden="true"
      style={{ transform: `rotate(${rotation}deg)` }}
    >
      <path
        d="M10 3L17.4 15.6H2.6L10 3Z"
        fill="currentColor"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * Page de garde Web SéROM : présente l'application Android native (9 consoles,
 * 60 ips ARM64, N64 3D, 7 coques dont Minimale, codes .cht, open source GPLv3)
 * dans l'identité visuelle exacte de l'émulateur, explique honnêtement les limites
 * du navigateur et donne accès à l'émulateur Web léger.
 */
export function WebLandingPage({
  colorScheme,
  language,
  onChangeColorScheme,
  onChangeLanguage,
  onOpenWebEmulator,
  onOpenSkinsHub,
  onOpenGuide,
}: WebLandingPageProps) {
  const { t, lang } = useI18n();
  const landing = useLandingI18n();
  const [previewShell, setPreviewShell] = useState<ShellThemeId>('obsidienne');
  const [previewMode, setPreviewMode] = useState<PreviewConsoleMode>('n64');
  const [landscapePreview, setLandscapePreview] =
    useState<LandscapePreviewId>('psp');
  const [scrolled, setScrolled] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [stickOffset, setStickOffset] = useState<{ x: number; y: number }>({
    x: 0,
    y: 0,
  });
  const [stickActive, setStickActive] = useState(false);
  const [pressedKey, setPressedKey] = useState<string | null>(null);
  const [videoPlaying, setVideoPlaying] = useState(false);
  const stickRef = useRef<HTMLDivElement>(null);
  const stickPointerRef = useRef<number | null>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setVideoPlaying(false);
  }, [lang]);

  useEffect(() => {
    const syncScroll = () => {
      setScrolled(window.scrollY > 10);
    };
    syncScroll();
    window.addEventListener('scroll', syncScroll, { passive: true });

    const sentinel = sentinelRef.current;
    let observer: IntersectionObserver | null = null;
    if (sentinel && typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(
        (entries) => {
          setScrolled(!entries[0].isIntersecting || window.scrollY > 10);
        },
        { threshold: 0 }
      );
      observer.observe(sentinel);
    }

    return () => {
      window.removeEventListener('scroll', syncScroll);
      observer?.disconnect();
    };
  }, []);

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

  const updateStickFromPoint = (clientX: number, clientY: number) => {
    const el = stickRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    let dx = clientX - (rect.left + rect.width / 2);
    let dy = clientY - (rect.top + rect.height / 2);
    const maxTravel = 24;
    const dist = Math.hypot(dx, dy);
    if (dist > maxTravel) {
      dx = (dx / dist) * maxTravel;
      dy = (dy / dist) * maxTravel;
    }
    setStickOffset({ x: dx, y: dy });
  };

  const handleStickDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    stickPointerRef.current = e.pointerId;
    setStickActive(true);
    updateStickFromPoint(e.clientX, e.clientY);
  };

  const handleStickMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (stickPointerRef.current !== e.pointerId) return;
    e.preventDefault();
    updateStickFromPoint(e.clientX, e.clientY);
  };

  const handleStickUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (stickPointerRef.current !== e.pointerId) return;
    stickPointerRef.current = null;
    setStickActive(false);
    setStickOffset({ x: 0, y: 0 });
  };

  const activeShellObj =
    SHELL_THEMES.find((s) => s.id === previewShell) ?? SHELL_THEMES[5];

  const horizonShiftX = (stickOffset.x / 24) * 14;
  const horizonShiftY = (stickOffset.y / 24) * 8;

  const tableLabelVars = {
    '--col-label-android': `"${landing.compareColAndroid}"`,
    '--col-label-web': `"${landing.compareColWeb}"`,
  } as CSSProperties;

  return (
    <div className="landing-page">
      <div ref={sentinelRef} className="landing-scroll-sentinel" aria-hidden="true" />

      <header className={`landing-header ${scrolled ? 'is-scrolled' : ''}`}>
        <div className="landing-header-inner">
          <a href="#top" className="landing-brand" aria-label="SéROM">
            <BrandLogo />
          </a>

          <nav className="landing-nav" aria-label={landing.navAria}>
            <ul className="landing-nav-links">
              <li>
                <a href="#apercu">{landing.navScreens}</a>
              </li>
              <li>
                <a href="#consoles">{landing.navConsoles}</a>
              </li>
              <li>
                <a
                  href={lang === 'en' ? '/en/skins' : '/skins'}
                  onClick={(e) => {
                    if (onOpenSkinsHub) {
                      e.preventDefault();
                      onOpenSkinsHub();
                    }
                  }}
                >
                  {landing.navSkins}
                </a>
              </li>
              <li>
                <a href="#comparatif">{landing.navCompare}</a>
              </li>
              <li>
                <a href="#guides">{landing.navGuides}</a>
              </li>
              <li>
                <a href="#faq">{landing.navFaq}</a>
              </li>
            </ul>

            <div className="landing-nav-actions">
              <a
                href={lang === 'fr' ? '/en' : '/'}
                hrefLang={lang === 'fr' ? 'en' : 'fr'}
                className="landing-icon-btn"
                onClick={(e) => {
                  e.preventDefault();
                  handleToggleLang();
                }}
                aria-label={lang === 'fr' ? 'Switch to English' : 'Passer en français'}
                title={lang === 'fr' ? 'English' : 'Français'}
              >
                <Globe size={16} />
                <span>{lang.toUpperCase()}</span>
              </a>

              <button
                type="button"
                className="landing-icon-btn"
                onClick={handleToggleTheme}
                aria-label={isDarkActive ? t.settings.themeLight : t.settings.themeDark}
              >
                {isDarkActive ? <Sun size={16} /> : <Moon size={16} />}
              </button>

              <button
                type="button"
                className="landing-nav-web-btn"
                onClick={onOpenWebEmulator}
              >
                <Play size={14} fill="currentColor" />
                <span>{landing.navOpenWeb}</span>
              </button>

              <button
                type="button"
                className="landing-mobile-menu-btn"
                aria-expanded={mobileNavOpen}
                aria-controls="landing-mobile-drawer"
                aria-label={landing.menuButtonLabel}
                onClick={() => setMobileNavOpen((prev) => !prev)}
              >
                {mobileNavOpen ? <X size={18} /> : <Menu size={18} />}
              </button>
            </div>
          </nav>
        </div>

        {mobileNavOpen && (
          <div id="landing-mobile-drawer" className="landing-mobile-drawer">
            <a href="#apercu" onClick={() => setMobileNavOpen(false)}>
              {landing.navScreens}
            </a>
            <a href="#consoles" onClick={() => setMobileNavOpen(false)}>
              {landing.navConsoles}
            </a>
            <a
              href={lang === 'en' ? '/en/skins' : '/skins'}
              onClick={(e) => {
                setMobileNavOpen(false);
                if (onOpenSkinsHub) {
                  e.preventDefault();
                  onOpenSkinsHub();
                }
              }}
            >
              {landing.navSkins}
            </a>
            <a href="#comparatif" onClick={() => setMobileNavOpen(false)}>
              {landing.navCompare}
            </a>
            <a href="#guides" onClick={() => setMobileNavOpen(false)}>
              {landing.navGuides}
            </a>
            <a href="#faq" onClick={() => setMobileNavOpen(false)}>
              {landing.navFaq}
            </a>
            <a
              href={ANDROID_SOURCE_URL}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setMobileNavOpen(false)}
            >
              {landing.footerOpenSource}
            </a>
            <a
              href={WEBSPELL_PRIVACY_URL}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setMobileNavOpen(false)}
            >
              {landing.navPrivacy}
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
              <span>{landing.navOpenWeb}</span>
            </button>
          </div>
        )}
      </header>

      <main id="top" className="landing-main">
        {/* Hero monumental centré + scène console interactive SéROM */}
        <section className="landing-hero">
          <div className="landing-hero-copy">
            <h1 className="landing-hero-title">{landing.heroTitle}</h1>
            <p className="landing-hero-subtitle">{landing.heroSubtitle}</p>

            <div className="landing-hero-actions">
              {GOOGLE_PLAY_URL ? (
                <a
                  href={GOOGLE_PLAY_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="landing-cta-primary"
                >
                  <GooglePlayGlyph size={18} />
                  <span>{landing.ctaAndroidReady}</span>
                </a>
              ) : (
                <a href="#comparatif" className="landing-cta-primary">
                  <Smartphone size={18} />
                  <span>{landing.ctaAndroidComing}</span>
                </a>
              )}

              <button
                type="button"
                className="landing-cta-secondary"
                onClick={onOpenWebEmulator}
              >
                <span>{landing.ctaTryWeb}</span>
                <ArrowRight size={16} />
              </button>
            </div>

            <p className="landing-trust-line">
              <span>{landing.trustBadgeOffline}</span>
              <span className="landing-trust-sep" aria-hidden="true">·</span>
              <span>{landing.trustBadgeNoAds}</span>
              <span className="landing-trust-sep" aria-hidden="true">·</span>
              <a
                href={ANDROID_SOURCE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="landing-trust-link"
              >
                <Code2 size={13} aria-hidden="true" />
                <span>{landing.footerOpenSource}</span>
                <ExternalLink size={11} aria-hidden="true" />
              </a>
            </p>
          </div>

          {/* Scène interactive reproduisant la vraie coque SéROM */}
          <div className="landing-stage">
            <div className="landing-stage-controls">
              <div
                className="landing-mode-segmented"
                role="tablist"
                aria-label={landing.navConsoles}
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={previewMode === 'n64'}
                  className="landing-mode-tab"
                  onClick={() => setPreviewMode('n64')}
                >
                  {landing.stageModeN64}
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={previewMode === 'ds'}
                  className="landing-mode-tab"
                  onClick={() => setPreviewMode('ds')}
                >
                  {landing.stageModeDs}
                </button>
              </div>

              <div
                className="landing-shell-picker"
                role="radiogroup"
                aria-label={landing.stageShellAria}
              >
                {SHELL_THEMES.map((theme) => {
                  const selected = theme.id === previewShell;
                  return (
                    <button
                      key={theme.id}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      aria-label={t.shells[theme.id]}
                      title={t.shells[theme.id]}
                      className={`landing-shell-swatch ${selected ? 'is-selected' : ''}`}
                      onClick={() => setPreviewShell(theme.id)}
                    >
                      <span
                        className="landing-shell-dot"
                        style={{
                          background: theme.swatchPrimary,
                          boxShadow: `inset 0 0 0 2px ${theme.swatchAccent}`,
                        }}
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="landing-device-stage">
              <div
                className={`landing-phone-frame ${activeShellObj.cssClass} ${
                  previewMode === 'ds' ? 'is-ds-preview' : 'is-n64-preview'
                }`}
              >
                {previewMode === 'n64' ? (
                  <>
                    <div className="landing-bezel">
                      <div className="landing-screen-43">
                        <svg
                          className="landing-retro-scene"
                          viewBox="0 0 320 240"
                          aria-hidden="true"
                        >
                          <defs>
                            <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="0%" stopColor="#091321" />
                              <stop offset="65%" stopColor="#12273f" />
                              <stop offset="100%" stopColor="#1b3a4a" />
                            </linearGradient>
                            <linearGradient id="groundGrad" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="0%" stopColor="#0e2a2c" />
                              <stop offset="100%" stopColor="#071117" />
                            </linearGradient>
                          </defs>
                          <rect width="320" height="145" fill="url(#skyGrad)" />
                          <rect y="145" width="320" height="95" fill="url(#groundGrad)" />
                          <circle
                            cx={236 - horizonShiftX * 0.6}
                            cy={62 - horizonShiftY * 0.4}
                            r="24"
                            fill="#c7ff2b"
                            opacity="0.88"
                          />
                          <polygon
                            points={`${10 - horizonShiftX},145 ${78 - horizonShiftX},88 ${146 - horizonShiftX},145`}
                            fill="#163042"
                          />
                          <polygon
                            points={`${110 - horizonShiftX * 1.2},145 ${192 - horizonShiftX * 1.2},74 ${274 - horizonShiftX * 1.2},145`}
                            fill="#1d3f50"
                          />
                          <g
                            stroke="#00d2b4"
                            strokeOpacity="0.4"
                            strokeWidth="1"
                          >
                            <line x1="0" y1="158" x2="320" y2="158" />
                            <line x1="0" y1="176" x2="320" y2="176" />
                            <line x1="0" y1="202" x2="320" y2="202" />
                            <line x1={160 - horizonShiftX * 1.5} y1="145" x2="20" y2="240" />
                            <line x1={160 - horizonShiftX * 1.5} y1="145" x2="105" y2="240" />
                            <line x1={160 - horizonShiftX * 1.5} y1="145" x2="215" y2="240" />
                            <line x1={160 - horizonShiftX * 1.5} y1="145" x2="300" y2="240" />
                          </g>
                          <g
                            transform={`translate(${160 + horizonShiftX * 1.6}, ${166 + horizonShiftY * 1.2})`}
                          >
                            <polygon
                              points="0,-16 14,10 0,4 -14,10"
                              fill="#c7ff2b"
                              stroke="#0b1318"
                              strokeWidth="2"
                            />
                          </g>
                        </svg>
                        <span className="landing-screen-hud">60 FPS · GLES 3</span>
                      </div>
                      <span className="landing-bezel-caption">
                        {t.consoles.n64.bezelCaption}
                      </span>
                    </div>

                    <div className="landing-n64-shoulders">
                      <button
                        type="button"
                        className={`landing-sh-btn is-l ${pressedKey === 'L' ? 'is-pressed' : ''}`}
                        onPointerDown={() => setPressedKey('L')}
                        onPointerUp={() => setPressedKey(null)}
                        onPointerLeave={() => setPressedKey(null)}
                      >
                        L
                      </button>
                      <button
                        type="button"
                        className={`landing-sh-btn is-r ${pressedKey === 'R' ? 'is-pressed' : ''}`}
                        onPointerDown={() => setPressedKey('R')}
                        onPointerUp={() => setPressedKey(null)}
                        onPointerLeave={() => setPressedKey(null)}
                      >
                        R
                      </button>
                    </div>

                    <div className="landing-n64-deck">
                      <div className="landing-n64-col">
                        <div
                          ref={stickRef}
                          className={`landing-stick-well ${stickActive ? 'is-active' : ''}`}
                          onPointerDown={handleStickDown}
                          onPointerMove={handleStickMove}
                          onPointerUp={handleStickUp}
                          onPointerCancel={handleStickUp}
                          aria-label={t.player.analogStickAria}
                        >
                          <span className="landing-stick-track" aria-hidden="true" />
                          <span className="landing-stick-tick is-n" aria-hidden="true" />
                          <span className="landing-stick-tick is-s" aria-hidden="true" />
                          <span className="landing-stick-tick is-w" aria-hidden="true" />
                          <span className="landing-stick-tick is-e" aria-hidden="true" />
                          <div
                            className={`landing-stick-knob ${stickActive ? 'is-active' : ''}`}
                            style={{
                              transform: `translate(${stickOffset.x.toFixed(1)}px, ${stickOffset.y.toFixed(1)}px)`,
                            }}
                          >
                            <span className="landing-stick-dish">
                              <span className="landing-stick-dot" />
                            </span>
                          </div>
                        </div>

                        <div className="landing-dpad" aria-hidden="true">
                          <span className="landing-dpad-arm is-v" />
                          <span className="landing-dpad-arm is-h" />
                          <span className="landing-dpad-center" />
                        </div>
                      </div>

                      <div className="landing-n64-mid">
                        <span className="landing-mid-menu" aria-hidden="true">
                          <Menu size={11} />
                        </span>
                        <span className="landing-mid-start" aria-hidden="true" />
                      </div>

                      <div className="landing-n64-col">
                        <div className="landing-zba-cluster">
                          <button
                            type="button"
                            className={`landing-neon-btn is-z ${pressedKey === 'Z' ? 'is-pressed' : ''}`}
                            onPointerDown={() => setPressedKey('Z')}
                            onPointerUp={() => setPressedKey(null)}
                            onPointerLeave={() => setPressedKey(null)}
                          >
                            Z
                          </button>
                          <button
                            type="button"
                            className={`landing-neon-btn is-b ${pressedKey === 'B' ? 'is-pressed' : ''}`}
                            onPointerDown={() => setPressedKey('B')}
                            onPointerUp={() => setPressedKey(null)}
                            onPointerLeave={() => setPressedKey(null)}
                          >
                            B
                          </button>
                          <button
                            type="button"
                            className={`landing-neon-btn is-a ${pressedKey === 'A' ? 'is-pressed' : ''}`}
                            onPointerDown={() => setPressedKey('A')}
                            onPointerUp={() => setPressedKey(null)}
                            onPointerLeave={() => setPressedKey(null)}
                          >
                            A
                          </button>
                        </div>

                        <div className="landing-c-cluster">
                          {(['up', 'down', 'left', 'right'] as const).map((dir) => (
                            <button
                              key={dir}
                              type="button"
                              className={`landing-c-btn is-${dir} ${
                                pressedKey === `C-${dir}` ? 'is-pressed' : ''
                              }`}
                              aria-label={`C ${dir}`}
                              onPointerDown={() => setPressedKey(`C-${dir}`)}
                              onPointerUp={() => setPressedKey(null)}
                              onPointerLeave={() => setPressedKey(null)}
                            >
                              <PreviewArrowGlyph dir={dir} />
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="landing-ds-screens">
                      <div className="landing-ds-pane">
                        <svg
                          className="landing-retro-scene"
                          viewBox="0 0 256 192"
                          aria-hidden="true"
                        >
                          <rect width="256" height="192" fill="#0d1726" />
                          <rect x="20" y="24" width="216" height="92" rx="8" fill="#13253a" />
                          <circle cx="128" cy="70" r="22" fill="#00d2b4" opacity="0.25" />
                          <polygon points="128,46 146,84 110,84" fill="#c7ff2b" />
                          <rect x="38" y="134" width="180" height="10" rx="5" fill="#1e354f" />
                          <rect x="38" y="134" width="124" height="10" rx="5" fill="#00d2b4" />
                        </svg>
                      </div>
                      <div className="landing-ds-pane is-touch">
                        <svg
                          className="landing-retro-scene"
                          viewBox="0 0 256 192"
                          aria-hidden="true"
                        >
                          <rect width="256" height="192" fill="#0a121e" />
                          <g fill="#16273c" stroke="#00d2b4" strokeOpacity="0.35">
                            <rect x="24" y="26" width="96" height="60" rx="10" />
                            <rect x="136" y="26" width="96" height="60" rx="10" />
                            <rect x="24" y="102" width="96" height="60" rx="10" />
                            <rect x="136" y="102" width="96" height="60" rx="10" />
                          </g>
                          <circle cx="72" cy="56" r="12" fill="#c7ff2b" opacity="0.85" />
                        </svg>
                      </div>
                    </div>

                    <div className="landing-n64-shoulders">
                      <span className="landing-sh-btn is-l">L</span>
                      <span className="landing-sh-btn is-r">R</span>
                    </div>

                    <div className="landing-ds-controls">
                      <div className="landing-dpad is-large" aria-hidden="true">
                        <span className="landing-dpad-arm is-v" />
                        <span className="landing-dpad-arm is-h" />
                        <span className="landing-dpad-center" />
                      </div>
                      <div className="landing-diamond" aria-hidden="true">
                        <span className="landing-dia-btn is-x">X</span>
                        <span className="landing-dia-btn is-y">Y</span>
                        <span className="landing-dia-btn is-a">A</span>
                        <span className="landing-dia-btn is-b">B</span>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>

            <p className="landing-stage-caption">
              {landing.stageHint} ({t.shells[previewShell]}) · {landing.stagePlayNote}
            </p>
          </div>
        </section>

        {/* Section 2 : Vidéo de démonstration 60 ips auto-hébergée (zéro traceur) */}
        <section id="demo" className="landing-section landing-demo-section">
          <div className="landing-section-head landing-demo-head">
            <h2 className="landing-section-title">{landing.demoTitle}</h2>
            <p className="landing-section-copy">{landing.demoSubtitle}</p>
          </div>

          <div className="landing-demo-frame">
            {videoPlaying ? (
              <video
                key={lang}
                className="landing-demo-video"
                src={lang === 'fr' ? '/media/promo-fr.mp4' : '/media/promo-en.mp4'}
                poster={lang === 'fr' ? '/og-serom.jpg' : '/media/poster-en.jpg'}
                controls
                autoPlay
                playsInline
                preload="metadata"
              />
            ) : (
              <button
                type="button"
                className="landing-demo-poster-btn"
                aria-label={landing.demoPlayAria}
                onClick={() => setVideoPlaying(true)}
              >
                <img
                  src={lang === 'fr' ? '/og-serom.jpg' : '/media/poster-en.jpg'}
                  alt={landing.demoTitle}
                  className="landing-demo-poster-img"
                  loading="lazy"
                  width={1200}
                  height={630}
                />
                <span className="landing-demo-scrim" aria-hidden="true" />
                <span className="landing-demo-play" aria-hidden="true">
                  <Play size={28} fill="currentColor" />
                </span>
                <span className="landing-demo-badge">{landing.demoBadge}</span>
              </button>
            )}
          </div>

          <p className="landing-demo-caption">{landing.demoCaption}</p>
        </section>

        {/* Section 2b : Galerie réelle Android (mode paysage interactif + 4 écrans UI) */}
        <section id="apercu" className="landing-section landing-section-tinted">
          <div className="landing-section-head">
            <h2 className="landing-section-title">{landing.screensTitle}</h2>
            <p className="landing-section-copy">{landing.screensIntro}</p>
          </div>

          {(() => {
            const activeLandscape =
              landing.screensLandscapeItems.find(
                (item) => item.id === landscapePreview
              ) ?? landing.screensLandscapeItems[0];

            return (
              <div className="landing-landscape-showcase">
                <div className="landing-landscape-bar">
                  <h3 className="landing-landscape-heading">
                    {landing.screensLandscapeHeading}
                  </h3>
                  <div
                    className="landing-mode-segmented landing-landscape-tabs"
                    role="tablist"
                    aria-label={landing.screensLandscapeTabsAria}
                  >
                    {landing.screensLandscapeItems.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        role="tab"
                        aria-selected={landscapePreview === item.id}
                        className="landing-mode-tab"
                        onClick={() => setLandscapePreview(item.id)}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                </div>

                <figure className="landing-landscape-figure">
                  <div className="landing-landscape-bezel">
                    <img
                      src={LANDSCAPE_SCREEN_SRC[activeLandscape.id]}
                      alt={activeLandscape.alt}
                      className="landing-landscape-img"
                      loading="lazy"
                      decoding="async"
                      width={1280}
                      height={610}
                    />
                  </div>
                  <figcaption className="landing-landscape-caption">
                    {activeLandscape.caption}
                  </figcaption>
                </figure>
              </div>
            );
          })()}

          <div className="landing-screens-grid">
            {landing.screensPortraitItems.map((item) => (
              <figure key={item.id} className="landing-screen-card">
                <div className="landing-screen-frame">
                  <img
                    src={`/media/screens/${item.id}-${lang}.webp`}
                    alt={item.alt}
                    className="landing-screen-img"
                    loading="lazy"
                    decoding="async"
                    width={480}
                    height={1044}
                  />
                </div>
                <figcaption className="landing-screen-meta">
                  <strong className="landing-screen-title">{item.title}</strong>
                  <span className="landing-screen-caption">{item.caption}</span>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>

        {/* Section 3 : 9 consoles en grille architecturale */}
        <section id="consoles" className="landing-section">
          <div className="landing-section-head">
            <h2 className="landing-section-title">{landing.consolesTitle}</h2>
            <p className="landing-section-copy">{landing.consolesIntro}</p>
          </div>

          <div className="landing-consoles-grid">
            {landing.consoleItems.map((item) => (
              <article key={item.code} className="landing-console-row">
                <div className="landing-console-head">
                  <span className="landing-console-code">{item.code}</span>
                  <h3 className="landing-console-name">{item.name}</h3>
                </div>
                <p className="landing-console-detail">{item.detail}</p>
                {item.androidOnly && (
                  <p className="landing-console-note">
                    {landing.consolesAndroidOnlyNote}
                  </p>
                )}
              </article>
            ))}
          </div>
        </section>

        {/* Section 3 : Points forts éditoriaux */}
        <section className="landing-section landing-section-tinted">
          <div className="landing-section-head">
            <h2 className="landing-section-title">{landing.featuresTitle}</h2>
          </div>

          <div className="landing-features-grid">
            {landing.features.map((feat) => (
              <div key={feat.title} className="landing-feature-item">
                <h3 className="landing-feature-title">{feat.title}</h3>
                <p className="landing-feature-body">{feat.body}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Section 4 : Comparatif honnête Android vs Web (responsive-table sémantique) */}
        <section id="comparatif" className="landing-section">
          <div className="landing-section-head">
            <h2 className="landing-section-title">{landing.compareTitle}</h2>
            <p className="landing-section-copy">{landing.compareIntro}</p>
          </div>

          <div
            tabIndex={0}
            role="region"
            aria-labelledby="serom-compare-caption"
            className="landing-table-wrapper"
          >
            <table className="landing-compare-table" style={tableLabelVars}>
              <caption id="serom-compare-caption" className="sr-only">
                {landing.compareCaption}
              </caption>
              <thead>
                <tr>
                  <th scope="col">{landing.compareColCriterion}</th>
                  <th scope="col" className="is-android-col">
                    {landing.compareColAndroid}
                  </th>
                  <th scope="col">{landing.compareColWeb}</th>
                </tr>
              </thead>
              <tbody>
                {landing.compareRows.map((row) => (
                  <tr key={row.criterion}>
                    <th scope="row">{row.criterion}</th>
                    <td className="is-android-cell">{row.android}</td>
                    <td className="is-web-cell">{row.web}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Section 4a : Guides pratiques SEO (3 pages dédiées FR/EN) */}
        <section
          id="guides"
          className="landing-section"
          aria-labelledby="landing-guides-heading"
        >
          <div className="landing-section-head">
            <h2 id="landing-guides-heading" className="landing-section-title">
              {landing.guidesTitle}
            </h2>
            <p className="landing-section-copy">{landing.guidesIntro}</p>
          </div>

          <div className="landing-guides-grid">
            {landing.guidesItems.map((item) => {
              const href = buildWebRoutePath('guide', lang, item.slug);
              return (
                <a
                  key={item.slug}
                  href={href}
                  className="landing-guide-card"
                  onClick={(e) => {
                    if (onOpenGuide) {
                      e.preventDefault();
                      onOpenGuide(item.slug);
                    }
                  }}
                >
                  <div className="landing-guide-card-top">
                    <span className="landing-guide-tag">{item.tag}</span>
                    <h3 className="landing-guide-title">{item.title}</h3>
                    <p className="landing-guide-summary">{item.summary}</p>
                  </div>
                  <span className="landing-guide-cta">
                    <span>{landing.guidesReadMore}</span>
                    <ArrowRight size={15} aria-hidden="true" />
                  </span>
                </a>
              );
            })}
          </div>
        </section>

        {/* Section 4b : FAQ courte en accordéon natif (details/summary accessible) */}
        <section
          id="faq"
          className="landing-section landing-section-tinted landing-faq-section"
          aria-labelledby="landing-faq-heading"
        >
          <div className="landing-section-head">
            <h2 id="landing-faq-heading" className="landing-section-title">
              {landing.faqTitle}
            </h2>
            <p className="landing-section-copy">{landing.faqIntro}</p>
          </div>

          <div className="landing-faq-list">
            {landing.faqItems.map((item) => (
              <details key={item.question} className="landing-faq-item">
                <summary className="landing-faq-summary">
                  <span>{item.question}</span>
                </summary>
                <div className="landing-faq-answer">
                  <p>{item.answer}</p>
                </div>
              </details>
            ))}
          </div>
        </section>

        {/* Section 5 : Appel à l'action final */}
        <section className="landing-section landing-closing">
          <h2 className="landing-section-title">{landing.closingTitle}</h2>
          <p className="landing-section-copy">{landing.closingBody}</p>
          <div className="landing-closing-actions">
            {GOOGLE_PLAY_URL && (
              <a
                href={GOOGLE_PLAY_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="landing-cta-primary"
              >
                <GooglePlayGlyph size={18} />
                <span>{landing.ctaAndroidReady}</span>
              </a>
            )}
            <button
              type="button"
              className={
                GOOGLE_PLAY_URL ? 'landing-cta-secondary' : 'landing-cta-primary'
              }
              onClick={onOpenWebEmulator}
            >
              <Play size={16} fill="currentColor" />
              <span>{landing.closingWebLink}</span>
            </button>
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
            <button
              type="button"
              className="landing-footer-link"
              onClick={onOpenWebEmulator}
            >
              {landing.footerWebApp}
            </button>
            <a
              href={lang === 'en' ? '/en/skins' : '/skins'}
              className="landing-footer-link"
              onClick={(e) => {
                if (onOpenSkinsHub) {
                  e.preventDefault();
                  onOpenSkinsHub();
                }
              }}
            >
              {landing.navSkins}
            </a>
            <a href="#guides" className="landing-footer-link">
              {landing.footerGuides}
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
