/**
 * @author Thomas Perrot <thomas.perrot35@gmail.com>
 * @copyright Copyright (c) 2026 Thomas Perrot.
 * @license GPL-3.0-or-later
 */

import type { ResolvedLanguage } from '../types/serom';

export type WebViewMode = 'landing' | 'emulator';

export interface WebRouteState {
  view: WebViewMode;
  lang: ResolvedLanguage;
}

export interface WebRouteSeoMeta {
  lang: ResolvedLanguage;
  title: string;
  description: string;
  canonical: string;
  ogTitle: string;
  ogDescription: string;
  ogImage: string;
  ogImageAlt: string;
  ogLocale: string;
  ogLocaleAlternate: string;
  altFr: string;
  altEn: string;
}

export const SITE_ORIGIN = 'https://serom.app';

/**
 * Décode l'URL Web courante vers la vue (`landing` | `emulator`) et la langue canonique (`fr` | `en`).
 * Routes canoniques : `/`, `/en`, `/play`, `/en/play`.
 */
export function parseWebRoute(
  pathname: string,
  search = ''
): WebRouteState {
  const normalized = pathname.toLowerCase().replace(/\.html$/i, '') || '/';
  const isEn =
    normalized === '/en' ||
    normalized === '/en/' ||
    normalized.startsWith('/en/');
  const stripped = isEn
    ? normalized.slice(3) || '/'
    : normalized;
  const params = new URLSearchParams(search);
  const isPlay =
    stripped === '/play' ||
    stripped.startsWith('/play/') ||
    stripped === '/app' ||
    stripped.startsWith('/app/') ||
    params.get('mode') === 'play';

  return {
    view: isPlay ? 'emulator' : 'landing',
    lang: isEn ? 'en' : 'fr',
  };
}

/** Construit le chemin canonique sans slash final (sauf `/`). */
export function buildWebRoutePath(
  view: WebViewMode,
  lang: ResolvedLanguage
): string {
  if (lang === 'en') {
    return view === 'emulator' ? '/en/play' : '/en';
  }
  return view === 'emulator' ? '/play' : '/';
}

