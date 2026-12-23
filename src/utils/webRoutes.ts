/**
 * @author Thomas Perrot <thomas.perrot35@gmail.com>
 * @copyright Copyright (c) 2026 Thomas Perrot.
 * @license GPL-3.0-or-later
 */

import type { ResolvedLanguage } from '../types/serom';

export type WebGuideSlug = 'consoles' | 'saves-ps1' | 'cheats-skins-gamepad';

export type WebViewMode = 'landing' | 'emulator' | 'skins' | 'guide';

export interface WebRouteState {
  view: WebViewMode;
  lang: ResolvedLanguage;
  guideSlug?: WebGuideSlug;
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
  ogType?: 'website' | 'article';
}

export const SITE_ORIGIN = 'https://serom.app';

export const WEB_GUIDE_PATHS: Record<
  WebGuideSlug,
  { fr: string; en: string }
> = {
  consoles: {
    fr: '/guides/emulateur-ps1-psp-n64-android',
    en: '/en/guides/ps1-psp-n64-android-emulator',
  },
  'saves-ps1': {
    fr: '/guides/sauvegardes-multi-cd-sbi-ps1',
    en: '/en/guides/saves-multi-disc-sbi-ps1',
  },
  'cheats-skins-gamepad': {
    fr: '/guides/codes-triche-skins-manettes',
    en: '/en/guides/cheats-skins-controllers',
  },
};

export const ALL_WEB_GUIDE_SLUGS: WebGuideSlug[] = [
  'consoles',
  'saves-ps1',
  'cheats-skins-gamepad',
];

function matchGuidePath(
  normalizedPath: string
): { slug: WebGuideSlug; lang: ResolvedLanguage } | null {
  const clean = normalizedPath.replace(/\/+$/, '') || '/';
  for (const slug of ALL_WEB_GUIDE_SLUGS) {
    const pair = WEB_GUIDE_PATHS[slug];
    if (clean === pair.fr) return { slug, lang: 'fr' };
    if (clean === pair.en) return { slug, lang: 'en' };
  }
  return null;
}

/**
 * Décode l'URL Web courante vers la vue (`landing` | `emulator` | `skins` | `guide`),
 * le slug de guide éventuel et la langue canonique (`fr` | `en`).
 */
export function parseWebRoute(
  pathname: string,
  search = ''
): WebRouteState {
  const normalized = pathname.toLowerCase().replace(/\.html$/i, '') || '/';

  const matchedGuide = matchGuidePath(normalized);
  if (matchedGuide) {
    return {
      view: 'guide',
      lang: matchedGuide.lang,
      guideSlug: matchedGuide.slug,
    };
  }

  const isEn =
    normalized === '/en' ||
    normalized === '/en/' ||
    normalized.startsWith('/en/');
  const stripped = isEn ? normalized.slice(3) || '/' : normalized;
  const params = new URLSearchParams(search);
  const isPlay =
    stripped === '/play' ||
    stripped.startsWith('/play/') ||
    stripped === '/app' ||
    stripped.startsWith('/app/') ||
    params.get('mode') === 'play';
  const isSkins =
    stripped === '/skins' || stripped.startsWith('/skins/');

  return {
    view: isPlay ? 'emulator' : isSkins ? 'skins' : 'landing',
    lang: isEn ? 'en' : 'fr',
  };
}

/** Construit le chemin canonique sans slash final (sauf `/`). */
export function buildWebRoutePath(
  view: WebViewMode,
  lang: ResolvedLanguage,
  guideSlug?: WebGuideSlug
): string {
  if (view === 'guide') {
    const slug: WebGuideSlug = guideSlug ?? 'consoles';
    return WEB_GUIDE_PATHS[slug][lang];
  }
  if (lang === 'en') {
    if (view === 'emulator') return '/en/play';
    if (view === 'skins') return '/en/skins';
    return '/en';
  }
  if (view === 'emulator') return '/play';
  if (view === 'skins') return '/skins';
  return '/';
}

