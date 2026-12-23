/**
 * @author Thomas Perrot <thomas.perrot35@gmail.com>
 * @copyright Copyright (c) 2026 Thomas Perrot.
 * @license GPL-3.0-or-later
 */

import type { ResolvedLanguage } from '../types/serom';
import type { WebGuideSlug } from '../utils/webRoutes';

export interface GuideTableBlock {
  caption: string;
  headers: string[];
  rows: string[][];
}

export interface GuideCalloutBlock {
  kind: 'tip' | 'note' | 'warning';
  title: string;
  body: string;
}

export interface GuideSection {
  id: string;
  heading: string;
  paragraphs: string[];
  bullets?: string[];
  codeTitle?: string;
  codeBlock?: string;
  table?: GuideTableBlock;
  callout?: GuideCalloutBlock;
}

export interface WebGuideDocument {
  slug: WebGuideSlug;
  badge: string;
  title: string;
  lead: string;
  readingTime: string;
  updatedAt: string;
  tocLabel: string;
  sections: GuideSection[];
  faqHeading: string;
  faqItems: { question: string; answer: string }[];
  relatedHeading: string;
  ctaTitle: string;
  ctaBody: string;
}

export interface GuideUiLabels {
  homeLabel: string;
  guidesLabel: string;
  backToHome: string;
  skinsCta: string;
  webPlayCta: string;
  googlePlayCta: string;
  openSourceLabel: string;
  readGuide: string;
  updatedPrefix: string;
}

export const GUIDE_UI_LABELS: Record<ResolvedLanguage, GuideUiLabels> = {
  fr: {
    homeLabel: 'Accueil SéROM',
    guidesLabel: 'Guides pratiques',
    backToHome: 'Retour à la présentation',
    skinsCta: 'Galerie & Studio de skins',
    webPlayCta: 'Émulateur en ligne',
    googlePlayCta: 'Télécharger sur Google Play',
    openSourceLabel: 'Code source (GPLv3)',
    readGuide: 'Lire ce guide',
    updatedPrefix: 'Mis à jour',
  },
  en: {
    homeLabel: 'SeROM Home',
    guidesLabel: 'Practical guides',
    backToHome: 'Back to overview',
    skinsCta: 'Skins Gallery & Studio',
    webPlayCta: 'Online emulator',
    googlePlayCta: 'Get it on Google Play',
    openSourceLabel: 'Source code (GPLv3)',
    readGuide: 'Read guide',
    updatedPrefix: 'Updated',
  },
};

