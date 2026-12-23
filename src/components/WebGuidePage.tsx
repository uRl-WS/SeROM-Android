/**
 * @author Thomas Perrot <thomas.perrot35@gmail.com>
 * @copyright Copyright (c) 2026 Thomas Perrot.
 * @license GPL-3.0-or-later
 */

import {
  ArrowLeft,
  ArrowRight,
  ExternalLink,
  Globe,
  Moon,
  Palette,
  Play,
  Sun,
} from 'lucide-react';
import {
  ANDROID_SOURCE_URL,
  GOOGLE_PLAY_URL,
  WEBSPELL_LEGAL_URL,
  WEBSPELL_PRIVACY_URL,
} from '../data/links';
import {
  GUIDE_UI_LABELS,
  getAllWebGuides,
  getWebGuide,
} from '../data/webGuides';
import { useI18n } from '../i18n';
import { useLandingI18n } from '../i18n/landing';
import type { AppLanguage, ColorSchemePreference } from '../types/serom';
import {
  buildWebRoutePath,
  type WebGuideSlug,
} from '../utils/webRoutes';
import { BrandLogo } from './BrandLogo';
import { GooglePlayGlyph } from './GooglePlayGlyph';

interface WebGuidePageProps {
  slug: WebGuideSlug;
  colorScheme: ColorSchemePreference;
  language: AppLanguage;
  onChangeColorScheme: (scheme: ColorSchemePreference) => void;
  onChangeLanguage: (language: AppLanguage) => void;
  onNavigateLanding: () => void;
  onOpenWebEmulator: () => void;
  onOpenSkinsHub: () => void;
  onOpenGuide: (slug: WebGuideSlug) => void;
}

/**
 * Page éditoriale SEO dédiée (`/guides/*` et `/en/guides/*`), pré-rendue en HTML
 * statique SSG au moment du build Vite et 100 % exclue du bundle Android.
 */