function getGuideRouteSeo(
  slug: WebGuideSlug,
  lang: ResolvedLanguage
): WebRouteSeoMeta {
  const pair = WEB_GUIDE_PATHS[slug];
  const altFr = `${SITE_ORIGIN}${pair.fr}`;
  const altEn = `${SITE_ORIGIN}${pair.en}`;
  const canonical = lang === 'en' ? altEn : altFr;
  const ogImage =
    lang === 'en'
      ? `${SITE_ORIGIN}/media/poster-en.jpg`
      : `${SITE_ORIGIN}/og-serom.jpg`;

  if (slug === 'consoles') {
    if (lang === 'en') {
      return {
        lang: 'en',
        title:
          'Ad-Free PS1, PSP, N64, DS & GBA Emulator for Android — SeROM Guide',
        description:
          'Complete guide to all 11 retro consoles supported by SeROM on Android (PSP, PS1, N64, DS, GBA, GBC, GB, SNES, NES, MD, GG): recommended formats, zero-copy SAF folder, GPU shaders and landscape play.',
        canonical,
        ogTitle: 'Ad-Free PS1, PSP, N64, DS & GBA Emulator for Android — SeROM',
        ogDescription:
          'All 11 consoles at native 60fps offline on Android: supported disc & cartridge formats, zero-copy SAF ROM folder, CRT/LCD shaders and zero ads.',
        ogImage,
        ogImageAlt: 'SeROM 11-console Android retro emulator guide',
        ogLocale: 'en_US',
        ogLocaleAlternate: 'fr_FR',
        altFr,
        altEn,
        ogType: 'article',
      };
    }
    return {
      lang: 'fr',
      title:
        'Émulateur PS1, PSP, N64, DS & GBA Android sans pub — Guide SéROM',
      description:
        'Guide complet des 11 consoles rétro prises en charge par SéROM sur Android (PSP, PS1, N64, DS, GBA, GBC, GB, SNES, NES, MD, GG) : formats recommandés, dossier SAF sans copie, shaders GPU et mode paysage.',
      canonical,
      ogTitle: 'Émulateur PS1, PSP, N64, DS & GBA Android sans pub — SéROM',
      ogDescription:
        'Les 11 consoles en 60 ips natifs hors-ligne sur Android : formats disque et cartouche, dossier ROM SAF sans duplication, shaders CRT/LCD et zéro pub.',
      ogImage,
      ogImageAlt: 'Guide des 11 consoles rétro Android sur SéROM',
      ogLocale: 'fr_FR',
      ogLocaleAlternate: 'en_US',
      altFr,
      altEn,
      ogType: 'article',
    };
  }

  if (slug === 'saves-ps1') {
    if (lang === 'en') {
      return {
        lang: 'en',
        title:
          'PS1 .sbi LibCrypt, Multi-Disc .m3u & .sav / PSP Saves Guide — SeROM',
        description:
          'Step-by-step guide to fixing PAL PS1 black screens with .sbi files, building multi-disc .m3u playlists, using lossless .chd images and exporting .sav, .dsv and PSP Memory Stick saves on Android.',
        canonical,
        ogTitle: 'PS1 .sbi, Multi-Disc .m3u & Universal .sav Saves Guide — SeROM',
        ogDescription:
          'Fix European PS1 LibCrypt black screens (.sbi), swap discs with .m3u, save space with .chd and back up all your .sav / PSP saves cleanly.',
        ogImage,
        ogImageAlt: 'SeROM guide for .sav saves, multi-disc .m3u and PS1 .sbi files',
        ogLocale: 'en_US',
        ogLocaleAlternate: 'fr_FR',
        altFr,
        altEn,
        ogType: 'article',
      };
    }
    return {
      lang: 'fr',
      title:
        'Guide sauvegardes .sav, multi-CD .m3u & fichiers .sbi PS1 — SéROM',
      description:
        'Résoudre les écrans noirs PS1 PAL LibCrypt avec un fichier .sbi, créer une playlist multi-CD .m3u, préférer le format .chd et exporter vos sauvegardes .sav, .srm, .dsv et Memory Stick PSP sur Android.',
      canonical,
      ogTitle: 'Guide sauvegardes .sav, multi-CD .m3u & fichiers .sbi PS1 — SéROM',
      ogDescription:
        'Tout comprendre sur les fichiers .sbi LibCrypt PS1, le changement de disque .m3u, le format .chd et l’export/import de vos sauvegardes universelles.',
      ogImage,
      ogImageAlt: 'Guide SéROM sauvegardes .sav, multi-CD .m3u et .sbi PS1',
      ogLocale: 'fr_FR',
      ogLocaleAlternate: 'en_US',
      altFr,
      altEn,
      ogType: 'article',
    };
  }

  // cheats-skins-gamepad
  if (lang === 'en') {
    return {
      lang: 'en',
      title:
        'Free .cht Cheats, .deltaskin / .seromskin Skins & Bluetooth Gamepads — SeROM',
      description:
        'Learn how to enable free .cht cheat codes, import or build .deltaskin / .manicskin / .seromskin shells (including dual-screen DS) and remap Bluetooth or USB gamepads with bonus shortcuts on SeROM Android.',
      canonical,
      ogTitle: 'Free .cht Cheats, Custom Skins & Bluetooth Gamepads — SeROM Guide',
      ogDescription:
        'Import .cht codes with zero paywall, customize your console with .seromskin/.deltaskin skins and remap Xbox, PlayStation or Switch controllers.',
      ogImage,
      ogImageAlt: 'SeROM guide for free .cht cheats, custom skins and Bluetooth controllers',
      ogLocale: 'en_US',
      ogLocaleAlternate: 'fr_FR',
      altFr,
      altEn,
      ogType: 'article',
    };
  }
  return {
    lang: 'fr',
    title:
      'Guide codes de triche .cht gratuits, skins .deltaskin & manettes Bluetooth — SéROM',
    description:
      'Comment activer vos codes de triche .cht gratuits sans paywall, importer ou créer des skins .deltaskin / .manicskin / .seromskin (dont DS double écran) et remapper vos manettes Bluetooth ou USB sur SéROM Android.',
    canonical,
    ogTitle: 'Codes .cht gratuits, skins personnalisés & manettes Bluetooth — SéROM',
    ogDescription:
      'Importez des fichiers .cht gratuitement, personnalisez vos coques .deltaskin/.seromskin et configurez vos manettes Xbox, PlayStation ou Switch.',
    ogImage,
    ogImageAlt: 'Guide SéROM codes de triche .cht, skins personnalisés et manettes Bluetooth',
    ogLocale: 'fr_FR',
    ogLocaleAlternate: 'en_US',
    altFr,
    altEn,
    ogType: 'article',
  };
}