const GUIDES_FR: Record<WebGuideSlug, WebGuideDocument> = {
  consoles: {
    slug: 'consoles',
    badge: '11 consoles · Android 60 ips',
    title: 'Émulateur PS1, PSP, N64, DS & GBA Android sans pub',
    lead: 'Tour d’horizon complet des 11 consoles gérées hors-ligne par SéROM sur Android : moteurs natifs ARM64, formats de fichiers conseillés, liaison directe du dossier ROM sans copie (SAF) et filtres d’écran GPU.',
    readingTime: '5 min de lecture',
    updatedAt: '2026-12',
    tocLabel: 'Dans ce guide',
    sections: [
      {
        id: 'tableau-consoles',
        heading: 'Les 11 consoles prises en charge et leurs formats',
        paragraphs: [
          'SéROM réunit onze systèmes rétro majeurs dans une seule interface unifiée, sans publicité ni achat forcé pour débloquer une console. Sur Android, chaque système tourne sur un cœur Libretro C++ natif compilé ARM64 (aligné 16 Ko pour Android 15/16) afin d’assurer un rendu fluide en 60 ips et une faible consommation batterie.',
        ],
        table: {
          caption: 'Récapitulatif des 11 consoles SéROM, cœurs libres, formats et BIOS',
          headers: ['Console', 'Cœur libre Android', 'Formats acceptés', 'BIOS'],
          rows: [
            [
              'PlayStation Portable (PSP)',
              'PPSSPP v2.0.1 (GLES 3)',
              '.iso, .cso, .chd, .pbp',
              'Assets libres intégrés',
            ],
            [
              'PlayStation 1 (PS1)',
              'PCSX ReARMed (ARM64)',
              '.chd, .pbp, .cue/.bin, .m3u (+ .sbi)',
              'BIOS HLE intégré (BIOS réel optionnel)',
            ],
            [
              'Nintendo 64 (N64)',
              'Mupen64Plus-Next (GLES 3)',
              '.z64, .n64, .v64 (+ .zip/.7z)',
              'Aucun requis',
            ],
            [
              'Nintendo DS (DS)',
              'melonDS DS (JIT ARM64)',
              '.nds (+ .zip/.7z)',
              'FreeBIOS intégré (BIOS réel optionnel)',
            ],
            [
              'Game Boy Advance (GBA)',
              'mGBA',
              '.gba (+ .zip/.7z)',
              'Aucun requis',
            ],
            [
              'Game Boy / Color (GB / GBC)',
              'mGBA',
              '.gb, .gbc (+ .zip/.7z)',
              'Aucun requis',
            ],
            [
              'Super Nintendo (SNES)',
              'Beetle Supafaust',
              '.sfc, .smc (+ .zip/.7z)',
              'Aucun requis',
            ],
            [
              'Nintendo NES',
              'FCEUmm',
              '.nes (+ .zip/.7z)',
              'Aucun requis',
            ],
            [
              'Sega Mega Drive / Genesis',
              'BlastEm',
              '.md, .gen, .smd (+ .zip/.7z)',
              'Aucun requis',
            ],
            [
              'Sega Game Gear (GG)',
              'Gearsystem',
              '.gg (+ .zip/.7z)',
              'Aucun requis',
            ],
          ],
        },
        callout: {
          kind: 'note',
          title: 'Application Android vs Émulateur Web léger',
          body: 'Les 8 consoles cartouches (GB, GBC, GBA, DS, NES, SNES, MD, GG) sont aussi jouables dans votre navigateur sur serom.app/play. Les 3 consoles 3D exigeantes (PSP, PS1 et Nintendo 64) sont exclusives à l’application Android native afin de garantir des performances impeccables sans plafond de RAM.',
        },
      },
      {
        id: 'dossier-saf',
        heading: 'Dossier ROM sans copie (Android SAF) : idéal pour la PS1 et la PSP',
        paragraphs: [
          'Un jeu PSP ou PS1 pèse souvent entre 400 Mo et 1,5 Go. Contrairement aux émulateurs qui recopient vos fichiers dans un répertoire caché, SéROM s’appuie sur le Storage Access Framework officiel d’Android (SAF) pour lire directement vos ROMs et images disque sur place en streaming VFS, sans jamais doubler l’espace utilisé.',
        ],
        bullets: [
          'Ouvrez Réglages → Sauvegardes & Jaquettes → Lier un dossier de jeux.',
          'SéROM scanne jusqu’à 3 niveaux de sous-dossiers (ex. ROMs/PSP, ROMs/PS1, ROMs/GBA) et regroupe automatiquement les paires .cue/.bin et playlists .m3u.',
          'Si vous importez ensuite une archive .zip ou .7z depuis Téléchargements, SéROM l’extrait proprement dans votre dossier lié au lieu de remplir son stockage privé.',
        ],
        callout: {
          kind: 'tip',
          title: 'Astuce Android 11 et supérieur',
          body: 'Android bloque la sélection directe de la racine « Téléchargements ». Créez simplement un sous-dossier dédié (par exemple Documents/ROMs ou Téléchargements/ROMs) puis sélectionnez ce sous-dossier dans SéROM.',
        },
      },
      {
        id: 'affichage-shaders',
        heading: 'Mode paysage bord à bord et 4 shaders GPU',
        paragraphs: [
          'Chaque console dispose d’une coque dédiée en portrait et en paysage (comme la coque Horizon 16:9 sur PSP, Gamma Dual à 4 gâchettes sur PS1 ou la disposition double écran côte à côte sur DS), avec vraie rotation matérielle Android même si la rotation auto du téléphone est coupée.',
          'Depuis le Menu Pause ou les Réglages, choisissez en direct parmi 4 rendus vidéo matériels sans surcoût batterie :',
        ],
        bullets: [
          'Net (Sharp) : pixels nets et équilibrés, idéal sur écrans AMOLED haute densité.',
          'LCD : fine grille rétro inspirée des écrans portables GB, GBC, GBA et DS.',
          'CRT : scanlines douces de téléviseur cathodique pour NES, SNES, Mega Drive et PS1.',
          'Lisse : adoucissement haute définition propre (shader CUT2) pour les sprites 2D et la 3D basse résolution.',
        ],
      },
      {
        id: 'zero-pub-open-source',
        heading: 'Pourquoi un émulateur 100 % local, sans pub et GPLv3 ?',
        paragraphs: [
          'De nombreux émulateurs gratuits sur mobile imposent des publicités plein écran à chaque sauvegarde rapide ou exigent un compte cloud. SéROM fait le choix inverse : aucune publicité, aucun traceur, aucune connexion obligatoire et zéro ROM embarquée. Le code source Android est publié sous licence libre GPLv3 sur GitHub.',
        ],
      },
    ],
    faqHeading: 'Questions rapides sur les 11 consoles',
    faqItems: [
      {
        question: 'Faut-il installer un BIOS pour jouer à la PSP, la PS1 ou la Nintendo DS ?',
        answer:
          'Non pour démarrer : PPSSPP intègre ses assets libres, PCSX ReARMed inclut un BIOS HLE libre et melonDS embarque FreeBIOS. Pour une compatibilité maximale sur quelques jeux PS1 ou DS rares, vous pouvez toutefois ajouter vos propres fichiers BIOS dans Réglages → Consoles & BIOS.',
      },
      {
        question: 'Puis-je réorganiser les touches sur l’écran en paysage et en portrait ?',
        answer:
          'Oui : sur toutes les coques SéROM, ouvrez le Menu Pause → Déplacer les touches. L’éditeur aimanté avec guides lumineux permet de déplacer et redimensionner chaque bloc (y compris L et R indépendamment ou le joystick PSP) séparément en portrait et en paysage.',
      },
    ],
    relatedHeading: 'Continuer avec les autres guides',
    ctaTitle: 'Prêt à réunir vos 11 consoles sur Android ?',
    ctaBody:
      'Installez SéROM gratuitement sur Google Play ou essayez immédiatement l’interface avec nos 2 démos homebrew libres sur navigateur.',
  },

  'saves-ps1': {
    slug: 'saves-ps1',
    badge: 'PS1 · Multi-CD · Sauvegardes',
    title: 'Guide sauvegardes .sav, multi-CD .m3u et fichiers .sbi PS1',
    lead: 'Tout ce qu’il faut pour réussir vos jeux PlayStation 1 (protection PAL LibCrypt .sbi, changement de CD .m3u, format .chd) et exporter sans risque vos sauvegardes universelles .sav, .dsv et Memory Stick PSP.',
    readingTime: '6 min de lecture',
    updatedAt: '2026-12',
    tocLabel: 'Dans ce guide',
    sections: [
      {
        id: 'ps1-sbi-libcrypt',
        heading: 'Résoudre l’écran noir PS1 PAL : les fichiers .sbi (LibCrypt)',
        paragraphs: [
          'Si un jeu PlayStation 1 européen (PAL, sorti vers 1999–2001 comme certains grands RPG ou jeux d’aventure) reste bloqué sur un écran noir juste après le démarrage, le jeu n’est pas corrompu : il utilise la protection matérielle LibCrypt.',
          'Sur les disques originaux, cette vérification reposait sur des données de sous-canaux non présentes dans un fichier .bin/.chd standard. Un minuscule fichier d’accompagnement .sbi (quelques kilo-octets) fournit cette table de sous-canaux au cœur PCSX ReARMed.',
        ],
        bullets: [
          'Placez le fichier .sbi dans le même dossier que votre image disque (.chd, .cue/.bin ou .pbp).',
          'SéROM reconnaît le .sbi soit par nom de fichier identique (MonJeu (Disc 1).sbi), soit automatiquement par numéro de série PS1 (ex. SLES_020.82.sbi) même si votre jeu a été renommé.',
          'Si un titre connu protégé par LibCrypt est lancé sans son .sbi, SéROM affiche une alerte explicite pour vous éviter de chercher à l’aveugle.',
        ],
        codeTitle: 'Exemple d’arborescence PS1 propre dans votre dossier lié',
        codeBlock:
          'ROMs/PS1/MonRPG/\n' +
          '├── MonRPG.m3u\n' +
          '├── MonRPG (Disc 1).chd\n' +
          '├── MonRPG (Disc 1).sbi    # ou SLES_020.82.sbi\n' +
          '├── MonRPG (Disc 2).chd\n' +
          '└── MonRPG (Disc 2).sbi    # ou SLES_120.82.sbi',
      },
      {
        id: 'ps1-multi-cd-m3u',
        heading: 'Jeux PS1 multi-CD (.m3u) et changement de disque en jeu',
        paragraphs: [
          'Pour éviter d’avoir 3 ou 4 entrées séparées dans votre bibliothèque et partager automatiquement la même carte mémoire entre tous les disques d’un jeu, regroupez vos CD dans un simple fichier texte .m3u.',
        ],
        codeTitle: 'Contenu d’un fichier MonRPG.m3u',
        codeBlock:
          'MonRPG (Disc 1).chd\n' +
          'MonRPG (Disc 2).chd\n' +
          'MonRPG (Disc 3).chd\n' +
          'MonRPG (Disc 4).chd',
        bullets: [
          'Lorsque SéROM scanne votre dossier lié, il n’affiche qu’une seule jaquette propre pour le jeu complet (et masque les disques individuels listés dans le .m3u).',
          'Au moment où le jeu demande d’insérer le CD 2, ouvrez le Menu Pause → Options → Changer de disque et sélectionnez Disque 2 : la transition s’effectue en direct sans redémarrer la console.',
        ],
      },
      {
        id: 'formats-chd-vs-cue',
        heading: 'Pourquoi préférer .chd (PS1/PSP) et .cso (PSP) au .cue/.bin ou .7z',
        paragraphs: [
          'Le format des images disque a un impact direct sur le stockage et la vitesse de lancement sur smartphone :',
        ],
        table: {
          caption: 'Comparaison des formats disque PS1 et PSP sur SéROM Android',
          headers: ['Format', 'Consoles', 'Avantages / Limites'],
          rows: [
            [
              '.chd',
              'PS1 & PSP',
              'Recommandé : fichier unique sans perte, 30 à 50 % plus léger, lancement instantané en streaming SAF.',
            ],
            [
              '.cso',
              'PSP',
              'Très bon choix PSP : ISO compressé natif lu en direct par PPSSPP sans extraction.',
            ],
            [
              '.pbp',
              'PS1 & PSP',
              'Compact et pratique (supporte même le multi-CD PS1 en un seul fichier).',
            ],
            [
              '.cue + .bin / .iso',
              'PS1 / PSP',
              'Compatible à 100 %, mais volumineux (attention à bien conserver le .cue à côté des .bin).',
            ],
            [
              '.zip / .7z',
              'Archives',
              'Idéal pour les cartouches légères (GBA, SNES, N64). À éviter pour les gros disques PS1/PSP (extraction longue).',
            ],
          ],
        },
      },
      {
        id: 'sauvegardes-universelles',
        heading: 'Sauvegardes universelles (.sav, .srm, .dsv, PSP) et instantanés',
        paragraphs: [
          'SéROM distingue toujours la sauvegarde native du jeu (celle que vous faites à l’intérieur du jeu, équivalente à la pile de cartouche ou à la carte mémoire) des instantanés rapides (save states).',
        ],
        bullets: [
          'Reprise automatique : activée par défaut pour reprendre à la seconde près après un appel ou un changement d’application.',
          'Export / Import par jeu : depuis la fiche d’un jeu (•••) onglet Sauvegardes, exportez soit la sauvegarde interne universelle (.sav / .srm / .dsv / PSP), soit une archive complète .zip incluant tous vos instantanés.',
          'Export global SAF : dans Réglages → Sauvegardes & Jaquettes, sauvegardez toute votre ludothèque en un seul .zip portable avant de changer de téléphone.',
        ],
        callout: {
          kind: 'warning',
          title: 'Bonne pratique multi-appareils',
          body: 'Pour transférer une progression vers un autre émulateur ou un PC, privilégiez toujours la sauvegarde native (.sav / .srm / .dsv / PSP SAVEDATA) plutôt qu’un instantané d’état, qui reste lié à une version précise du cœur.',
        },
      },
    ],
    faqHeading: 'Questions fréquentes PS1 & sauvegardes',
    faqItems: [
      {
        question: 'Si je retire un jeu de ma bibliothèque, mes sauvegardes sont-elles effacées ?',
        answer:
          'Non par défaut : l’option « Conserver mes sauvegardes » est cochée lors du retrait. Les sauvegardes sont liées à l’empreinte du jeu et reviennent automatiquement si vous le réimportez plus tard.',
      },
      {
        question: 'Puis-je importer une sauvegarde .sav venant d’un autre émulateur Android ou PC ?',
        answer:
          'Oui : ouvrez la fiche du jeu (•••) → Sauvegardes → Importer et sélectionnez votre fichier .sav, .srm, .dsv ou une archive .zip. SéROM vérifie l’intégrité et redémarre proprement la cartouche avec votre partie.',
      },
    ],
    relatedHeading: 'Continuer avec les autres guides',
    ctaTitle: 'Prêt à transférer votre ludothèque sans duplication ?',
    ctaBody:
      'Téléchargez SéROM sur Google Play et liez votre dossier ROM en quelques secondes.',
  },

  'cheats-skins-gamepad': {
    slug: 'cheats-skins-gamepad',
    badge: 'Triche .cht · Skins · Manettes',
    title: 'Codes de triche .cht gratuits, skins .deltaskin & manettes Bluetooth',
    lead: 'Personnalisez entièrement votre expérience sur SéROM : activez vos codes de triche .cht sans paywall, importez ou fabriquez des skins sur mesure (.seromskin / .deltaskin) et configurez vos manettes Bluetooth ou USB au millimètre.',
    readingTime: '6 min de lecture',
    updatedAt: '2026-12',
    tocLabel: 'Dans ce guide',
    sections: [
      {
        id: 'codes-triche-cht',
        heading: 'Activer des codes de triche gratuits (saisie manuelle et .cht)',
        paragraphs: [
          'Sur SéROM Android, la gestion des codes de triche est intégralement gratuite et hors-ligne. Vous pouvez y accéder soit avant de jouer via la fiche du jeu (•••) → onglet Triche, soit directement en cours de partie via le Menu Pause → tuile Triche.',
        ],
        bullets: [
          'Saisie manuelle : ajoutez un nom clair et le code (GameShark, Action Replay, Game Genie, CodeBreaker…) puis activez ou désactivez chaque ligne en un geste.',
          'Import de fichiers .cht : importez directement un fichier .cht au format RetroArch ; SéROM lit toute la liste des codes et vous laisse activer uniquement ceux que vous souhaitez.',
          'Nettoyage rapide : désactivez tous les codes en un clic ou purgez la liste complète avec confirmation si besoin.',
        ],
        callout: {
          kind: 'tip',
          title: 'Conseil anti-plantage',
          body: 'Faites toujours une sauvegarde rapide avant d’activer un code de triche expérimental. Certains codes modifient la mémoire en profondeur et peuvent figer un jeu s’ils sont cumulés.',
        },
      },
      {
        id: 'skins-communautaires',
        heading: 'Importer ou créer des skins (.seromskin, .deltaskin, .manicskin, .gammaskin)',
        paragraphs: [
          'En plus des 7 coques natives (dont Minimale transparente), SéROM intègre gratuitement un emplacement « Personnalisé » directement dans la grille des coques (Réglages → Coques & Tactile et Menu Pause → Coque & Réglages).',
        ],
        bullets: [
          'Formats pris en charge : .seromskin (format natif SéROM), .deltaskin (Delta), .manicskin (Manic EMU) et .gammaskin (Gamma), y compris les skins vectoriels PDF et les dispositions Nintendo DS double écran asymétriques avec tactile calibré.',
          'Galerie & Studio en ligne : parcourez les skins officiels et communautaires ou fabriquez le vôtre dans le navigateur sur serom.app/skins (matériaux premium, bouton MENU avec icône burger, couleurs/images par bouton, guides d’alignement magnétiques et Remix local).',
          'Test en direct sur Web : les skins des 8 consoles 8/16 bits (GBA, GBC, GB, DS, SNES, NES, MD, GG) peuvent être testés immédiatement sur un vrai jeu dans serom.app/play.',
        ],
        callout: {
          kind: 'note',
          title: 'Sécurité renforcée des archives de skins',
          body: 'Sur la Galerie officielle comme dans l’émulateur Web, chaque archive est inspectée strictement : aucun script, SVG actif ou fichier exécutable n’est accepté, et chaque image est vérifiée par signature binaire puis ré-encodée en PNG propre.',
        },
      },
      {
        id: 'manettes-bluetooth-usb',
        heading: 'Manettes Bluetooth / USB : remapping, boutons bonus & 2 joueurs',
        paragraphs: [
          'Les manettes Bluetooth et USB-C standard (Xbox, PlayStation DualSense/DualShock, Nintendo Switch Pro/Joy-Con, 8BitDo, Backbone, Razer Kishi…) sont détectées dès le premier appui : SéROM bascule automatiquement en plein écran propre en masquant les boutons tactiles.',
        ],
        bullets: [
          'Préréglages instantanés : choisissez en 1 clic la convention Xbox/PlayStation ou Nintendo/Switch (A/B et X/Y inversés) sans tout remapper.',
          'Remapping complet par console & zone morte : adaptez finement les commandes N64, PS1, PSP ou Mega Drive 6 boutons, et réglez la deadzone contre le drift des sticks.',
          '5 raccourcis boutons bonus : mappez Menu Pause, Avance ×2, Sauvegarde rapide, Combo L+R ou Maintien (Hold) sur les palettes arrière ou boutons supplémentaires de votre manette.',
          'Multijoueur local J1 / J2 : branchez ou appairez deux manettes sur Android pour jouer à deux sur NES, SNES, Mega Drive, N64 et PS1.',
          'Secours universel : même sans bouton dédié, presser L3+R3 ou SELECT+START ouvre toujours le Menu Pause SéROM.',
        ],
      },
      {
        id: 'combo-lr-hold',
        heading: 'Astuces tactiles pour les jeux d’action : Combo L+R et Maintien (Hold)',
        paragraphs: [
          'Sur certains jeux d’action PSP ou GBA (esquive L+R simultanée, garde maintenue tout en attaquant), jouer à deux pouces sur écran tactile peut devenir acrobatique. Le Mode Édition de SéROM résout ce problème sans manette :',
        ],
        bullets: [
          'Pastille Combo L+R : activez une touche dédiée déplaçable qui déclenche L et R simultanément d’un seul pouce.',
          'Mode Maintien (Hold) sur L ou R : transformez une gâchette en bascule verrouillable (un appui maintient la garde ou la visée, un second appui relâche).',
        ],
      },
    ],
    faqHeading: 'Questions rapides sur les skins, la triche et les manettes',
    faqItems: [
      {
        question: 'Pourquoi ne puis-je pas déplacer les boutons en Mode Édition avec un skin .deltaskin ?',
        answer:
          'Les skins externes (.deltaskin, .manicskin, .gammaskin) possèdent une illustration fixe dont les zones tactiles sont dessinées au pixel près sur l’image. Pour déplacer ou redimensionner chaque bouton librement, utilisez une coque SéROM ou créez/remixez votre skin dans le Studio sur serom.app/skins.',
      },
      {
        question: 'Comment éviter que le bouton B de ma manette ne quitte le jeu sur Android ?',
        answer:
          'SéROM intercepte automatiquement le signal système Retour envoyé par certaines manettes sur le bouton B afin de ne jamais quitter votre partie par accident. Utilisez le bouton Menu configuré ou L3+R3 pour ouvrir la pause.',
      },
    ],
    relatedHeading: 'Continuer avec les autres guides',
    ctaTitle: 'Envie de personnaliser votre console dès maintenant ?',
    ctaBody:
      'Ouvrez le Studio visuel .seromskin dans votre navigateur ou téléchargez SéROM gratuitement sur Google Play.',
  },
};

