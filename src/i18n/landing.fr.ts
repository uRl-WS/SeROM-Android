/**
 * @author Thomas Perrot <thomas.perrot35@gmail.com>
 * @copyright Copyright (c) 2026 Thomas Perrot.
 * @license GPL-3.0-or-later
 */

import type { LandingTranslationCatalog } from './types';

export const LANDING_FR: LandingTranslationCatalog = {
  navAria: 'Navigation principale',
  navScreens: 'Aperçu',
  navConsoles: 'Consoles',
  navSkins: 'Skins',
  navGuides: 'Guides',
  navCompare: 'Android vs Web',
  navFaq: 'FAQ',
  navPrivacy: 'Confidentialité',
  navOpenWeb: 'Émulateur en ligne',
  menuButtonLabel: 'Menu',
  heroTitle: 'Votre ludothèque rétro dans une vraie coque Android',
  heroSubtitle:
    'Onze consoles du 8 bits à la PlayStation 1, la PSP et la Nintendo 64 en 60 ips natifs hors-ligne. Dossier ROM sans copie, skins importables, manettes remappables et codes .cht gratuits. Zéro pub, open source.',
  ctaAndroidComing: 'Bientôt sur Google Play',
  ctaAndroidReady: 'Télécharger sur Google Play',
  ctaTryWeb: 'Essayer la version Web légère',
  trustBadgeOffline: '100 % local',
  trustBadgeNoAds: 'Zéro pub',
  stageHint: 'Testez le stick tactile et changez de coque en direct',
  stageModeN64: 'Nintendo 64',
  stageModeDs: 'Double écran DS',
  stageShellAria: 'Choisir une coque SéROM',
  stagePlayNote: 'Rendu natif C++ ARM64 sur Android',
  demoTitle: 'Voir SéROM en action',
  demoSubtitle:
    'Gameplay 60 ips sur PSP, PS1, N64, DS et GBA, skins communautaires (.seromskin, .deltaskin, .manicskin, .gammaskin) + Studio en ligne, shaders GPU CRT/LCD, manettes remappées et codes .cht gratuits capturés sur Android.',
  demoBadge: '0:42 · 60 ips · Capturé sur Android',
  demoPlayAria: 'Lancer la vidéo de démonstration SéROM',
  demoCaption:
    'Enregistré sur Android avec des jeux homebrews libres : Globble (PSP), Magic Castle (PS1), Mission: Lost Control (N64), Goodboy Galaxy (GBA) et POWDER (DS).',
  screensTitle: 'L’application en vrai, sur Android',
  screensIntro:
    'Conçue pour lancer vos jeux en deux secondes, en portrait comme en paysage, avec une interface moderne qui s’efface quand vous jouez.',
  screensLandscapeHeading: 'Mode paysage plein cadre',
  screensLandscapeTabsAria: 'Choisir un aperçu en mode paysage',
  screensLandscapeItems: [
    {
      id: 'psp',
      label: 'PSP 16:9 · Prism Ice',
      caption: 'Écran large 16:9 natif PPSSPP v2.0.1 OpenGL ES 3 en 60 ips dans le skin officiel Prism Ice.',
      alt: 'Capture réelle de SéROM en mode paysage PSP 16:9 avec le skin Prism Ice',
    },
    {
      id: 'ps1',
      label: 'PS1 3D · Vapor Smoke',
      caption: 'Double stick analogique, L1/L2/R1/R2 et 60 ips ARM64 dans le skin officiel Vapor Smoke Crystal.',
      alt: 'Capture réelle de SéROM en mode paysage PlayStation 1 avec le skin Vapor Smoke Crystal',
    },
    {
      id: 'n64',
      label: 'N64 3D · Sérum Lime',
      caption: 'Stick analogique circulaire, boutons C/Z dédiés et rendu natif OpenGL ES 3 en 60 ips.',
      alt: 'Capture réelle de SéROM en mode paysage Nintendo 64 avec coque Sérum Lime',
    },
    {
      id: 'gba',
      label: 'GBA · Coque Minimale',
      caption: 'Mode Minimale transparent : écran maximal et boutons translucides à opacité réglable.',
      alt: 'Capture réelle de SéROM en mode paysage GBA avec coque Minimale transparente',
    },
    {
      id: 'ds',
      label: 'DS · Côte à côte',
      caption: 'Double écran Nintendo DS côte à côte en paysage avec stylet tactile calibré.',
      alt: 'Capture réelle de SéROM en mode paysage Nintendo DS double écran côte à côte',
    },
  ],
  screensPortraitItems: [
    {
      id: 'skins',
      title: '7 coques, skins & shaders GPU',
      caption: 'Importez vos skins .seromskin, .deltaskin, .manicskin ou .gammaskin et basculez entre Net, LCD, CRT et Lisse.',
      alt: 'Sélecteur de coques, skins personnalisés et shaders GPU en direct dans SéROM',
    },
    {
      id: 'gamepad',
      title: 'Manettes remappées & Hold',
      caption: 'Remapping complet par console, préréglages Xbox/Switch, boutons bonus (Combo L+R, Hold) et 2 joueurs.',
      alt: 'Écran de remapping des manettes Bluetooth et USB par console dans SéROM',
    },
    {
      id: 'menu',
      title: 'Menu pause verre dépoli',
      caption: 'Sauvegardes rapides, changement de disque PS1, shaders GPU, avance ×2 et rotation directe.',
      alt: 'Menu pause verre dépoli SéROM avec sauvegardes rapides et outils de partie',
    },
    {
      id: 'cheats',
      title: 'Codes de triche gratuits',
      caption: 'Saisie manuelle ou import .cht sans paywall, activables en direct sur Android.',
      alt: 'Écran des codes de triche gratuits SéROM avec saisie manuelle et import .cht',
    },
  ],
  consolesTitle: 'Onze systèmes classiques, un seul écrin',
  consolesIntro:
    'Liez directement votre dossier de jeux sur Android sans rien dupliquer, ou importez vos archives .zip et .7z. SéROM range votre ludothèque, récupère les jaquettes et adapte la coque tactile à chaque console.',
  consolesAndroidOnlyNote: 'Exclusif application Android',
  consoleItems: [
    {
      code: 'PSP',
      name: 'PlayStation Portable',
      detail: 'Cœur PPSSPP v2.0.1 OpenGL ES 3 natif, coque Horizon 16:9, formats .iso, .cso, .chd et .pbp.',
      androidOnly: true,
    },
    {
      code: 'PS1',
      name: 'PlayStation 1',
      detail: 'Cœur PCSX ReARMed ARM64, BIOS HLE intégré, .chd / .pbp / .cue / .m3u multi-CD, support .sbi et double stick.',
      androidOnly: true,
    },
    {
      code: 'N64',
      name: 'Nintendo 64',
      detail: 'Moteur 3D OpenGL ES 3, stick circulaire tactile, boutons C et Z dédiés.',
      androidOnly: true,
    },
    {
      code: 'DS',
      name: 'Double écran DS',
      detail: 'Écrans bord à bord empilés, côte à côte ou skins hybrides avec stylet calibré et FreeBIOS intégré.',
    },
    {
      code: 'GBA',
      name: 'Portable 32 bits',
      detail: 'Rendu net 60 ips, gâchettes L/R ergonomiques, combo L+R et sauvegardes universelles .sav.',
    },
    {
      code: 'GBC / GB',
      name: 'Portables 8 bits',
      detail: 'Palette d’origine ou couleur, shader LCD ou CRT et coque inspirée de 1989.',
    },
    {
      code: 'SNES',
      name: 'Super 16 bits',
      detail: 'Cœur ARM64 ultra rapide, losange X/Y/A/B et mode paysage plein cadre.',
    },
    {
      code: 'NES',
      name: 'Salon 8 bits',
      detail: 'Réactivité immédiate au tactile comme à la manette Bluetooth ou USB (solo et 2 joueurs).',
    },
    {
      code: 'MD',
      name: 'Mega 16 bits',
      detail: 'Bascule instantanée entre manette 3 boutons et 6 boutons mémorisée par jeu.',
    },
    {
      code: 'GG',
      name: 'Portable couleur 8 bits',
      detail: 'Format poche dédié avec bouton 1/2 et audio fidèle hors-ligne.',
    },
  ],
  featuresTitle: 'Pensé pour jouer sans friction',
  features: [
    {
      title: 'Lecture directe du dossier ROM sans duplication',
      body: 'Liez votre dossier Android une seule fois (SAF) : SéROM lit vos gros fichiers PS1, PSP et cartouches en streaming direct sans doubler l’espace utilisé sur votre smartphone.',
    },
    {
      title: 'Skins communautaires, Studio en ligne & shaders GPU',
      body: '7 coques intégrées + import gratuit de skins .seromskin, .deltaskin, .manicskin et .gammaskin, Studio visuel sur serom.app/skins et 4 filtres d’affichage : Net, LCD, CRT et Lisse.',
    },
    {
      title: 'Manettes Bluetooth / USB avancées & éditeur tactile',
      body: 'Remapping complet par console, préréglages Xbox/PS et Switch, zone morte, 5 raccourcis boutons bonus (Menu, ×2, Save, Combo L+R, Hold), profils J1/J2 et tactile aimanté.',
    },
    {
      title: 'Reprise automatique, sauvegardes .sav & multi-CD',
      body: 'Reprise à la seconde près, instantanés, changement de disque PS1 en pleine partie, export/import .zip ou .sav compatibles et protection Android Auto Backup.',
    },
    {
      title: 'Codes de triche gratuits sans paywall',
      body: 'Ajoutez vos propres codes manuellement ou importez vos fichiers .cht RetroArch et activez-les en pleine partie sur Android, sans abonnement ni option payante.',
    },
    {
      title: '100 % local, zéro pub & open source GPLv3',
      body: 'Aucune ROM ni aucun compte requis. Vos jeux et sauvegardes restent strictement sur votre appareil et le code Android est vérifiable publiquement sur GitHub.',
    },
  ],
  compareTitle: 'Pourquoi choisir l’application Android',
  compareIntro:
    'L’émulateur en ligne permet de tester l’interface, d’essayer nos 2 jeux homebrew libres ou de tester un skin .seromskin sur 8/16 bits, tandis que l’app Android débloque la 3D native (PSP, PS1, N64) et la lecture directe sur disque.',
  compareCaption: 'Comparatif transparent entre l’application Android SéROM et la version navigateur légère',
  compareColCriterion: 'Critère',
  compareColAndroid: 'Application Android SéROM',
  compareColWeb: 'Version Web navigateur',
  compareRows: [
    {
      criterion: 'Consoles 3D (PSP, PS1, N64)',
      android: 'Inclus en natif OpenGL ES 3 / ARM64 (PPSSPP v2.0.1, PCSX ReARMed, Mupen64Plus) en 60 ips',
      web: 'Indisponible (trop exigeant pour WebAssembly et la RAM navigateur)',
    },
    {
      criterion: 'Stockage & dossier ROM',
      android: 'Liaison dossier Android (SAF) sans copie : streaming direct des gros disques .chd/.iso',
      web: 'Stockage IndexedDB plafonné par le navigateur, sans dossier local lié',
    },
    {
      criterion: 'Nintendo DS & 8/16 bits',
      android: 'Fluide 60 ips (JIT ARM64), double écran libre et latence audio minimale',
      web: 'Jouable pour dépanner sur jeux 8/16 bits légers + 2 démos libres en 1 clic',
    },
    {
      criterion: 'Skins & filtres d’affichage',
      android: '7 coques + import .seromskin / .deltaskin / .manicskin / .gammaskin + shaders GPU (Net, LCD, CRT, Lisse)',
      web: '7 coques + test en direct des skins .seromskin 8/16 bits + filtres CSS',
    },
    {
      criterion: 'Manettes & multijoueur',
      android: 'Remapping par console, zone morte, boutons bonus (Hold, Combo L+R, Menu) et 2 joueurs J1/J2',
      web: 'Manette basique selon la prise en charge du navigateur',
    },
    {
      criterion: 'Codes de triche (.cht)',
      android: 'Gratuits en direct : saisie manuelle et import .cht inclus',
      web: 'Non pris en charge dans le moteur navigateur',
    },
    {
      criterion: 'Immersion et hors-ligne',
      android: 'Vraie rotation paysage, plein écran bord à bord, haptique native et 100 % hors-ligne',
      web: 'Barres navigateur, haptique limitée et cache susceptible d’être purgé',
    },
  ],
  guidesTitle: 'Guides pratiques SéROM',
  guidesIntro:
    'Des fiches concrètes pour préparer vos dossiers sans duplication, réussir vos jeux PS1 multi-CD/.sbi et personnaliser vos coques et manettes.',
  guidesReadMore: 'Lire le guide',
  guidesItems: [
    {
      slug: 'consoles',
      tag: '11 consoles · Android',
      title: 'Émulateur PS1, PSP, N64, DS & GBA Android sans pub',
      summary:
        'Tableau complet des 11 systèmes, formats acceptés (.chd, .iso, .cso, .z64, .nds…), dossier SAF sans copie, shaders GPU et mode paysage.',
    },
    {
      slug: 'saves-ps1',
      tag: 'PS1 · Sauvegardes',
      title: 'Guide sauvegardes .sav, multi-CD .m3u et fichiers .sbi PS1',
      summary:
        'Résoudre les écrans noirs LibCrypt (.sbi), créer une playlist .m3u multi-disques, préférer le .chd et exporter vos sauvegardes .sav / PSP.',
    },
    {
      slug: 'cheats-skins-gamepad',
      tag: 'Personnalisation',
      title: 'Codes de triche .cht, skins .deltaskin/.seromskin & manettes',
      summary:
        'Importer des fichiers .cht gratuits, installer ou créer un skin sur le Studio, remapper votre manette Bluetooth/USB et utiliser Combo L+R / Hold.',
    },
  ],
  faqTitle: 'Questions fréquentes',
  faqIntro:
    'Tout ce qu’il faut savoir sur les 11 consoles, les fichiers PS1/PSP, le dossier ROM SAF, les skins et les manettes.',
  faqItems: [
    {
      question: 'Pourquoi aucun jeu n’est fourni avec SéROM ?',
      answer:
        'SéROM est un lecteur multi-consoles vierge et légal (BYOR). Aucune ROM ni aucun BIOS propriétaire n’est inclus dans l’application : vous utilisez uniquement vos propres sauvegardes légales de cartouches/disques ou des jeux homebrew libres (2 démos libres sont d’ailleurs jouables en 1 clic sur serom.app/play).',
    },
    {
      question: 'Quels formats de fichiers et archives sont acceptés sur les 11 consoles ?',
      answer:
        'Sur Android, SéROM lit les disques PSP (.iso, .cso, .chd, .pbp), PlayStation 1 (.chd, .pbp, .cue/.bin, .m3u + .sbi), Nintendo 64 (.z64, .n64, .v64), Nintendo DS (.nds) et les cartouches 8/16/32 bits (.gba, .gbc, .gb, .sfc, .smc, .nes, .md, .gen, .smd, .gg), directement ou via archives .zip et .7z.',
    },
    {
      question: 'Pourquoi certains jeux PS1 européens (PAL) affichent-ils un écran noir sans fichier .sbi ?',
      answer:
        'Certains titres PS1 européens de fin de génération utilisaient la protection matérielle LibCrypt, stockée dans les sous-canaux du CD original (que le fichier image seul ne contient pas). Placez le fichier .sbi correspondant dans le même dossier que le jeu (avec le même nom ou son numéro de série, ex. SLES_020.82.sbi) : SéROM l’associe automatiquement et le jeu démarre normalement.',
    },
    {
      question: 'Comment fonctionne le dossier ROM lié sans copie sur Android (SAF) ?',
      answer:
        'Dans Réglages → Sauvegardes & Jaquettes, liez votre dossier de jeux Android une seule fois. SéROM lit directement vos fichiers sur place sans les copier dans un stockage caché (idéal pour les gros disques PS1 et PSP). Astuce Android 11+ : créez un sous-dossier dédié (ex. Documents/ROMs ou Téléchargements/ROMs) plutôt que la racine du dossier Téléchargements.',
    },
    {
      question: 'Quels formats disque privilégier pour la PS1 et la PSP ?',
      answer:
        'Le format .chd est le meilleur choix pour la PS1 et la PSP : un seul fichier compact (30 à 50 % plus léger qu’un duo .cue/.bin ou .iso), sans perte et lancé instantanément sans décompression. Pour la PSP, le format .cso est également très léger. Évitez de laisser vos gros jeux PS1/PSP dans des archives .7z qui demandent une extraction longue.',
    },
    {
      question: 'Comment fonctionnent les jeux PS1 multi-CD (.m3u) et les BIOS ?',
      answer:
        'SéROM intègre un BIOS HLE libre qui lance la majorité des jeux PS1 sans rien installer (vous pouvez aussi ajouter un BIOS optionnel scph5502.bin / scph5501.bin / scph5500.bin dans Consoles & BIOS). Pour un jeu sur plusieurs CD, créez un fichier texte .m3u listant chaque disque ligne par ligne : vous pourrez alors changer de disque directement depuis le Menu Pause.',
    },
    {
      question: 'Comment importer ou créer un skin personnalisé (.deltaskin / .seromskin) ?',
      answer:
        'SéROM Android inclut gratuitement un emplacement « Personnalisé » dans la grille des coques (Réglages et Menu Pause) compatible avec les formats .seromskin, .deltaskin, .manicskin et .gammaskin, y compris les skins DS double écran. Vous pouvez aussi télécharger des skins communautaires ou concevoir le vôtre gratuitement sur serom.app/skins, et même tester les skins 8/16 bits en direct sur serom.app/play.',
    },
    {
      question: 'Puis-je jouer à la manette Bluetooth / USB et remapper mes boutons ?',
      answer:
        'Oui. Les manettes Bluetooth et USB (Xbox, PlayStation, Switch, 8BitDo, Backbone, Razer Kishi…) sont détectées automatiquement et masquent les touches tactiles. Sur Android, vous pouvez remapper chaque console, régler la zone morte, assigner 5 raccourcis bonus (Menu Pause, ×2, Sauvegarde rapide, Combo L+R, Maintien Hold) et jouer à 2 manettes (J1/J2). En secours, L3+R3 ou SELECT+START ouvrent toujours le menu.',
    },
    {
      question: 'Mes sauvegardes .sav, .dsv et Memory Stick PSP sont-elles exportables ?',
      answer:
        'Oui. En plus de la reprise automatique et des instantanés, SéROM importe et exporte les sauvegardes universelles (.sav, .srm, .dsv et dossiers PSP/SAVEDATA) en fichier individuel ou en archive .zip complète compatible avec les autres émulateurs.',
    },
    {
      question: 'SéROM est-il vraiment gratuit, sans publicité, hors-ligne et open source ?',
      answer:
        'Oui. Toutes les 11 consoles, les 7 coques, l’import de skin, les shaders GPU, le remapping manette et les codes de triche .cht sont gratuits, sans publicité, sans compte et fonctionnent 100 % hors-ligne. Le code source Android est publié sous licence GPLv3 sur GitHub.',
    },
  ],
  closingTitle: 'Prêt à lancer une partie dès maintenant',
  closingBody:
    'Téléchargez gratuitement SéROM sur Google Play pour profiter des 11 consoles (dont PSP, PS1 et N64) en 60 ips natifs hors-ligne, ou essayez l’émulateur Web léger et le Studio de skins dans votre navigateur.',
  closingWebLink: 'Ouvrir l’émulateur Web léger',
  footerNote:
    'SéROM est une application indépendante sans publicité. Aucune ROM ni aucun BIOS propriétaire n’est inclus.',
  footerDisclaimer:
    'PlayStation, PSP, Nintendo 64, Nintendo DS, Game Boy, Mega Drive et Game Gear sont des marques déposées de leurs propriétaires respectifs. SéROM est un projet indépendant non affilié à Sony, Nintendo ni Sega.',
  footerPrivacy: 'Politique de confidentialité',
  footerLegal: 'Mentions légales',
  footerOpenSource: 'Code source (GPLv3)',
  footerWebApp: 'Émulateur en ligne',
  footerGuides: 'Guides pratiques',
};