export function getWebRouteSeo(
  view: WebViewMode,
  lang: ResolvedLanguage,
  guideSlug?: WebGuideSlug
): WebRouteSeoMeta {
  if (view === 'guide') {
    return getGuideRouteSeo(guideSlug ?? 'consoles', lang);
  }

  if (view === 'landing' && lang === 'en') {
    return {
      lang: 'en',
      title:
        'SeROM — 11 Retro Consoles (PS1, PSP, N64, DS, GBA…) at 60fps on Android & Web',
      description:
        'SeROM (SéROM): free, ad-free, 100% offline Android retro emulator for 11 consoles from 8-bit to PS1, PSP and Nintendo 64 at native 60fps. Zero-copy SAF ROM folder, .seromskin/.deltaskin skins, controller remapping, free .cht cheats and GPLv3 open source.',
      canonical: `${SITE_ORIGIN}/en`,
      ogTitle:
        'SeROM — 11 Retro Consoles (PS1, PSP, N64, DS, GBA…) at 60fps on Android',
      ogDescription:
        'Turn your Android phone into a neo-retro handheld: 11 consoles up to PS1, PSP & N64 at native 60fps offline, zero-copy ROM folder, custom skins, remappable controllers and free cheats. Zero ads, open source.',
      ogImage: `${SITE_ORIGIN}/media/poster-en.jpg`,
      ogImageAlt: 'SeROM (SéROM) — 11-console 60fps retro emulator for Android',
      ogLocale: 'en_US',
      ogLocaleAlternate: 'fr_FR',
      altFr: `${SITE_ORIGIN}/`,
      altEn: `${SITE_ORIGIN}/en`,
      ogType: 'website',
    };
  }

  if (view === 'skins' && lang === 'en') {
    return {
      lang: 'en',
      title:
        'SeROM Skins Gallery & Studio — Create, Download & Test .seromskin Shells',
      description:
        'Browse free community skins for SeROM Android or design your own custom .seromskin shell directly in the browser for all 11 consoles (PSP, PS1, N64, DS, GBA, GBC, SNES…). Test 8/16-bit skins live on serom.app/play.',
      canonical: `${SITE_ORIGIN}/en/skins`,
      ogTitle: 'SeROM Skins Gallery & Visual Studio (.seromskin)',
      ogDescription:
        'Download community shells, design your own portrait & landscape .seromskin in minutes and test 8/16-bit skins live right in your browser. Free, local and open source.',
      ogImage: `${SITE_ORIGIN}/media/poster-en.jpg`,
      ogImageAlt: 'SeROM Community Skins Gallery and Visual .seromskin Studio',
      ogLocale: 'en_US',
      ogLocaleAlternate: 'fr_FR',
      altFr: `${SITE_ORIGIN}/skins`,
      altEn: `${SITE_ORIGIN}/en/skins`,
      ogType: 'website',
    };
  }

  if (view === 'skins') {
    return {
      lang: 'fr',
      title:
        'Skins SéROM — Galerie communautaire & Studio de création .seromskin',
      description:
        'Téléchargez des skins communautaires gratuits pour SéROM Android ou créez votre propre coque .seromskin directement dans le navigateur pour les 11 consoles (PSP, PS1, N64, DS, GBA, GBC, SNES…). Testez les skins 8/16 bits en direct sur serom.app/play.',
      canonical: `${SITE_ORIGIN}/skins`,
      ogTitle: 'Galerie & Studio de skins SéROM (.seromskin)',
      ogDescription:
        'Découvrez les coques de la communauté, générez votre propre skin portrait & paysage .seromskin et testez vos skins 8/16 bits en direct dans le navigateur. Gratuit et local.',
      ogImage: `${SITE_ORIGIN}/og-serom.jpg`,
      ogImageAlt: 'Galerie communautaire et Studio visuel de skins SéROM',
      ogLocale: 'fr_FR',
      ogLocaleAlternate: 'en_US',
      altFr: `${SITE_ORIGIN}/skins`,
      altEn: `${SITE_ORIGIN}/en/skins`,
      ogType: 'website',
    };
  }

  if (view === 'emulator' && lang === 'en') {
    return {
      lang: 'en',
      title:
        'SeROM Online Emulator — Play 8-bit & 16-bit Cartridges & Test Skins in Browser',
      description:
        'Try SeROM directly in your browser with 2 free homebrew demos or your own 8-bit and 16-bit cartridges (.gba, .gbc, .gb, .nds, .sfc, .nes, .md, .gg, .zip, .7z), plus live .seromskin skin testing. 100% local, zero ads.',
      canonical: `${SITE_ORIGIN}/en/play`,
      ogTitle: 'SeROM Online Emulator — Lightweight Browser Mode',
      ogDescription:
        'Test SeROM shells, community .seromskin skins and free homebrews directly in the browser, 100% locally with zero ads.',
      ogImage: `${SITE_ORIGIN}/media/poster-en.jpg`,
      ogImageAlt: 'SeROM online retro emulator in browser',
      ogLocale: 'en_US',
      ogLocaleAlternate: 'fr_FR',
      altFr: `${SITE_ORIGIN}/play`,
      altEn: `${SITE_ORIGIN}/en/play`,
      ogType: 'website',
    };
  }

  if (view === 'emulator') {
    return {
      lang: 'fr',
      title:
        'Émulateur en ligne SéROM — Jouer en 8 & 16 bits et tester des skins sur navigateur',
      description:
        'Essayez SéROM (SeROM) directement dans votre navigateur avec 2 démos homebrew libres ou vos propres cartouches 8 et 16 bits (.gba, .gbc, .gb, .nds, .sfc, .nes, .md, .gg, .zip, .7z) et testez les skins .seromskin en direct. 100 % local, sans pub.',
      canonical: `${SITE_ORIGIN}/play`,
      ogTitle: 'Émulateur en ligne SéROM — Version navigateur légère',
      ogDescription:
        'Testez les coques SéROM, les skins communautaires et nos 2 démos libres directement dans le navigateur, 100 % local et sans pub.',
      ogImage: `${SITE_ORIGIN}/og-serom.jpg`,
      ogImageAlt: 'Émulateur en ligne SéROM sur navigateur',
      ogLocale: 'fr_FR',
      ogLocaleAlternate: 'en_US',
      altFr: `${SITE_ORIGIN}/play`,
      altEn: `${SITE_ORIGIN}/en/play`,
      ogType: 'website',
    };
  }

  return {
    lang: 'fr',
    title:
      'SéROM — 11 consoles rétro (PS1, PSP, N64, DS, GBA…) en 60 ips sur Android & Web',
    description:
      'SéROM (SeROM) : émulateur Android rétro 11 consoles (du 8 bits à la PS1, la PSP et la Nintendo 64) en 60 ips natifs hors-ligne, dossier ROM sans copie, skins .seromskin/.deltaskin, manettes remappables, codes .cht gratuits, open source GPLv3, sans pub.',
    canonical: `${SITE_ORIGIN}/`,
    ogTitle:
      'SéROM — 11 consoles rétro (PS1, PSP, N64, DS, GBA…) en 60 ips sur Android',
    ogDescription:
      "Transformez votre smartphone Android en console rétro néo-moderne : 11 systèmes jusqu'à la PS1, la PSP et la N64 en 60 ips hors-ligne, dossier ROM sans copie, skins communautaires, manettes et codes .cht gratuits. Sans pub, open source.",
    ogImage: `${SITE_ORIGIN}/og-serom.jpg`,
    ogImageAlt: 'SéROM (SeROM) — Émulateur rétro 11 consoles 60 ips sur Android',
    ogLocale: 'fr_FR',
    ogLocaleAlternate: 'en_US',
    altFr: `${SITE_ORIGIN}/`,
    altEn: `${SITE_ORIGIN}/en`,
    ogType: 'website',
  };
}

/** Met à jour les balises <title>, description, canonical et hreflang lors de la navigation SPA Web. */
export function syncWebDocumentSeo(
  view: WebViewMode,
  lang: ResolvedLanguage,
  guideSlug?: WebGuideSlug
): void {
  if (typeof document === 'undefined') return;
  const meta = getWebRouteSeo(view, lang, guideSlug);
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