const GUIDES_EN: Record<WebGuideSlug, WebGuideDocument> = {
  consoles: {
    slug: 'consoles',
    badge: '11 consoles · Android 60fps',
    title: 'Ad-free PS1, PSP, N64, DS & GBA emulator for Android',
    lead: 'Complete breakdown of all 11 retro systems supported offline by SeROM on Android: native ARM64 cores, recommended formats, zero-copy Android SAF ROM folder streaming and GPU display shaders.',
    readingTime: '5 min read',
    updatedAt: '2026-12',
    tocLabel: 'In this guide',
    sections: [
      {
        id: 'console-matrix',
        heading: 'All 11 supported consoles and file formats',
        paragraphs: [
          'SeROM brings eleven classic retro systems together inside one cohesive, ad-free app with zero paywalls. On Android, every system runs on a native ARM64 C++ Libretro core (16 KB page-aligned for Android 15/16) for smooth 60fps performance and low heat.',
        ],
        table: {
          caption: 'Overview of all 11 SeROM consoles, open-source cores, formats and BIOS',
          headers: ['Console', 'Android Open-Source Core', 'Supported Formats', 'BIOS'],
          rows: [
            [
              'PlayStation Portable (PSP)',
              'PPSSPP v2.0.1 (GLES 3)',
              '.iso, .cso, .chd, .pbp',
              'Free assets bundled',
            ],
            [
              'PlayStation 1 (PS1)',
              'PCSX ReARMed (ARM64)',
              '.chd, .pbp, .cue/.bin, .m3u (+ .sbi)',
              'Built-in HLE BIOS (real BIOS optional)',
            ],
            [
              'Nintendo 64 (N64)',
              'Mupen64Plus-Next (GLES 3)',
              '.z64, .n64, .v64 (+ .zip/.7z)',
              'None required',
            ],
            [
              'Nintendo DS (DS)',
              'melonDS DS (ARM64 JIT)',
              '.nds (+ .zip/.7z)',
              'Built-in FreeBIOS (real BIOS optional)',
            ],
            [
              'Game Boy Advance (GBA)',
              'mGBA',
              '.gba (+ .zip/.7z)',
              'None required',
            ],
            [
              'Game Boy / Color (GB / GBC)',
              'mGBA',
              '.gb, .gbc (+ .zip/.7z)',
              'None required',
            ],
            [
              'Super Nintendo (SNES)',
              'Beetle Supafaust',
              '.sfc, .smc (+ .zip/.7z)',
              'None required',
            ],
            [
              'Nintendo NES',
              'FCEUmm',
              '.nes (+ .zip/.7z)',
              'None required',
            ],
            [
              'Sega Mega Drive / Genesis',
              'BlastEm',
              '.md, .gen, .smd (+ .zip/.7z)',
              'None required',
            ],
            [
              'Sega Game Gear (GG)',
              'Gearsystem',
              '.gg (+ .zip/.7z)',
              'None required',
            ],
          ],
        },
        callout: {
          kind: 'note',
          title: 'Android App vs Lightweight Web Emulator',
          body: 'All 8 cartridge systems (GB, GBC, GBA, DS, NES, SNES, MD, GG) are also playable in your browser at serom.app/en/play. The 3 demanding 3D systems (PSP, PS1 and Nintendo 64) are exclusive to the native Android app for steady 60fps with no browser memory cap.',
        },
      },
      {
        id: 'saf-folder',
        heading: 'Zero-copy ROM folder (Android SAF): built for PS1 and PSP',
        paragraphs: [
          'A single PSP or PS1 disc image often weighs 400 MB to 1.5 GB. Instead of duplicating your entire library into private app storage, SeROM uses Android’s official Storage Access Framework (SAF) to stream ROMs and disc images directly in place via native VFS.',
        ],
        bullets: [
          'Open Settings → Saves & Covers → Link a ROM folder.',
          'SeROM scans up to 3 subfolder levels (e.g. ROMs/PSP, ROMs/PS1, ROMs/GBA) and automatically groups .cue/.bin pairs and .m3u playlists.',
          'Any .zip or .7z file you import later is cleanly extracted into your linked folder instead of inflating hidden app data.',
        ],
        callout: {
          kind: 'tip',
          title: 'Android 11+ tip',
          body: 'Android restricts granting access to the root Downloads directory. Simply create a dedicated subfolder (such as Documents/ROMs or Downloads/ROMs) and link that subfolder in SeROM.',
        },
      },
      {
        id: 'landscape-shaders',
        heading: 'Edge-to-edge landscape mode & 4 GPU display shaders',
        paragraphs: [
          'Every console ships with tailored portrait and landscape shells (such as the Horizon 16:9 layout for PSP, Gamma Dual 4-trigger layout for PS1 and side-by-side DS screens), with true hardware rotation even when Android auto-rotate is off.',
          'Switch live between 4 lightweight GPU display filters from the Pause Menu or Settings:',
        ],
        bullets: [
          'Sharp: crisp, balanced pixel scaling ideal for high-DPI AMOLED displays.',
          'LCD: subtle dot-matrix grid inspired by classic GB, GBC, GBA and DS handhelds.',
          'CRT: smooth retro television scanlines tailored for NES, SNES, Mega Drive and PS1.',
          'Smooth: clean HD upscaling (CUT2 shader) for classic 2D sprites and low-res 3D.',
        ],
      },
      {
        id: 'ad-free-gplv3',
        heading: 'Why 100% local, zero ads and GPLv3 open source?',
        paragraphs: [
          'Many free mobile emulators interrupt quick saves with fullscreen video ads or lock basic tools behind accounts. SeROM takes the opposite stance: zero ads, zero trackers, zero accounts and zero bundled ROMs. The Android source code is publicly available under GPLv3 on GitHub.',
        ],
      },
    ],
    faqHeading: 'Quick questions on all 11 consoles',
    faqItems: [
      {
        question: 'Do I need BIOS files to play PSP, PS1 or Nintendo DS?',
        answer:
          'No to get started: PPSSPP bundles open-source assets, PCSX ReARMed includes a free HLE BIOS and melonDS includes FreeBIOS. For maximum accuracy on a handful of edge-case PS1 or DS titles, you can optionally add your own BIOS files in Settings → Consoles & BIOS.',
      },
      {
        question: 'Can I move and resize touch controls separately in portrait and landscape?',
        answer:
          'Yes: on all built-in SeROM shells, open Pause Menu → Edit layout. The magnetic snap editor lets you move and scale every cluster (including independent L/R triggers and the PSP analog stick) independently for portrait and landscape.',
      },
    ],
    relatedHeading: 'Explore more practical guides',
    ctaTitle: 'Ready to bring all 11 consoles onto your Android phone?',
    ctaBody:
      'Install SeROM for free on Google Play or try the interface immediately with 2 free open-source homebrews in your browser.',
  },

  'saves-ps1': {
    slug: 'saves-ps1',
    badge: 'PS1 · Multi-Disc · Saves',
    title: 'Guide to .sav saves, multi-disc .m3u & PS1 .sbi files',
    lead: 'Everything you need to run PlayStation 1 titles smoothly (PAL LibCrypt .sbi files, .m3u multi-disc swapping, lossless .chd) and safely back up universal .sav, .dsv and PSP Memory Stick saves.',
    readingTime: '6 min read',
    updatedAt: '2026-12',
    tocLabel: 'In this guide',
    sections: [
      {
        id: 'ps1-sbi-libcrypt',
        heading: 'Fixing European (PAL) PS1 black screens: .sbi files (LibCrypt)',
        paragraphs: [
          'If a European (PAL) PlayStation 1 title from around 1999–2001 stalls on a black screen right after boot, the disc image is usually fine: the game checks for LibCrypt copy protection.',
          'Original retail discs stored LibCrypt keys in CD subchannel data that plain .bin or .chd dumps omit. A tiny .sbi companion file (just a few kilobytes) supplies that subchannel table to PCSX ReARMed.',
        ],
        bullets: [
          'Place the matching .sbi file in the same folder as your disc image (.chd, .cue/.bin or .pbp).',
          'SeROM automatically pairs .sbi files either by exact filename (MyRPG (Disc 1).sbi) or by PS1 serial number (e.g. SLES_020.82.sbi), even if your disc file was renamed.',
          'If a known LibCrypt game boots without its .sbi file, SeROM displays a clear hint so you know immediately what is missing.',
        ],
        codeTitle: 'Clean PS1 folder structure inside your linked ROM folder',
        codeBlock:
          'ROMs/PS1/MyRPG/\n' +
          '├── MyRPG.m3u\n' +
          '├── MyRPG (Disc 1).chd\n' +
          '├── MyRPG (Disc 1).sbi    # or SLES_020.82.sbi\n' +
          '├── MyRPG (Disc 2).chd\n' +
          '└── MyRPG (Disc 2).sbi    # or SLES_120.82.sbi',
      },
      {
        id: 'ps1-multi-disc-m3u',
        heading: 'Multi-disc PS1 games (.m3u) & live disc swapping',
        paragraphs: [
          'To avoid cluttering your library with 3 or 4 duplicate entries—and to automatically share one memory card across every disc—group them with a plain-text .m3u playlist.',
        ],
        codeTitle: 'Contents of MyRPG.m3u',
        codeBlock:
          'MyRPG (Disc 1).chd\n' +
          'MyRPG (Disc 2).chd\n' +
          'MyRPG (Disc 3).chd\n' +
          'MyRPG (Disc 4).chd',
        bullets: [
          'When SeROM scans your linked folder, it displays a single clean entry for the complete game and hides individual disc files referenced in the .m3u.',
          'When prompted to insert Disc 2, open Pause Menu → Options → Change disc and pick Disc 2: the swap happens live without restarting.',
        ],
      },
      {
        id: 'chd-vs-cue',
        heading: 'Why .chd (PS1/PSP) and .cso (PSP) beat .cue/.bin and .7z',
        paragraphs: [
          'Choosing the right disc format saves gigabytes of storage and eliminates launch delays:',
        ],
        table: {
          caption: 'PS1 and PSP disc format comparison on SeROM Android',
          headers: ['Format', 'Consoles', 'Pros & Trade-offs'],
          rows: [
            [
              '.chd',
              'PS1 & PSP',
              'Recommended: single lossless file, 30–50% smaller, instant SAF streaming with zero extraction.',
            ],
            [
              '.cso',
              'PSP',
              'Great PSP choice: native compressed ISO streamed directly by PPSSPP.',
            ],
            [
              '.pbp',
              'PS1 & PSP',
              'Compact single-file format (also supports multi-disc PS1 bundles).',
            ],
            [
              '.cue + .bin / .iso',
              'PS1 / PSP',
              '100% compatible, but much larger (keep the .cue file next to all .bin tracks).',
            ],
            [
              '.zip / .7z',
              'Archives',
              'Ideal for compact cartridges (GBA, SNES, N64). Avoid for large PS1/PSP discs due to extraction time.',
            ],
          ],
        },
      },
      {
        id: 'universal-saves',
        heading: 'Universal saves (.sav, .srm, .dsv, PSP) vs save states',
        paragraphs: [
          'SeROM always keeps native in-game saves (battery SRAM / memory cards) cleanly separated from quick save states.',
        ],
        bullets: [
          'Auto-resume: enabled by default so you return to the exact second after a phone call or app switch.',
          'Per-game export/import: open a game’s card (•••) → Saves to export either the universal battery file (.sav / .srm / .dsv / PSP) or a complete .zip bundle including all save states.',
          'Global SAF backup: export your entire library’s saves into a single portable .zip from Settings → Saves & Covers before switching phones.',
        ],
        callout: {
          kind: 'warning',
          title: 'Cross-emulator transfer tip',
          body: 'When moving saves to a PC or another emulator, always use the native in-game save (.sav / .srm / .dsv / PSP SAVEDATA) rather than a save state, which depends on an exact core build.',
        },
      },
    ],
    faqHeading: 'PS1 & saves quick answers',
    faqItems: [
      {
        question: 'Does removing a game from my library delete my saves?',
        answer:
          'Not by default: “Keep my saves” stays checked when removing a game. Saves are tied to the game fingerprint and reattach automatically whenever you re-import it.',
      },
      {
        question: 'Can I import an existing .sav file from another emulator?',
        answer:
          'Yes: open the game card (•••) → Saves → Import and pick your .sav, .srm, .dsv or .zip archive. SeROM verifies it and boots cleanly with your progress.',
      },
    ],
    relatedHeading: 'Explore more practical guides',
    ctaTitle: 'Ready to play your library with zero file duplication?',
    ctaBody:
      'Download SeROM on Google Play and link your ROM folder in seconds.',
  },

  'cheats-skins-gamepad': {
    slug: 'cheats-skins-gamepad',
    badge: '.cht Cheats · Skins · Gamepads',
    title: 'Free .cht cheats, .deltaskin / .seromskin shells & Bluetooth gamepads',
    lead: 'Tailor SeROM to your exact playstyle: unlock free .cht cheat codes with zero paywall, import or design custom skins (.seromskin / .deltaskin) and fine-tune Bluetooth or USB controllers.',
    readingTime: '6 min read',
    updatedAt: '2026-12',
    tocLabel: 'In this guide',
    sections: [
      {
        id: 'cht-cheats',
        heading: 'Using free cheat codes (manual entry & .cht import)',
        paragraphs: [
          'Cheat support on SeROM Android is 100% free and offline. Access it from any game’s card (•••) → Cheats tab, or live mid-game from the Pause Menu → Cheats tile.',
        ],
        bullets: [
          'Manual entry: give your code a label, enter GameShark, Action Replay, Game Genie or CodeBreaker codes and toggle each entry live.',
          '.cht file import: import standard RetroArch .cht files directly; SeROM parses every entry so you can switch on only the ones you want.',
          'One-tap cleanup: disable all active codes or clear the list with confirmation whenever you like.',
        ],
        callout: {
          kind: 'tip',
          title: 'Stability tip',
          body: 'Always create a quick save state before enabling an untested cheat code. Combining multiple memory-modifying cheats can occasionally freeze older games.',
        },
      },
      {
        id: 'custom-skins',
        heading: 'Importing or designing skins (.seromskin, .deltaskin, .manicskin, .gammaskin)',
        paragraphs: [
          'Alongside the 7 built-in shells (including transparent Minimal), SeROM Android includes a free “Custom” slot right in the shell grid (Settings → Shells & Touch and Pause Menu → Shell & Settings).',
        ],
        bullets: [
          'Multi-format support: import .seromskin (native SeROM), .deltaskin (Delta), .manicskin (Manic EMU) and .gammaskin (Gamma) files—including vector PDF artwork and asymmetric dual-screen Nintendo DS skins with calibrated touch.',
          'Online Gallery & Visual Studio: browse community skins or build your own in the browser at serom.app/en/skins (luxury textures, mandatory MENU button with burger icon, per-button colors & custom PNGs, magnetic alignment guides and safe local Remix).',
          'Live Web testing: skins for all 8 cartridge consoles (GBA, GBC, GB, DS, SNES, NES, MD, GG) can be tested live on real games right inside serom.app/en/play.',
        ],
        callout: {
          kind: 'note',
          title: 'Zero-risk skin archive sanitization',
          body: 'Both the official Skins Gallery and the Web emulator strictly reject SVG, HTML, scripts and executables, check binary image magic bytes and re-encode every bitmap through Canvas into a fresh PNG.',
        },
      },
      {
        id: 'bluetooth-usb-gamepads',
        heading: 'Bluetooth & USB controllers: remapping, bonus shortcuts & 2 players',
        paragraphs: [
          'Standard Bluetooth and USB-C gamepads (Xbox, PlayStation DualSense/DualShock, Nintendo Switch Pro/Joy-Con, 8BitDo, Backbone, Razer Kishi…) connect on first press and automatically hide on-screen controls for clean fullscreen play.',
        ],
        bullets: [
          'One-tap presets: switch instantly between Xbox/PlayStation and Nintendo/Switch face-button conventions without manually rebinding everything.',
          'Per-console remapping & deadzone: customize N64, PS1, PSP or 6-button Mega Drive bindings individually and dial out analog stick drift.',
          '5 bonus button shortcuts: map Pause Menu, 2x Fast-Forward, Quick Save, L+R Combo or Hold directly to rear paddles or extra buttons.',
          'Local 2-player (P1 / P2): connect two controllers on Android for couch co-op on NES, SNES, Mega Drive, N64 and PS1.',
          'Universal fallback: L3+R3 or SELECT+START always open the SeROM Pause Menu even without a dedicated Menu button.',
        ],
      },
      {
        id: 'combo-lr-hold',
        heading: 'Touch shortcuts for action games: L+R Combo & Hold mode',
        paragraphs: [
          'Fast action titles on PSP or GBA often ask you to press L+R simultaneously to dodge or hold a shoulder trigger while moving. SeROM’s Touch Edit Mode makes this effortless with two thumbs:',
        ],
        bullets: [
          'L+R Combo button: enable a movable extra touch pill that triggers both L and R at once with a single tap.',
          'Trigger Hold lock: turn L or R into a toggle lock (tap once to hold guard/aim, tap again to release).',
        ],
      },
    ],
    faqHeading: 'Quick answers on skins, cheats & controllers',
    faqItems: [
      {
        question: 'Why is Touch Layout Editing disabled while using a .deltaskin file?',
        answer:
          'Third-party skins (.deltaskin, .manicskin, .gammaskin) bake controls into a fixed artwork image. To move or scale individual buttons freely, switch to a built-in SeROM shell or create/remix a .seromskin in the Studio at serom.app/en/skins.',
      },
      {
        question: 'How do I stop my controller’s B button from exiting the game on Android?',
        answer:
          'SeROM automatically intercepts the Android Back event sent by certain controllers on button B so you never exit a game accidentally. Use your mapped Menu shortcut or L3+R3 to open pause.',
      },
    ],
    relatedHeading: 'Explore more practical guides',
    ctaTitle: 'Ready to customize your retro handheld?',
    ctaBody:
      'Open the online .seromskin visual Studio in your browser or install SeROM for free on Google Play.',
  },
};

export function getWebGuide(
  slug: WebGuideSlug,
  lang: ResolvedLanguage
): WebGuideDocument {
  return lang === 'en' ? GUIDES_EN[slug] : GUIDES_FR[slug];
}

export function getAllWebGuides(lang: ResolvedLanguage): WebGuideDocument[] {
  const dict = lang === 'en' ? GUIDES_EN : GUIDES_FR;
  return [dict.consoles, dict['saves-ps1'], dict['cheats-skins-gamepad']];
}
