/**
 * @author Thomas Perrot <thomas.perrot35@gmail.com>
 * @copyright Copyright (c) 2026 Thomas Perrot.
 * @license GPL-3.0-or-later
 */

import type { LandingTranslationCatalog } from './types';

export const LANDING_EN: LandingTranslationCatalog = {
  navAria: 'Primary navigation',
  navScreens: 'Preview',
  navConsoles: 'Consoles',
  navSkins: 'Skins',
  navGuides: 'Guides',
  navCompare: 'Android vs Web',
  navFaq: 'FAQ',
  navPrivacy: 'Privacy',
  navOpenWeb: 'Online emulator',
  menuButtonLabel: 'Menu',
  heroTitle: 'Your retro library inside a true Android shell',
  heroSubtitle:
    'Eleven consoles from 8-bit handhelds up to PlayStation 1, PSP and Nintendo 64 at native 60fps offline. Zero-copy ROM folder, custom skin imports, full gamepad remapping and free .cht cheats. Zero ads, open source.',
  ctaAndroidComing: 'Coming soon on Google Play',
  ctaAndroidReady: 'Get it on Google Play',
  ctaTryWeb: 'Try the lightweight web version',
  trustBadgeOffline: '100% local',
  trustBadgeNoAds: 'Zero ads',
  stageHint: 'Drag the analog stick and switch shells live',
  stageModeN64: 'Nintendo 64',
  stageModeDs: 'Dual-screen DS',
  stageShellAria: 'Choose a SeROM shell',
  stagePlayNote: 'Native ARM64 C++ engine on Android',
  demoTitle: 'See SeROM in action',
  demoSubtitle:
    'Real 60fps gameplay across PSP, PS1, N64, DS and GBA, community skins (.seromskin, .deltaskin, .manicskin, .gammaskin) + online Studio, GPU CRT/LCD shaders, remapped gamepads and free .cht cheats captured on Android.',
  demoBadge: '0:42 · 60fps · Recorded on Android',
  demoPlayAria: 'Play SeROM demo video',
  demoCaption:
    'Recorded on Android using free indie homebrews: Globble (PSP), Magic Castle (PS1), Mission: Lost Control (N64), Goodboy Galaxy (GBA) and POWDER (DS).',
  screensTitle: 'The real app, on Android',
  screensIntro:
    'Built to get you playing in two taps, in portrait or landscape, with a clean UI that stays out of your way.',
  screensLandscapeHeading: 'Full-width landscape mode',
  screensLandscapeTabsAria: 'Choose a landscape preview',
  screensLandscapeItems: [
    {
      id: 'psp',
      label: 'PSP 16:9 · Prism Ice',
      caption: 'Widescreen 16:9 native PPSSPP v2.0.1 OpenGL ES 3 at 60fps inside the official Prism Ice skin.',
      alt: 'Real SeROM screenshot in PSP 16:9 landscape mode with Prism Ice skin',
    },
    {
      id: 'ps1',
      label: 'PS1 3D · Vapor Smoke',
      caption: 'Dual analog sticks, L1/L2/R1/R2 triggers and 60fps ARM64 inside the Vapor Smoke Crystal skin.',
      alt: 'Real SeROM screenshot in PlayStation 1 landscape mode with Vapor Smoke Crystal skin',
    },
    {
      id: 'n64',
      label: 'N64 3D · Serum Lime',
      caption: 'Circular touch analog stick, dedicated C/Z buttons and native OpenGL ES 3 at 60fps.',
      alt: 'Real SeROM screenshot in Nintendo 64 landscape mode with Serum Lime shell',
    },
    {
      id: 'gba',
      label: 'GBA · Minimal Shell',
      caption: 'Transparent Minimal mode: maximum screen size with adjustable translucent controls.',
      alt: 'Real SeROM screenshot in GBA landscape mode with Minimal transparent shell',
    },
    {
      id: 'ds',
      label: 'DS · Side-by-side',
      caption: 'Dual-screen Nintendo DS side by side in landscape with calibrated stylus touch.',
      alt: 'Real SeROM screenshot in Nintendo DS side-by-side landscape mode',
    },
  ],
  screensPortraitItems: [
    {
      id: 'skins',
      title: '7 shells, custom skins & shaders',
      caption: 'Import .seromskin, .deltaskin, .manicskin or .gammaskin shells and toggle Sharp, LCD, CRT or Smooth live.',
      alt: 'Live shell, custom skin and GPU shader picker in SeROM',
    },
    {
      id: 'gamepad',
      title: 'Remapped gamepads & Hold',
      caption: 'Full per-console remapping, Xbox/Switch presets, bonus shortcuts (L+R Combo, Hold) and 2 players.',
      alt: 'Per-console Bluetooth and USB controller remapping screen in SeROM',
    },
    {
      id: 'menu',
      title: 'Frosted-glass pause menu',
      caption: 'Quick save states, PS1 disc switching, GPU shaders, 2x fast-forward and instant rotation.',
      alt: 'SeROM frosted-glass pause menu with save states and quick game tools',
    },
    {
      id: 'cheats',
      title: 'Free cheat codes',
      caption: 'Manual entry or .cht import with zero paywall, toggleable live on Android.',
      alt: 'SeROM free cheat codes screen with manual entry and .cht file import',
    },
  ],
  consolesTitle: 'Eleven classic systems in one place',
  consolesIntro:
    'Link your Android ROM folder directly without duplicating files, or import .zip and .7z archives. SeROM organizes your library, fetches box art automatically and adapts touch controls to each system.',
  consolesAndroidOnlyNote: 'Android app exclusive',
  consoleItems: [
    {
      code: 'PSP',
      name: 'PlayStation Portable',
      detail: 'Native PPSSPP v2.0.1 OpenGL ES 3 core, Horizon 16:9 shell, .iso, .cso, .chd and .pbp formats.',
      androidOnly: true,
    },
    {
      code: 'PS1',
      name: 'PlayStation 1',
      detail: 'ARM64 PCSX ReARMed core, built-in HLE BIOS, .chd / .pbp / .cue / .m3u multi-disc, .sbi support and dual sticks.',
      androidOnly: true,
    },
    {
      code: 'N64',
      name: 'Nintendo 64',
      detail: 'OpenGL ES 3 native engine, circular touch analog stick, dedicated C and Z buttons.',
      androidOnly: true,
    },
    {
      code: 'DS',
      name: 'Dual-screen DS',
      detail: 'Edge-to-edge stacked, side-by-side or custom hybrid skins with calibrated stylus and built-in FreeBIOS.',
    },
    {
      code: 'GBA',
      name: '32-bit Handheld',
      detail: 'Crisp 60 fps rendering, ergonomic L/R triggers, L+R combo and standard .sav files.',
    },
    {
      code: 'GBC / GB',
      name: '8-bit Handhelds',
      detail: 'Classic matrix or vivid color, LCD/CRT shaders and 1989-inspired shell.',
    },
    {
      code: 'SNES',
      name: 'Super 16-bit',
      detail: 'Fast ARM64 core, diamond X/Y/A/B cluster and full-width landscape shell.',
    },
    {
      code: 'NES',
      name: '8-bit Home Console',
      detail: 'Instant response on touch controls or Bluetooth and USB gamepads (1P & 2P).',
    },
    {
      code: 'MD',
      name: 'Mega 16-bit',
      detail: 'Instant per-game switch between 3-button and 6-button controller layouts.',
    },
    {
      code: 'GG',
      name: '8-bit Color Handheld',
      detail: 'Dedicated pocket layout with 1/2 buttons and crisp offline audio.',
    },
  ],
  featuresTitle: 'Built for effortless play',
  features: [
    {
      title: 'Zero-copy ROM folder streaming (Android SAF)',
      body: 'Link your Android games folder once: SeROM reads large PS1, PSP discs and cartridges straight in place without duplicating gigabytes in hidden app storage.',
    },
    {
      title: 'Community skins, online Studio & GPU shaders',
      body: '7 built-in shells plus free .seromskin, .deltaskin, .manicskin and .gammaskin imports, visual Studio at serom.app/skins, and 4 GPU filters: Sharp, LCD, CRT and Smooth.',
    },
    {
      title: 'Advanced Bluetooth / USB gamepads & touch editor',
      body: 'Full per-console remapping, Xbox/PS and Switch presets, deadzone tuning, 5 bonus button shortcuts (Menu, 2x, Quick Save, L+R Combo, Hold), 2-player J1/J2 and snapped touch editing.',
    },
    {
      title: 'Automatic resume, .sav saves & multi-disc PS1',
      body: 'Resume down to the second, quick save states, live PS1 disc swapping in the pause menu, standard .zip/.sav import-export and Android Auto Backup.',
    },
    {
      title: 'Free cheat codes with zero paywall',
      body: 'Enter your own codes manually or import RetroArch .cht files and toggle them live on Android, with no subscription or locked features.',
    },
    {
      title: '100% local, zero ads & GPLv3 open source',
      body: 'No bundled ROMs and no account needed. Your games and saves stay strictly on your device and the Android source code is publicly auditable on GitHub.',
    },
  ],
  compareTitle: 'Why the Android app makes the difference',
  compareIntro:
    'The online emulator lets you preview the UI, play 2 free indie homebrews or test .seromskin shells on 8/16-bit systems, while the Android app unlocks native 3D (PSP, PS1, N64) and zero-copy folder streaming.',
  compareCaption: 'Honest comparison between the SeROM Android app and the lightweight web browser version',
  compareColCriterion: 'Feature',
  compareColAndroid: 'SeROM Android App',
  compareColWeb: 'Web Browser Version',
  compareRows: [
    {
      criterion: '3D Consoles (PSP, PS1, N64)',
      android: 'Native OpenGL ES 3 / ARM64 cores (PPSSPP v2.0.1, PCSX ReARMed, Mupen64Plus) at steady 60 fps',
      web: 'Unavailable (too demanding for WebAssembly and browser RAM)',
    },
    {
      criterion: 'Storage & ROM folder',
      android: 'Zero-copy Android SAF folder link: direct streaming of large .chd/.iso disc images',
      web: 'Capped browser IndexedDB quota with no linked local folder',
    },
    {
      criterion: 'Nintendo DS & 8/16-bit',
      android: 'Smooth 60 fps (ARM64 JIT), flexible dual-screen layouts and low-latency audio',
      web: 'Playable for quick lightweight 8/16-bit sessions + 2 one-click free homebrews',
    },
    {
      criterion: 'Skins & display shaders',
      android: '7 shells + .seromskin / .deltaskin / .manicskin / .gammaskin imports + GPU shaders (Sharp, LCD, CRT, Smooth)',
      web: '7 shells + live 8/16-bit .seromskin testing + CSS display filters',
    },
    {
      criterion: 'Controllers & multiplayer',
      android: 'Per-console remapping, deadzone, bonus shortcuts (Hold, L+R Combo, Menu) and 2-player P1/P2',
      web: 'Basic controller support depending on browser API',
    },
    {
      criterion: 'Cheat codes (.cht)',
      android: 'Free live cheats: manual entry and .cht import included',
      web: 'Not supported in the browser engine',
    },
    {
      criterion: 'Immersion & offline play',
      android: 'True hardware landscape rotation, edge-to-edge fullscreen, native haptics and 100% offline',
      web: 'Browser chrome, limited vibration and cache subject to eviction',
    },
  ],
  guidesTitle: 'Practical SeROM guides',
  guidesIntro:
    'Focused walkthroughs to set up a zero-copy ROM folder, configure PS1 multi-disc .m3u and .sbi files, and customize skins and gamepads.',
  guidesReadMore: 'Read guide',
  guidesItems: [
    {
      slug: 'consoles',
      tag: '11 consoles · Android',
      title: 'Ad-free PS1, PSP, N64, DS & GBA emulator for Android',
      summary:
        'Full 11-system overview, supported formats (.chd, .iso, .cso, .z64, .nds…), zero-copy SAF folder, GPU shaders and landscape play.',
    },
    {
      slug: 'saves-ps1',
      tag: 'PS1 · Saves',
      title: 'Guide to .sav saves, multi-disc .m3u & PS1 .sbi files',
      summary:
        'Fix PAL LibCrypt black screens (.sbi), build multi-disc .m3u playlists, switch to compact .chd files and back up .sav / PSP saves.',
    },
    {
      slug: 'cheats-skins-gamepad',
      tag: 'Customization',
      title: 'Free .cht cheats, .deltaskin/.seromskin shells & gamepads',
      summary:
        'Import .cht files with zero paywall, install or design skins in the online Studio, remap Bluetooth/USB controllers and use L+R Combo / Hold.',
    },
  ],
  faqTitle: 'Frequently asked questions',
  faqIntro:
    'Everything you need to know about all 11 consoles, PS1/PSP files, Android SAF folders, skins and controllers.',
  faqItems: [
    {
      question: 'Why are no games included with SeROM?',
      answer:
        'SeROM is a clean, legal BYOR multi-console player. No commercial ROMs or proprietary BIOS files are bundled in the app: you use only your own legal cartridge/disc backups or free indie homebrews (2 free homebrews are playable in one click at serom.app/play).',
    },
    {
      question: 'Which file formats and archives are supported across all 11 consoles?',
      answer:
        'On Android, SeROM reads PSP discs (.iso, .cso, .chd, .pbp), PlayStation 1 (.chd, .pbp, .cue/.bin, .m3u + .sbi), Nintendo 64 (.z64, .n64, .v64), Nintendo DS (.nds) and 8/16/32-bit cartridges (.gba, .gbc, .gb, .sfc, .smc, .nes, .md, .gen, .smd, .gg), directly or inside .zip and .7z archives.',
    },
    {
      question: 'Why do some European (PAL) PS1 games show a black screen without a .sbi file?',
      answer:
        'Several late-era European PS1 titles used LibCrypt copy protection stored in the original CD subchannel data, which standard disc images omit. Place the matching .sbi file in the same folder as the game (with the same filename or its serial number, e.g. SLES_020.82.sbi): SeROM pairs it automatically and the game boots cleanly.',
    },
    {
      question: 'How does the zero-copy ROM folder work on Android (SAF)?',
      answer:
        'In Settings → Saves & Covers, link your Android games folder once. SeROM streams large PS1, PSP discs and cartridges straight from that folder without duplicating files into private app storage. Android 11+ tip: create a dedicated subfolder (e.g. Documents/ROMs or Downloads/ROMs) rather than selecting the root Downloads directory.',
    },
    {
      question: 'Which disc formats work best for PS1 and PSP?',
      answer:
        '.chd is the best format for both PS1 and PSP: a single lossless compressed file (30–50% smaller than .cue/.bin or .iso) that launches immediately with no extraction step. For PSP, .cso is also compact and fast. Avoid keeping large PS1/PSP discs inside .7z archives, which require slow extraction.',
    },
    {
      question: 'How do multi-disc PS1 games (.m3u) and BIOS files work?',
      answer:
        'SeROM bundles a free open-source HLE BIOS that boots most PS1 titles out of the box (you can optionally add scph5502.bin / scph5501.bin / scph5500.bin in Consoles & BIOS). For multi-disc titles, create a plain-text .m3u playlist listing one disc per line, then swap discs directly from the Pause Menu.',
    },
    {
      question: 'How do I import or create a custom skin (.deltaskin / .seromskin)?',
      answer:
        'SeROM Android includes a free “Custom” slot right in the shell grid (Settings and Pause Menu) supporting .seromskin, .deltaskin, .manicskin and .gammaskin files, including dual-screen DS skins. You can browse community shells or design your own for free at serom.app/skins, and test 8/16-bit skins live at serom.app/play.',
    },
    {
      question: 'Can I use a Bluetooth or USB controller and remap buttons?',
      answer:
        'Yes. Standard Bluetooth and USB controllers (Xbox, PlayStation, Switch, 8BitDo, Backbone, Razer Kishi…) connect automatically and hide touch controls. On Android you can remap every console, adjust analog deadzone, bind 5 bonus shortcuts (Pause Menu, 2x, Quick Save, L+R Combo, Hold) and play 2-player (P1/P2). L3+R3 or SELECT+START always open the pause menu as a fallback.',
    },
    {
      question: 'Are my .sav, .dsv and PSP Memory Stick saves exportable?',
      answer:
        'Yes. Alongside automatic resume and quick save states, SeROM imports and exports universal battery saves (.sav, .srm, .dsv and PSP/SAVEDATA folders) individually or as a complete .zip archive compatible with other emulators.',
    },
    {
      question: 'Is SeROM really free, ad-free, offline and open source?',
      answer:
        'Yes. All 11 consoles, all 7 shells, custom skin import, GPU shaders, controller remapping and .cht cheat codes are free with zero ads, zero accounts and 100% offline support. The Android source code is published under the GPLv3 license on GitHub.',
    },
  ],
  closingTitle: 'Ready to jump back in right now',
  closingBody:
    'Download SeROM for free on Google Play to enjoy all 11 consoles (including PSP, PS1 and N64) at native 60 fps offline, or try the lightweight web emulator and visual Skins Studio right in your browser.',
  closingWebLink: 'Open lightweight web emulator',
  footerNote:
    'SeROM is an independent ad-free application. No ROMs or proprietary BIOS files are included.',
  footerDisclaimer:
    'PlayStation, PSP, Nintendo 64, Nintendo DS, Game Boy, Mega Drive and Game Gear are registered trademarks of their respective owners. SeROM is an independent project not affiliated with Sony, Nintendo or Sega.',
  footerPrivacy: 'Privacy Policy',
  footerLegal: 'Legal Notice',
  footerOpenSource: 'Source code (GPLv3)',
  footerWebApp: 'Online emulator',
  footerGuides: 'Practical guides',
};