export function getWebRouteSeo(
  view: WebViewMode,
  lang: ResolvedLanguage
): WebRouteSeoMeta {
  if (view === 'landing' && lang === 'en') {
    return {
      lang: 'en',
      title: 'SeROM — 9 Retro Consoles at Native 60fps on Android & Web',
      description:
        'SeROM (SéROM): free, ad-free, 100% offline Android retro emulator for 9 consoles from 8-bit to Nintendo 64 at native 60fps. 7 shells including Minimal, landscape mode, free .cht cheats and GPLv3 open source.',
      canonical: `${SITE_ORIGIN}/en`,
      ogTitle: 'SeROM — 9 Retro Consoles at Native 60fps on Android & Web',
      ogDescription:
        'Turn your Android phone into a neo-retro handheld: 9 consoles up to N64 at native 60fps offline, 7 shells including Minimal, landscape mode and free cheats. Zero ads, open source.',
      ogImage: `${SITE_ORIGIN}/media/poster-en.jpg`,
      ogImageAlt: 'SeROM (SéROM) — Multi-console 60fps retro emulator for Android',
      ogLocale: 'en_US',
      ogLocaleAlternate: 'fr_FR',
      altFr: `${SITE_ORIGIN}/`,
      altEn: `${SITE_ORIGIN}/en`,
    };
  }

  if (view === 'emulator' && lang === 'en') {
    return {
      lang: 'en',
      title: 'SeROM Online Emulator — Play 8-bit & 16-bit Cartridges in Browser',
      description:
        'Try SeROM directly in your browser with your own 8-bit and 16-bit cartridges (.gba, .gbc, .gb, .nds, .snes, .nes, .md, .gg, .zip, .7z). 100% local, zero ads, no account.',
      canonical: `${SITE_ORIGIN}/en/play`,
      ogTitle: 'SeROM Online Emulator — Lightweight Browser Mode',
      ogDescription:
        'Test SeROM shells and play your own 8-bit and 16-bit backups directly in the browser, 100% locally with zero ads.',
      ogImage: `${SITE_ORIGIN}/media/poster-en.jpg`,
      ogImageAlt: 'SeROM online retro emulator in browser',
      ogLocale: 'en_US',
      ogLocaleAlternate: 'fr_FR',
      altFr: `${SITE_ORIGIN}/play`,
      altEn: `${SITE_ORIGIN}/en/play`,
    };
  }

  if (view === 'emulator') {
    return {
      lang: 'fr',
      title: 'Émulateur en ligne SéROM — Jouer à vos cartouches 8 & 16 bits sur navigateur',
      description:
        'Essayez SéROM (SeROM) directement dans votre navigateur sur vos propres fichiers 8 et 16 bits (.gba, .gbc, .gb, .nds, .sfc, .nes, .md, .gg, .zip, .7z). 100 % local, sans pub, sans compte.',
      canonical: `${SITE_ORIGIN}/play`,
      ogTitle: 'Émulateur en ligne SéROM — Version navigateur légère',
      ogDescription:
        'Testez les coques SéROM et lancez vos cartouches 8 et 16 bits directement dans le navigateur, 100 % local et sans pub.',
      ogImage: `${SITE_ORIGIN}/og-serom.jpg`,
      ogImageAlt: 'Émulateur en ligne SéROM sur navigateur',
      ogLocale: 'fr_FR',
      ogLocaleAlternate: 'en_US',
      altFr: `${SITE_ORIGIN}/play`,
      altEn: `${SITE_ORIGIN}/en/play`,
    };
  }

  return {
    lang: 'fr',
    title: 'SéROM — 9 consoles rétro en 60 ips natif sur Android & Web',
    description:
      'SéROM (SeROM) : émulateur Android rétro multi-consoles (9 systèmes du 8 bits à la Nintendo 64) en 60 ips natifs hors-ligne, 7 coques dont Minimale, mode paysage, codes de triche .cht gratuits, open source GPLv3, sans pub.',
    canonical: `${SITE_ORIGIN}/`,
    ogTitle: 'SéROM — 9 consoles rétro en 60 ips natif sur Android & Web',
    ogDescription:
      "Transformez votre smartphone Android en console rétro néo-moderne : 9 systèmes jusqu'à la N64 en 60 ips hors-ligne, 7 coques dont Minimale, mode paysage et codes de triche gratuits. Sans pub, open source.",
    ogImage: `${SITE_ORIGIN}/og-serom.jpg`,
    ogImageAlt: 'SéROM (SeROM) — Console rétro multi-systèmes 60 ips sur Android',
    ogLocale: 'fr_FR',
    ogLocaleAlternate: 'en_US',
    altFr: `${SITE_ORIGIN}/`,
    altEn: `${SITE_ORIGIN}/en`,
  };
}

/** Met à jour les balises <title>, description, canonical et hreflang lors de la navigation SPA Web. */
export function syncWebDocumentSeo(
  view: WebViewMode,
  lang: ResolvedLanguage
): void {
  if (typeof document === 'undefined') return;
  const meta = getWebRouteSeo(view, lang);
  document.title = meta.title;
  document.documentElement.lang = meta.lang;

  const desc = document.querySelector<HTMLMetaElement>('meta[name="description"]');
  if (desc) desc.content = meta.description;

  const canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (canonical) canonical.href = meta.canonical;

  const altFr = document.querySelector<HTMLLinkElement>(
    'link[rel="alternate"][hreflang="fr"]'
  );
  if (altFr) altFr.href = meta.altFr;

  const altEn = document.querySelector<HTMLLinkElement>(
    'link[rel="alternate"][hreflang="en"]'
  );
  if (altEn) altEn.href = meta.altEn;

  const altDefault = document.querySelector<HTMLLinkElement>(
    'link[rel="alternate"][hreflang="x-default"]'
  );
  if (altDefault) altDefault.href = meta.altFr;
}