export function WebGuidePage({
  slug,
  colorScheme,
  language,
  onChangeColorScheme,
  onChangeLanguage,
  onNavigateLanding,
  onOpenWebEmulator,
  onOpenSkinsHub,
  onOpenGuide,
}: WebGuidePageProps) {
  const { t, lang } = useI18n();
  const landing = useLandingI18n();
  const ui = GUIDE_UI_LABELS[lang];
  const guide = getWebGuide(slug, lang);
  const otherGuides = getAllWebGuides(lang).filter((g) => g.slug !== slug);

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

  const homeHref = buildWebRoutePath('landing', lang);
  const skinsHref = buildWebRoutePath('skins', lang);
  const altLangHref = buildWebRoutePath('guide', lang === 'fr' ? 'en' : 'fr', slug);

  return (
    <div className="guide-page">
      <header className="landing-header is-scrolled">
        <div className="landing-header-inner">
          <a
            href={homeHref}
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
                  href={homeHref}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigateLanding();
                  }}
                >
                  {ui.homeLabel}
                </a>
              </li>
              <li>
                <a
                  href={skinsHref}
                  onClick={(e) => {
                    e.preventDefault();
                    onOpenSkinsHub();
                  }}
                >
                  {landing.navSkins}
                </a>
              </li>
              <li>
                <a
                  href={ANDROID_SOURCE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  GitHub
                </a>
              </li>
            </ul>

            <div className="landing-nav-actions">
              <a
                href={altLangHref}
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
                <span>{ui.webPlayCta}</span>
              </button>
            </div>
          </nav>
        </div>
      </header>

      <main className="guide-main">
        <nav className="guide-breadcrumb" aria-label="Breadcrumb">
          <ol>
            <li>
              <a
                href={homeHref}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigateLanding();
                }}
              >
                {ui.homeLabel}
              </a>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <a
                href={`${homeHref}#guides`}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigateLanding();
                }}
              >
                {ui.guidesLabel}
              </a>
            </li>
            <li aria-hidden="true">/</li>
            <li aria-current="page">{guide.title}</li>
          </ol>
        </nav>

        <article>
          <header className="guide-hero">
            <div className="guide-meta-row">
              <span className="guide-badge">{guide.badge}</span>
              <span>{guide.readingTime}</span>
              <span aria-hidden="true">·</span>
              <span>
                {ui.updatedPrefix} {guide.updatedAt}
              </span>
            </div>
            <h1 className="guide-title">{guide.title}</h1>
            <p className="guide-lead">{guide.lead}</p>
          </header>

          <nav className="guide-toc" aria-label={guide.tocLabel}>
            <p className="guide-toc-title">{guide.tocLabel}</p>
            <ul>
              {guide.sections.map((section) => (
                <li key={section.id}>
                  <a href={`#${section.id}`}>{section.heading}</a>
                </li>
              ))}
              <li>
                <a href="#guide-faq">{guide.faqHeading}</a>
              </li>
            </ul>
          </nav>

          <div className="guide-article-body">
            {guide.sections.map((section) => (
              <section
                key={section.id}
                id={section.id}
                className="guide-section"
              >
                <h2>{section.heading}</h2>

                {section.paragraphs.map((p, idx) => (
                  <p key={idx}>{p}</p>
                ))}

                {section.bullets && section.bullets.length > 0 && (
                  <ul className="guide-bullets">
                    {section.bullets.map((b, idx) => (
                      <li key={idx}>{b}</li>
                    ))}
                  </ul>
                )}

                {section.codeBlock && (
                  <div className="guide-code-wrap">
                    {section.codeTitle && (
                      <div className="guide-code-title">{section.codeTitle}</div>
                    )}
                    <pre className="guide-code-pre">
                      <code>{section.codeBlock}</code>
                    </pre>
                  </div>
                )}

                {section.table && (
                  <div
                    className="guide-table-scroll"
                    tabIndex={0}
                    role="region"
                    aria-label={section.table.caption}
                  >
                    <table className="guide-table">
                      <caption>{section.table.caption}</caption>
                      <thead>
                        <tr>
                          {section.table.headers.map((head) => (
                            <th key={head} scope="col">
                              {head}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {section.table.rows.map((row, rIdx) => (
                          <tr key={rIdx}>
                            <th scope="row">{row[0]}</th>
                            {row.slice(1).map((cell, cIdx) => (
                              <td key={cIdx}>{cell}</td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {section.callout && (
                  <aside
                    className={`guide-callout is-${section.callout.kind}`}
                    aria-label={section.callout.title}
                  >
                    <strong>{section.callout.title}</strong>
                    <p>{section.callout.body}</p>
                  </aside>
                )}
              </section>
            ))}

            <section
              id="guide-faq"
              className="guide-faq-section"
              aria-labelledby="guide-faq-heading"
            >
              <h2 id="guide-faq-heading">{guide.faqHeading}</h2>
              {guide.faqItems.map((item) => (
                <details key={item.question} className="guide-faq-item">
                  <summary>{item.question}</summary>
                  <div className="guide-faq-answer">
                    <p>{item.answer}</p>
                  </div>
                </details>
              ))}
            </section>
          </div>
        </article>

        <section className="guide-cta-box" aria-labelledby="guide-cta-heading">
          <h2 id="guide-cta-heading">{guide.ctaTitle}</h2>
          <p>{guide.ctaBody}</p>
          <div className="guide-cta-actions">
            {GOOGLE_PLAY_URL && (
              <a
                href={GOOGLE_PLAY_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="landing-cta-primary"
              >
                <GooglePlayGlyph size={18} />
                <span>{ui.googlePlayCta}</span>
              </a>
            )}
            <a
              href={skinsHref}
              className="landing-cta-secondary"
              onClick={(e) => {
                e.preventDefault();
                onOpenSkinsHub();
              }}
            >
              <Palette size={16} />
              <span>{ui.skinsCta}</span>
            </a>
            <button
              type="button"
              className="landing-cta-secondary"
              onClick={onOpenWebEmulator}
            >
              <Play size={15} fill="currentColor" />
              <span>{ui.webPlayCta}</span>
            </button>
          </div>
        </section>

        <section
          className="guide-related-section"
          aria-labelledby="guide-related-heading"
        >
          <h2 id="guide-related-heading">{guide.relatedHeading}</h2>
          <div className="guide-related-grid">
            {otherGuides.map((other) => {
              const href = buildWebRoutePath('guide', lang, other.slug);
              return (
                <a
                  key={other.slug}
                  href={href}
                  className="landing-guide-card"
                  onClick={(e) => {
                    e.preventDefault();
                    onOpenGuide(other.slug);
                  }}
                >
                  <div className="landing-guide-card-top">
                    <span className="landing-guide-tag">{other.badge}</span>
                    <h3 className="landing-guide-title">{other.title}</h3>
                    <p className="landing-guide-summary">{other.lead}</p>
                  </div>
                  <span className="landing-guide-cta">
                    <span>{ui.readGuide}</span>
                    <ArrowRight size={15} aria-hidden="true" />
                  </span>
                </a>
              );
            })}
          </div>
          <div>
            <a
              href={homeHref}
              className="landing-guide-cta"
              onClick={(e) => {
                e.preventDefault();
                onNavigateLanding();
              }}
            >
              <ArrowLeft size={15} aria-hidden="true" />
              <span>{ui.backToHome}</span>
            </a>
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
              href={homeHref}
              className="landing-footer-link"
              onClick={(e) => {
                e.preventDefault();
                onNavigateLanding();
              }}
            >
              {ui.homeLabel}
            </a>
            <a
              href={skinsHref}
              className="landing-footer-link"
              onClick={(e) => {
                e.preventDefault();
                onOpenSkinsHub();
              }}
            >
              {landing.navSkins}
            </a>
            <button
              type="button"
              className="landing-footer-link"
              onClick={onOpenWebEmulator}
            >
              {landing.footerWebApp}
            </button>
            <a
              href={ANDROID_SOURCE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="landing-footer-link"
            >
              <span>{ui.openSourceLabel}</span>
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
