/**
 * @author Thomas Perrot <thomas.perrot35@gmail.com>
 * @copyright Copyright (c) 2026 Thomas Perrot.
 * @license GPL-3.0-or-later
 */

import { renderToString } from 'react-dom/server';
import { WebGuidePage } from '../components/WebGuidePage';
import { WebLandingPage } from '../components/WebLandingPage';
import { WebSkinsHubPage } from '../components/WebSkinsHubPage';
import { GUIDE_UI_LABELS, getWebGuide } from '../data/webGuides';
import { I18nProvider } from '../i18n';
import { getLandingCatalog } from '../i18n/landing';
import type { ResolvedLanguage } from '../types/serom';
import {
  SITE_ORIGIN,
  buildWebRoutePath,
  getWebRouteSeo,
  type WebGuideSlug,
  type WebRouteSeoMeta,
  type WebViewMode,
} from '../utils/webRoutes';

export interface PrerenderPayload {
  meta: WebRouteSeoMeta;
  bodyHtml: string;
  faqItems: { question: string; answer: string }[];
  article?: {
    headline: string;
    dateModified: string;
    breadcrumbs: { name: string; item: string }[];
  };
}

const noop = () => undefined;

/**
 * Génère le HTML statique exact de chaque page Web SéROM (vitrine, skins,
 * 3 guides SEO FR/EN et émulateur en ligne) au moment du build Vite,
 * sans aucun navigateur headless requis.
 */
export function renderWebRouteForSeo(
  view: WebViewMode,
  lang: ResolvedLanguage,
  guideSlug?: WebGuideSlug
): PrerenderPayload {
  const meta = getWebRouteSeo(view, lang, guideSlug);
  const landingCatalog = getLandingCatalog(lang);

  if (view === 'landing') {
    const bodyHtml = renderToString(
      <I18nProvider language={lang}>
        <WebLandingPage
          colorScheme="dark"
          language={lang}
          onChangeColorScheme={noop}
          onChangeLanguage={noop}
          onOpenWebEmulator={noop}
          onOpenSkinsHub={noop}
          onOpenGuide={noop}
        />
      </I18nProvider>
    );
    return {
      meta,
      bodyHtml,
      faqItems: landingCatalog.faqItems,
    };
  }

  if (view === 'skins') {
    const bodyHtml = renderToString(
      <I18nProvider language={lang}>
        <WebSkinsHubPage
          colorScheme="dark"
          language={lang}
          onChangeColorScheme={noop}
          onChangeLanguage={noop}
          onNavigateLanding={noop}
          onOpenWebEmulator={noop}
        />
      </I18nProvider>
    );
    return {
      meta,
      bodyHtml,
      faqItems: [],
    };
  }

  if (view === 'guide') {
    const slug: WebGuideSlug = guideSlug ?? 'consoles';
    const guide = getWebGuide(slug, lang);
    const ui = GUIDE_UI_LABELS[lang];
    const homeUrl = `${SITE_ORIGIN}${buildWebRoutePath('landing', lang)}`;
    const bodyHtml = renderToString(
      <I18nProvider language={lang}>
        <WebGuidePage
          slug={slug}
          colorScheme="dark"
          language={lang}
          onChangeColorScheme={noop}
          onChangeLanguage={noop}
          onNavigateLanding={noop}
          onOpenWebEmulator={noop}
          onOpenSkinsHub={noop}
          onOpenGuide={noop}
        />
      </I18nProvider>
    );
    return {
      meta,
      bodyHtml,
      faqItems: guide.faqItems,
      article: {
        headline: guide.title,
        dateModified: `${guide.updatedAt}-01`,
        breadcrumbs: [
          { name: ui.homeLabel, item: homeUrl },
          { name: ui.guidesLabel, item: `${homeUrl}#guides` },
          { name: guide.title, item: meta.canonical },
        ],
      },
    };
  }

  // Pour /play et /en/play, l'émulateur Web s'initialise côté client (IndexedDB + WASM) ;
  // on fournit un contenu sémantique minimal propre en attendant le montage React.
  const playHeading =
    lang === 'en'
      ? 'SeROM Online Retro Emulator'
      : 'Émulateur rétro en ligne SéROM';
  const playBody =
    lang === 'en'
      ? 'Load your own 8-bit and 16-bit cartridges (.gba, .gbc, .gb, .nds, .sfc, .nes, .md, .gg, .zip, .7z) or try 2 free homebrews and community .seromskin shells locally in your browser with zero ads.'
      : 'Importez vos propres cartouches 8 et 16 bits (.gba, .gbc, .gb, .nds, .sfc, .nes, .md, .gg, .zip, .7z) ou essayez nos 2 démos libres et les skins .seromskin localement dans votre navigateur, sans pub.';

  return {
    meta,
    bodyHtml: `<main class="sr-only"><h1>${playHeading}</h1><p>${playBody}</p></main>`,
    faqItems: [],
  };
}
