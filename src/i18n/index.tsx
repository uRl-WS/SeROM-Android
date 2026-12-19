/**
 * @author Thomas Perrot <thomas.perrot35@gmail.com>
 * @copyright Copyright (c) 2026 Thomas Perrot. All rights reserved.
 * @license GPL-3.0-or-later
 */

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  type ReactNode,
} from 'react';
import type {
  AppLanguage,
  ConsoleId,
  ResolvedLanguage,
  ShellThemeId,
} from '../types/serom';

export function resolveAppLanguage(pref: AppLanguage): ResolvedLanguage {
  if (pref === 'fr' || pref === 'en') return pref;
  if (typeof navigator !== 'undefined') {
    const raw =
      (Array.isArray(navigator.languages) && navigator.languages[0]) ||
      navigator.language ||
      'fr';
    return raw.toLowerCase().startsWith('fr') ? 'fr' : 'en';
  }
  return 'fr';
}

export interface TranslationCatalog {
  common: {
    closeWindow: string;
    cancel: string;
    confirm: string;
    delete: string;
    no: string;
    apply: string;
    menu: string;
    play: string;
    resume: string;
    retry: string;
    done: string;
    load: string;
    loading: string;
    deleting: string;
    saving: string;
    autoSaveBadge: string;
    newBadge: string;
  };
  library: {
    addRom: string;
    importingShort: string;
    openSettings: string;
    loadingCollection: string;
    emptyIconAlt: string;
    emptyTitle: string;
    emptyCopyBefore: string;
    emptyCopyAfter: string;
    chooseFiles: string;
    footnoteAndroid: string;
    footnoteWeb: string;
    collectionTitle: string;
    cartridgeCount: (n: number) => string;
    consolesCount: (n: number) => string;
    consolesInfoTitle: (n: number) => string;
    viewGrid: string;
    viewCompact: string;
    viewList: string;
    viewNextCompact: string;
    viewNextList: string;
    viewNextGrid: string;
    viewAria: (current: string, next: string) => string;
    filterByConsole: string;
    allConsoles: string;
    searchPlaceholder: string;
    searchAria: string;
    noResultsTitle: string;
    noResultsCopy: string;
    showAllCollection: string;
    savedIndicator: string;
    launchGame: (title: string) => string;
    optionsForGame: (title: string) => string;
    footerLocal: (consoles: string) => string;
    footerDragHint: string;
    dropTitle: string;
    dropSubtitle: (n: number) => string;
  };
  settings: {
    title: string;
    tabsAria: string;
    tabs: {
      style: string;
      game: string;
      consoles: string;
      controls: string;
      licenses: string;
    };
    appearanceTitle: string;
    languageTitle: string;
    languageDesc: string;
    languageAuto: string;
    languageFr: string;
    languageEn: string;
    themeTitle: string;
    themeDesc: string;
    themeSystem: string;
    themeLight: string;
    themeDark: string;
    autoCoversTitle: string;
    autoCoversDesc: string;
    autoCoversAria: string;
    missingCoversTitle: string;
    missingCoversDesc: (n: number) => string;
    searchCoversBtn: string;
    defaultShellTitle: string;
    screenAndFeelTitle: string;
    screenFilterTitle: string;
    screenFilterDesc: string;
    filterSharp: string;
    filterLcd: string;
    filterSoft: string;
    autoSaveTitle: string;
    autoSaveDesc: string;
    autoSaveAria: string;
    hapticsTitle: string;
    hapticsDesc: string;
    hapticsAria: string;
    uiSoundsTitle: string;
    uiSoundsDesc: string;
    uiSoundsAria: string;
    supportedConsolesTitle: (n: number) => string;
    supportedConsolesDescBefore: string;
    supportedConsolesDescAfter: string;
    dsSystemFilesTitle: string;
    biosArm7: string;
    biosArm9: string;
    dsFirmware: string;
    installed: string;
    importBtn: string;
    removeBiosAria: (fileName: string) => string;
    gamepadsTitle: string;
    gamepadsDesc: string;
    keyboardTitle: string;
    kbdDirections: string;
    kbdDirectionsKey: string;
    kbdButtonsAB: string;
    kbdButtonsXY: string;
    kbdShoulders: string;
    kbdStartSelect: string;
    kbdStartSelectKey: string;
    kbdFastMenu: string;
    kbdFastMenuKey: string;
    privacyNoteStrong: string;
    privacyNoteBody: string;
    licensesTitle: string;
    activePlatformLabel: string;
    platformAndroid: string;
    platformWeb: string;
    licensesIntro: string;
    brandNoteStrong: string;
    brandNoteBody: string;
  };
  gameOptions: {
    playTime: string;
    startFresh: string;
    saveStatesTitle: (n: number) => string;
    resumeStateAria: (label: string) => string;
    deleteStateAria: string;
    displayName: string;
    coverTitle: string;
    searchingCover: string;
    fetchOfficialCover: string;
    myImage: string;
    seromCartridge: string;
    shellForGame: string;
    universalSaveTitle: string;
    sramPresent: string;
    sramAbsent: string;
    importSram: string;
    exportSram: string;
    removeCartridge: string;
    confirmDelete: string;
    keepSavesLabel: string;
    keepSavesDescKeep: string;
    keepSavesDescDelete: string;
  };
  inGameMenu: {
    ariaLabel: (title: string) => string;
    backToMenu: string;
    statesTitle: string;
    optionsTitle: string;
    closeMenu: string;
    savingShort: string;
    saveTile: string;
    loadTile: string;
    fastActive: (speed: number) => string;
    fastIdle: (speed: number) => string;
    dsBoth: string;
    dsTop: string;
    dsBottom: string;
    md6Btn: string;
    md3Btn: string;
    n64Stick: string;
    n64Dpad: string;
    landscape: string;
    portrait: string;
    capturingShort: string;
    captureTile: string;
    exitFullscreen: string;
    fullscreen: string;
    controlsAndScreen: string;
    shellAndOptions: string;
    confirmLoadTitle: string;
    confirmDeleteTitle: string;
    confirmStateDate: (date: string, time: string) => string;
    confirmAutoStateDate: (date: string, time: string) => string;
    confirmLoadWarning: string;
    confirmDeleteWarning: string;
    creatingState: string;
    createNewState: string;
    emptyStatesHint: string;
    loadStateAria: (label: string) => string;
    liveShellTitle: string;
    dsDisplayLabel: string;
    n64RenderLabel: string;
    n64RenderAuto: string;
    n64RenderFast: string;
    n64RenderCompat: string;
    screenFilterLabel: string;
    hapticsLabel: string;
    uiSoundsLabel: string;
    autoSaveLabel: string;
    landscapeShell: string;
    portraitShell: string;
    idealFit: string;
    cartridgeSaveTitle: string;
    exportSram: string;
    importSram: string;
    restartConsole: string;
    returnToLibrary: string;
    unmute: string;
    mute: string;
    switchToLandscape: string;
    switchToPortrait: string;
    resumeGame: string;
    pauseGame: string;
  };
  player: {
    loadingCore: (shortName: string) => string;
    launchFailed: string;
    dsBiosHint: string;
    cartridgeNotFound: string;
    cannotStartEmulator: string;
    pausedBadge: string;
    pausedBadgeTitle: string;
    disableFastForwardAria: (speed: number) => string;
    disableFastForwardTitle: string;
    editorAria: string;
    editorDragTitle: string;
    editorShowPanel: string;
    editorHidePanel: string;
    editorNormalOpacity: string;
    editorTransparentMode: string;
    editorResetIdeal: string;
    editorButtonSize: string;
    editorScreenSize: string;
    groupDpad: string;
    groupAnalogStick: string;
    groupAbxy: string;
    groupMd3: string;
    groupMd6: string;
    groupGg12: string;
    groupN64: string;
    groupAb: string;
    groupShoulders: string;
    groupShouldersN64: string;
    groupStartMenu: string;
    groupStartSelect: string;
    exitDialogTitle: string;
    exitNoQuickSaveStrong: string;
    exitNoQuickSaveRest: string;
    exitLastQuickSaveBefore: string;
    exitLastQuickSaveAfter: string;
    savingBeforeExit: string;
    saveAndExit: string;
    continuePlaying: string;
    exitWithoutSaving: string;
    dpadAria: string;
    analogStickAria: string;
    actionButtonsAria: string;
    buttonLabel: (name: string) => string;
    shouldersAria: string;
    systemButtonsAria: string;
    openSeromMenuAria: string;
  };
  toasts: {
    biosSaved: (fileName: string) => string;
    biosRemoved: (fileName: string) => string;
    extractingFile: (fileName: string) => string;
    loadingFile: (fileName: string) => string;
    importError: string;
    androidImporting: string;
    androidImportError: string;
    romAddedOne: string;
    romAddedMany: (n: number) => string;
    romAddedRestoredOne: string;
    romAddedRestoredMany: (n: number) => string;
    romAlreadyInLibrary: string;
    titleUpdated: string;
    coverUpdated: string;
    imageNotSupported: string;
    noCoverFound: string;
    officialCoverFound: string;
    searchingCovers: string;
    coversFound: (n: number) => string;
    noExtraCoverFound: string;
    seromCartridgeRestored: string;
    shellAssigned: string;
    sramImported: string;
    sramNoneToExport: string;
    sramShareTitle: string;
    sramReadyToShare: string;
    sramExported: string;
    romRemoved: string;
    romRemovedKeptSaves: string;
    stateLoaded: string;
    stateLoadOnStartError: string;
    autoResumed: string;
    fastForwardOn: (speed: number) => string;
    normalSpeed: string;
    dsBothToast: string;
    dsTopToast: string;
    dsBottomToast: string;
    gameResumed: string;
    gamePaused: string;
    fullscreenPwaTip: string;
    landscapeToast: string;
    portraitToast: string;
    captureUnavailable: string;
    captureReadyToShare: string;
    captureFailed: string;
    captureShareTitle: string;
    captureSaved: string;
    idealFitApplied: string;
    layoutSaved: string;
    quickSaveCreated: string;
    quickSaveFailed: (detail: string) => string;
    stateLoadFailed: string;
    stateDeleted: string;
    sramNoneInGame: string;
    sramImportedRestarting: string;
    soundMuted: string;
    soundUnmuted: string;
    md6BtnEnabled: string;
    md3BtnEnabled: string;
    n64StickEnabled: string;
    n64DpadEnabled: string;
    consoleRestarted: string;
    lastExitStateLabel: string;
    snapshotLabel: (n: number) => string;
  };
  consoles: Record<ConsoleId, { label: string; bezelCaption: string }>;
  shells: Record<ShellThemeId, string>;
  licenses: {
    android: { name: string; license: string; role: string }[];
    web: { name: string; license: string; role: string }[];
  };
  privacyPolicyLabel: string;
  androidSourceCodeLabel: string;
  webCompanion: {
    backToOverview: string;
    noticeTitle: string;
    noticeBody: string;
    discoverAndroid: string;
  };
  landing: {
    navAria: string;
    navConsoles: string;
    navCompare: string;
    navPrivacy: string;
    navOpenWeb: string;
    menuButtonLabel: string;
    heroTitle: string;
    heroSubtitle: string;
    ctaAndroidComing: string;
    ctaAndroidReady: string;
    ctaTryWeb: string;
    stageHint: string;
    stageModeN64: string;
    stageModeDs: string;
    stageShellAria: string;
    stagePlayNote: string;
    demoTitle: string;
    demoSubtitle: string;
    demoBadge: string;
    demoPlayAria: string;
    demoCaption: string;
    consolesTitle: string;
    consolesIntro: string;
    consolesAndroidOnlyNote: string;
    consoleItems: {
      code: string;
      name: string;
      detail: string;
      androidOnly?: boolean;
    }[];
    featuresTitle: string;
    features: { title: string; body: string }[];
    compareTitle: string;
    compareIntro: string;
    compareCaption: string;
    compareColCriterion: string;
    compareColAndroid: string;
    compareColWeb: string;
    compareRows: { criterion: string; android: string; web: string }[];
    closingTitle: string;
    closingBody: string;
    closingWebLink: string;
    footerNote: string;
    footerPrivacy: string;
    footerWebApp: string;
  };
}

const FR: TranslationCatalog = {
  common: {
    closeWindow: 'Fermer la fenêtre',
    cancel: 'Annuler',
    confirm: 'Confirmer',
    delete: 'Supprimer',
    no: 'Non',
    apply: 'Valider',
    menu: 'Menu',
    play: 'Jouer',
    resume: 'Reprendre',
    retry: 'Réessayer',
    done: 'Terminer',
    load: 'Charger',
    loading: 'Chargement...',
    deleting: 'Suppression...',
    saving: 'Enregistrement...',
    autoSaveBadge: 'Reprise auto',
    newBadge: 'Nouveau',
  },
  library: {
    addRom: 'Ajouter une ROM',
    importingShort: 'Import...',
    openSettings: 'Ouvrir les réglages',
    loadingCollection: 'Chargement de la collection...',
    emptyIconAlt: 'Icône SéROM',
    emptyTitle: 'Injectez vos propres cartouches',
    emptyCopyBefore: 'Importez vos cartouches ou archives ',
    emptyCopyAfter: ' pour jouer dans une coque néo-rétro sur mesure.',
    chooseFiles: 'Choisir des fichiers',
    footnoteAndroid:
      '100 % local sur votre appareil · Aucun jeu ni BIOS fourni · Sauvegardes .sav / .srm / .dsv compatibles',
    footnoteWeb:
      '100 % local dans votre navigateur · Aucun jeu ni BIOS fourni · Sauvegardes .sav / .srm / .dsv compatibles',
    collectionTitle: 'Collection',
    cartridgeCount: (n) => `${n} ${n > 1 ? 'cartouches' : 'cartouche'}`,
    consolesCount: (n) => `${n} consoles`,
    consolesInfoTitle: (n) => `Voir les ${n} consoles et formats compatibles`,
    viewGrid: 'Carré',
    viewCompact: 'Petit',
    viewList: 'Liste',
    viewNextCompact: 'Passer en affichage plus petit',
    viewNextList: 'Passer en affichage liste',
    viewNextGrid: 'Revenir au format carré',
    viewAria: (current, next) => `Affichage : ${current}. ${next}`,
    filterByConsole: 'Filtrer par console',
    allConsoles: 'Toutes',
    searchPlaceholder: 'Rechercher...',
    searchAria: 'Rechercher une cartouche',
    noResultsTitle: 'Aucun résultat',
    noResultsCopy:
      'Aucune cartouche ne correspond à ce filtre dans votre collection.',
    showAllCollection: 'Afficher toute la collection',
    savedIndicator: 'Sauvegarde enregistrée',
    launchGame: (title) => `Lancer ${title}`,
    optionsForGame: (title) => `Options pour ${title}`,
    footerLocal: (consoles) => `SéROM · 100 % local (${consoles})`,
    footerDragHint: "Glissez une ROM n'importe où pour l'ajouter",
    dropTitle: 'Relâchez pour injecter dans SéROM',
    dropSubtitle: (n) => `${n} consoles compatibles · Cartouches, .zip et .7z`,
  },
  settings: {
    title: 'Réglages',
    tabsAria: 'Sections des réglages',
    tabs: {
      style: 'Style',
      game: 'Jeu',
      consoles: 'Consoles',
      controls: 'Contrôles',
      licenses: 'Licences',
    },
    appearanceTitle: 'Apparence',
    languageTitle: 'Langue',
    languageDesc: 'Suit la langue de votre appareil par défaut',
    languageAuto: 'Auto',
    languageFr: 'Français',
    languageEn: 'English',
    themeTitle: "Thème de l'interface",
    themeDesc: 'Suit votre appareil par défaut',
    themeSystem: 'Système',
    themeLight: 'Clair',
    themeDark: 'Sombre',
    autoCoversTitle: 'Jaquettes automatiques',
    autoCoversDesc: "Récupère la jaquette à l'ajout et la garde hors-ligne",
    autoCoversAria: 'Activer la recherche automatique de jaquettes',
    missingCoversTitle: 'Jaquettes manquantes',
    missingCoversDesc: (n) =>
      `${n} ${
        n > 1
          ? 'jeux utilisent la cartouche SéROM'
          : 'jeu utilise la cartouche SéROM'
      }`,
    searchCoversBtn: 'Rechercher',
    defaultShellTitle: 'Coque par défaut',
    screenAndFeelTitle: 'Écran et sensations',
    screenFilterTitle: 'Rendu vidéo',
    screenFilterDesc: 'Aspect des pixels de la console',
    filterSharp: 'Pixels nets',
    filterLcd: 'Grille LCD',
    filterSoft: 'Adouci',
    autoSaveTitle: 'Reprise automatique',
    autoSaveDesc:
      'Sauvegarde et reprend votre partie exactement où vous l’avez quittée (1 emplacement par jeu)',
    autoSaveAria: 'Activer la reprise automatique',
    hapticsTitle: 'Retour haptique',
    hapticsDesc: 'Légère vibration tactile sur les boutons',
    hapticsAria: 'Activer le retour haptique',
    uiSoundsTitle: "Sons de l'interface",
    uiSoundsDesc: 'Retours sonores lors des actions',
    uiSoundsAria: "Activer les sons de l'interface",
    supportedConsolesTitle: (n) => `Consoles compatibles (${n})`,
    supportedConsolesDescBefore: 'Import direct ou depuis une archive ',
    supportedConsolesDescAfter: ' (zéro BIOS requis sauf certains jeux DS).',
    dsSystemFilesTitle: 'Fichiers système DS (optionnels)',
    biosArm7: 'BIOS ARM7',
    biosArm9: 'BIOS ARM9',
    dsFirmware: 'Micrologiciel DS',
    installed: 'Installé',
    importBtn: 'Importer',
    removeBiosAria: (fileName) => `Retirer ${fileName}`,
    gamepadsTitle: 'Manettes Bluetooth & USB',
    gamepadsDesc:
      'Les manettes Bluetooth et USB (Xbox, PlayStation, 8BitDo, Switch Pro, Backbone, etc.) sont détectées automatiquement dès qu’elles sont connectées.',
    keyboardTitle: 'Commandes clavier (ordinateur)',
    kbdDirections: 'Directions',
    kbdDirectionsKey: 'Flèches',
    kbdButtonsAB: 'Boutons A / B',
    kbdButtonsXY: 'Boutons X / Y',
    kbdShoulders: 'Gâchettes L / R',
    kbdStartSelect: 'START / SELECT',
    kbdStartSelectKey: 'Entrée / Maj',
    kbdFastMenu: 'Avance rapide / Menu',
    kbdFastMenuKey: 'Espace / Échap',
    privacyNoteStrong: '100 % local et privé :',
    privacyNoteBody:
      'SéROM ne contient aucune ROM ni aucun BIOS. Tous vos fichiers, jaquettes et sauvegardes restent stockés uniquement sur cet appareil.',
    licensesTitle: 'Licences & logiciels libres',
    activePlatformLabel: 'Plateforme active :',
    platformAndroid: 'Application Android',
    platformWeb: 'Application Web',
    licensesIntro:
      'SéROM est conçu sans publicité, sans traceur et sans aucune ROM ni aucun BIOS inclus.',
    brandNoteStrong: 'Marque & conformité :',
    brandNoteBody:
      'Le nom SéROM, le logo et les créations visuelles associées sont réservés. Les composants tiers conservent leurs licences open-source respectives et leurs sources correspondantes sont mises à disposition conformément à leurs termes.',
  },
  gameOptions: {
    playTime: 'Temps de jeu',
    startFresh: 'Depuis le début',
    saveStatesTitle: (n) => `Instantanés (${n})`,
    resumeStateAria: (label) => `Reprendre l'instantané ${label}`,
    deleteStateAria: 'Supprimer cet instantané',
    displayName: 'Nom affiché',
    coverTitle: 'Jaquette',
    searchingCover: 'Recherche de la jaquette...',
    fetchOfficialCover: 'Rechercher la jaquette officielle',
    myImage: 'Mon image',
    seromCartridge: 'Cartouche SéROM',
    shellForGame: 'Coque pour ce jeu',
    universalSaveTitle: 'Sauvegarde universelle (.sav / .srm / .dsv)',
    sramPresent: 'Une sauvegarde de cartouche est enregistrée pour ce jeu.',
    sramAbsent: 'Aucune sauvegarde cartouche encore enregistrée pour ce jeu.',
    importSram: 'Importer .sav / .dsv',
    exportSram: 'Exporter .sav',
    removeCartridge: 'Retirer cette cartouche',
    confirmDelete: 'Confirmer la suppression',
    keepSavesLabel: 'Conserver les sauvegardes (.sav et instantanés)',
    keepSavesDescKeep:
      'Elles seront automatiquement restaurées si vous réimportez ce jeu plus tard.',
    keepSavesDescDelete:
      'La sauvegarde cartouche et tous les instantanés de ce jeu seront définitivement supprimés.',
  },
  inGameMenu: {
    ariaLabel: (title) => `Menu en jeu — ${title}`,
    backToMenu: 'Retour au menu principal',
    statesTitle: 'Instantanés',
    optionsTitle: 'Coque & Réglages',
    closeMenu: 'Fermer le menu',
    savingShort: 'Enregistrement...',
    saveTile: 'Sauvegarder',
    loadTile: 'Charger',
    fastActive: (speed) => `Rapide ×${speed}`,
    fastIdle: (speed) => `Avance ×${speed}`,
    dsBoth: '2 écrans',
    dsTop: 'Écran haut',
    dsBottom: 'Écran bas',
    md6Btn: '6 boutons',
    md3Btn: '3 boutons',
    n64Stick: 'Stick 3D',
    n64Dpad: 'Croix dir.',
    landscape: 'Horizontal',
    portrait: 'Vertical',
    capturingShort: 'Capture...',
    captureTile: 'Capture',
    exitFullscreen: 'Quitter plein écran',
    fullscreen: 'Plein écran',
    controlsAndScreen: 'Touches & Écran',
    shellAndOptions: 'Coque & Options',
    confirmLoadTitle: 'Charger cette partie ?',
    confirmDeleteTitle: 'Supprimer cet instantané ?',
    confirmStateDate: (date, time) => `Instantané du ${date} à ${time}.`,
    confirmAutoStateDate: (date, time) =>
      `Reprise automatique du ${date} à ${time}.`,
    confirmLoadWarning:
      'La progression non sauvegardée de la partie en cours sera remplacée.',
    confirmDeleteWarning:
      'Cette action est définitive et supprimera cet instantané.',
    creatingState: 'Création en cours...',
    createNewState: 'Créer un nouvel instantané',
    emptyStatesHint:
      'Aucun instantané enregistré pour ce jeu. Créez-en un pour reprendre votre partie à la seconde près.',
    loadStateAria: (label) => `Charger l'instantané ${label}`,
    liveShellTitle: 'Coque en direct',
    dsDisplayLabel: 'Affichage DS',
    n64RenderLabel: 'Moteur 3D N64 (par jeu)',
    n64RenderAuto: 'Auto',
    n64RenderFast: 'Rapide',
    n64RenderCompat: 'Compatibilité',
    screenFilterLabel: "Rendu de l'écran",
    hapticsLabel: 'Retour haptique',
    uiSoundsLabel: "Sons de l'interface",
    autoSaveLabel: 'Reprise automatique',
    landscapeShell: 'Coque horizontale',
    portraitShell: 'Coque verticale',
    idealFit: 'Forme idéale',
    cartridgeSaveTitle: 'Sauvegarde cartouche (.sav / .srm / .dsv)',
    exportSram: 'Exporter .sav',
    importSram: 'Importer .sav / .dsv',
    restartConsole: 'Redémarrer la console',
    returnToLibrary: 'Revenir à la collection',
    unmute: 'Réactiver le son',
    mute: 'Couper le son',
    switchToLandscape: 'Passer en coque horizontale',
    switchToPortrait: 'Passer en coque verticale',
    resumeGame: 'Reprendre la partie',
    pauseGame: 'Mettre en pause',
  },
  player: {
    loadingCore: (shortName) => `Chargement du sérum ${shortName}...`,
    launchFailed: 'Lecture impossible',
    dsBiosHint:
      'Pour certains jeux DS, importez vos propres fichiers système dans Réglages.',
    cartridgeNotFound: 'Cartouche introuvable dans le stockage local.',
    cannotStartEmulator: "Impossible de démarrer l'émulateur.",
    pausedBadge: 'En pause · Reprendre',
    pausedBadgeTitle: 'Cliquer pour reprendre la partie',
    disableFastForwardAria: (speed) => `Désactiver l'avance rapide ×${speed}`,
    disableFastForwardTitle: 'Cliquer pour revenir en vitesse normale',
    editorAria: 'Éditeur de touches',
    editorDragTitle: 'Glisser pour déplacer cette fenêtre',
    editorShowPanel: 'Rendre la fenêtre plus visible',
    editorHidePanel: 'Rendre la fenêtre transparente',
    editorNormalOpacity: 'Opacité normale',
    editorTransparentMode: 'Mode transparent',
    editorResetIdeal: 'Réinitialiser en forme idéale',
    editorButtonSize: 'Taille touche',
    editorScreenSize: 'Écran',
    groupDpad: 'Croix',
    groupAnalogStick: 'Stick 3D & Croix',
    groupAbxy: 'Boutons X / Y / A / B',
    groupMd3: 'Boutons A / B / C',
    groupMd6: 'Boutons 6 touches',
    groupGg12: 'Boutons 1 / 2',
    groupN64: 'Boutons Z / B / A & C',
    groupAb: 'Boutons A / B',
    groupShoulders: 'Gâchettes L / R',
    groupShouldersN64: 'Gâchettes L / Z / R',
    groupStartMenu: 'START / Menu',
    groupStartSelect: 'START / SELECT',
    exitDialogTitle: 'Quitter la partie ?',
    exitNoQuickSaveStrong: 'Aucune sauvegarde rapide',
    exitNoQuickSaveRest:
      " n'a été enregistrée pendant cette session. Si vous n'avez pas sauvegardé dans le jeu, votre progression en cours sera perdue.",
    exitLastQuickSaveBefore: 'Votre dernière sauvegarde rapide date de ',
    exitLastQuickSaveAfter: ' min. Voulez-vous enregistrer avant de quitter ?',
    savingBeforeExit: 'Sauvegarde en cours...',
    saveAndExit: 'Sauvegarder et quitter',
    continuePlaying: 'Continuer',
    exitWithoutSaving: 'Quitter sans sauver',
    dpadAria: 'Croix directionnelle',
    analogStickAria: 'Stick analogique 64 bits',
    actionButtonsAria: "Boutons d'action",
    buttonLabel: (name) => `Bouton ${name}`,
    shouldersAria: 'Gâchettes L et R',
    systemButtonsAria: 'Commandes système',
    openSeromMenuAria: 'Ouvrir le menu SéROM',
  },
  toasts: {
    biosSaved: (fileName) => `${fileName} enregistré localement`,
    biosRemoved: (fileName) => `${fileName} retiré`,
    extractingFile: (fileName) => `Extraction de ${fileName}...`,
    loadingFile: (fileName) => `Chargement de ${fileName}...`,
    importError: "Erreur lors de l'import.",
    androidImporting: 'Importation depuis Android...',
    androidImportError: "Erreur lors de l'import Android.",
    romAddedOne: 'Cartouche injectée dans SéROM',
    romAddedMany: (n) => `${n} cartouches injectées`,
    romAddedRestoredOne: 'Cartouche injectée · Sauvegardes retrouvées',
    romAddedRestoredMany: (n) =>
      `${n} cartouches injectées · Sauvegardes retrouvées`,
    romAlreadyInLibrary: 'Cartouche déjà présente dans votre collection',
    titleUpdated: 'Titre mis à jour',
    coverUpdated: 'Jaquette mise à jour',
    imageNotSupported: 'Image non prise en charge',
    noCoverFound: 'Aucune jaquette trouvée pour ce titre',
    officialCoverFound: 'Jaquette officielle trouvée',
    searchingCovers: 'Recherche des jaquettes en cours...',
    coversFound: (n) => `${n} ${n > 1 ? 'jaquettes trouvées' : 'jaquette trouvée'}`,
    noExtraCoverFound: 'Aucune jaquette supplémentaire trouvée',
    seromCartridgeRestored: 'Cartouche SéROM rétablie',
    shellAssigned: 'Coque associée à ce jeu',
    sramImported: 'Sauvegarde .sav / .srm importée',
    sramNoneToExport: 'Aucune sauvegarde à exporter pour ce jeu',
    sramShareTitle: 'Partager ou enregistrer la sauvegarde',
    sramReadyToShare: 'Sauvegarde .sav prête au partage',
    sramExported: 'Sauvegarde .sav exportée',
    romRemoved: 'Cartouche retirée',
    romRemovedKeptSaves: 'Cartouche retirée (sauvegardes conservées)',
    stateLoaded: 'Instantané chargé',
    stateLoadOnStartError: "Impossible de charger l'instantané au démarrage",
    autoResumed: 'Partie reprise automatiquement',
    fastForwardOn: (speed) => `Avance rapide ×${speed}`,
    normalSpeed: 'Vitesse normale',
    dsBothToast: 'Double écran DS',
    dsTopToast: 'Écran supérieur en grand',
    dsBottomToast: 'Écran tactile en grand',
    gameResumed: 'Partie reprise',
    gamePaused: 'Partie en pause',
    fullscreenPwaTip:
      "Astuce : installez SéROM sur votre écran d'accueil pour le plein écran",
    landscapeToast: 'Coque horizontale',
    portraitToast: 'Coque verticale',
    captureUnavailable: 'Capture impossible pour le moment',
    captureReadyToShare: 'Capture prête au partage',
    captureFailed: 'Impossible de capturer cet écran',
    captureShareTitle: 'Partager ou enregistrer la capture',
    captureSaved: "Capture d'écran enregistrée",
    idealFitApplied: 'Forme idéale appliquée',
    layoutSaved: 'Disposition enregistrée',
    quickSaveCreated: 'Sauvegarde rapide créée',
    quickSaveFailed: (detail) =>
      `Impossible de créer la sauvegarde rapide${detail}`,
    stateLoadFailed: 'Impossible de charger cet instantané',
    stateDeleted: 'Instantané supprimé',
    sramNoneInGame: 'Aucune sauvegarde cartouche à exporter pour ce jeu',
    sramImportedRestarting: 'Sauvegarde importée, redémarrage de la cartouche',
    soundMuted: 'Son coupé',
    soundUnmuted: 'Son rétabli',
    md6BtnEnabled: 'Manette Mega Drive 6 boutons activée',
    md3BtnEnabled: 'Manette Mega Drive 3 boutons activée',
    n64StickEnabled: 'Stick analogique N64 activé',
    n64DpadEnabled: 'Croix directionnelle N64 activée',
    consoleRestarted: 'Console redémarrée',
    lastExitStateLabel: 'Dernière sortie',
    snapshotLabel: (n) => `Instantané ${n}`,
  },
  consoles: {
    gb: { label: 'Portable 8 bits', bezelCaption: 'MATRICE 8-BIT · SÉROM' },
    gbc: { label: 'Portable Couleur', bezelCaption: 'COULEUR · SÉROM' },
    gba: { label: 'Portable 32 bits', bezelCaption: 'SÉROM · 32-BIT' },
    ds: { label: 'Double Écran', bezelCaption: 'SÉROM · DOUBLE ÉCRAN' },
    nes: { label: 'Salon 8 bits', bezelCaption: 'SÉROM · SALON 8-BIT' },
    snes: { label: 'Super 16 bits', bezelCaption: 'SÉROM · SUPER 16-BIT' },
    md: { label: 'Mega 16 bits', bezelCaption: 'SÉROM · MEGA 16-BIT' },
    gg: {
      label: 'Portable Couleur 8 bits',
      bezelCaption: 'SÉROM · PORTABLE GG',
    },
    n64: {
      label: 'Salon 64 bits 3D',
      bezelCaption: 'SÉROM · 64-BIT 3D',
    },
  },
  shells: {
    'serum-lime': 'Sérum Lime',
    'labo-89': 'Labo 89',
    'corail-pop': 'Corail Pop',
    'atomic-fume': 'Fumé Translucide',
    'indigo-pop': 'Indigo Arcade',
    obsidienne: 'Obsidienne',
  },
  licenses: {
    android: [
      {
        name: 'LibretroDroid',
        license: 'GPLv3',
        role: 'Moteur d’émulation natif OpenGL ES / C++ ARM64',
      },
      {
        name: 'mGBA',
        license: 'MPL-2.0',
        role: 'Émulation GB / GBC / GBA',
      },
      {
        name: 'melonDS DS',
        license: 'GPLv3+',
        role: 'Émulation double écran DS avec JIT ARM64 et FreeBIOS intégré',
      },
      {
        name: 'FCEUmm',
        license: 'GPLv2+',
        role: 'Émulation console de salon 8 bits (NES)',
      },
      {
        name: 'Beetle Supafaust',
        license: 'GPLv2+',
        role: 'Émulation Super 16 bits (SNES) optimisée ARM64',
      },
      {
        name: 'BlastEm',
        license: 'GPLv3+',
        role: 'Émulation Mega 16 bits (Mega Drive)',
      },
      {
        name: 'Gearsystem',
        license: 'GPLv3+',
        role: 'Émulation portable couleur 8 bits (Game Gear)',
      },
      {
        name: 'Mupen64Plus-Next',
        license: 'GPLv2+',
        role: 'Émulation 64 bits 3D (N64) avec GLideN64 / OpenGL ES 3',
      },
      {
        name: 'Capacitor 8, React 19, Lucide, Apache Commons Compress',
        license: 'MIT / ISC / Apache 2.0',
        role: 'Interface, pont Android et décompression d’archives .zip / .7z',
      },
    ],
    web: [
      {
        name: 'Nostalgist.js & RetroArch Web',
        license: 'MIT / GPLv3',
        role: 'Moteur WebAssembly sur navigateur',
      },
      {
        name: 'mGBA',
        license: 'MPL-2.0',
        role: 'Émulation GB / GBC / GBA',
      },
      {
        name: 'melonDS',
        license: 'GPLv3',
        role: 'Émulation double écran DS',
      },
      {
        name: 'FCEUmm',
        license: 'GPLv2+',
        role: 'Émulation console de salon 8 bits (NES)',
      },
      {
        name: 'Snes9x',
        license: 'Non-Commercial',
        role: 'Émulation Super 16 bits (SNES — Web uniquement)',
      },
      {
        name: 'Genesis Plus GX',
        license: 'Non-Commercial',
        role: 'Émulation Mega Drive & Game Gear (Web uniquement)',
      },
      {
        name: 'React 19, Vite, Lucide, 7z-wasm',
        license: 'MIT / ISC',
        role: 'Interface Web PWA et décompression d’archives .7z',
      },
    ],
  },
  privacyPolicyLabel: 'Politique de confidentialité WebSpell',
  androidSourceCodeLabel: 'Code source Android (GPLv3)',
  webCompanion: {
    backToOverview: 'Présentation Android',
    noticeTitle: 'Version navigateur légère',
    noticeBody:
      'Idéale pour dépanner sur jeux 8 et 16 bits. Les limites du navigateur réduisent les performances sur les jeux 3D lourds et excluent la N64.',
    discoverAndroid: 'Voir la version Android',
  },
  landing: {
    navAria: 'Navigation principale',
    navConsoles: 'Consoles',
    navCompare: 'Android vs Web',
    navPrivacy: 'Confidentialité',
    navOpenWeb: 'Émulateur en ligne',
    menuButtonLabel: 'Menu',
    heroTitle: 'Votre ludothèque rétro dans une vraie coque Android',
    heroSubtitle:
      'Neuf consoles de la 8 bits à la Nintendo 64 en 60 ips natifs hors-ligne. Zéro pub, zéro compte, 100 % local.',
    ctaAndroidComing: 'Bientôt sur Google Play',
    ctaAndroidReady: 'Télécharger sur Google Play',
    ctaTryWeb: 'Essayer la version Web légère',
    stageHint: 'Testez le stick tactile et changez de coque en direct',
    stageModeN64: 'Nintendo 64',
    stageModeDs: 'Double écran DS',
    stageShellAria: 'Choisir une coque SéROM',
    stagePlayNote: 'Rendu natif C++ ARM64 sur Android',
    demoTitle: 'Voir SéROM en action',
    demoSubtitle:
      'Gameplay 60 ips, changement de coque en direct et double écran tactile capturés directement sur smartphone Android.',
    demoBadge: '0:27 · 60 ips · Capturé sur Android',
    demoPlayAria: 'Lancer la vidéo de démonstration SéROM',
    demoCaption:
      'Enregistré sur Android avec des jeux homebrews libres : Mission: Lost Control (N64), Goodboy Galaxy (GBA) et POWDER (DS).',
    consolesTitle: 'Neuf systèmes classiques, un seul écrin',
    consolesIntro:
      'Importez vos propres cartouches ou archives .zip et .7z. SéROM range automatiquement vos jeux, récupère leurs jaquettes et adapte la coque tactile à chaque console.',
    consolesAndroidOnlyNote: 'Exclusif application Android',
    consoleItems: [
      {
        code: 'N64',
        name: 'Nintendo 64',
        detail: 'Moteur 3D OpenGL ES 3, stick circulaire tactile, boutons C et Z dédiés.',
        androidOnly: true,
      },
      {
        code: 'DS',
        name: 'Double écran DS',
        detail: 'Écrans bord à bord empilés ou côte à côte avec stylet calibré et FreeBIOS intégré.',
      },
      {
        code: 'GBA',
        name: 'Portable 32 bits',
        detail: 'Rendu net 60 ips, gâchettes L/R ergonomiques et sauvegardes universelles .sav.',
      },
      {
        code: 'GBC / GB',
        name: 'Portables 8 bits',
        detail: 'Palette d’origine ou couleur, matrice LCD optionnelle et coque inspirée de 1989.',
      },
      {
        code: 'SNES',
        name: 'Super 16 bits',
        detail: 'Cœur ARM64 ultra rapide, losange X/Y/A/B et mode paysage plein cadre.',
      },
      {
        code: 'NES',
        name: 'Salon 8 bits',
        detail: 'Réactivité immédiate au tactile comme à la manette Bluetooth ou USB.',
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
        title: 'Reprise automatique à la seconde près',
        body: 'Votre partie s’enregistre automatiquement quand vous quittez et reprend instantanément à la réouverture, en plus de vos sauvegardes rapides et fichiers .sav exportables.',
      },
      {
        title: 'Six coques néo-rétro et disposition libre',
        body: 'Sérum Lime, Labo 89, Corail Pop, Fumé Translucide, Indigo Arcade ou Obsidienne. Déplacez et redimensionnez chaque bloc tactile, ou passez sur manette Bluetooth.',
      },
      {
        title: 'Zéro pub, zéro compte, zéro ROM fournie',
        body: 'SéROM fonctionne entièrement hors-ligne sur vos propres fichiers légaux. Vos cartouches, jaquettes et sauvegardes ne quittent jamais votre appareil.',
      },
    ],
    compareTitle: 'Pourquoi choisir l’application Android',
    compareIntro:
      'L’émulateur en ligne permet de tester l’interface ou de dépanner sur des jeux légers, mais les restrictions du navigateur dégradent nettement l’expérience sur les consoles récentes et les longs trajets.',
    compareCaption: 'Comparatif transparent entre l’application Android SéROM et la version navigateur légère',
    compareColCriterion: 'Critère',
    compareColAndroid: 'Application Android SéROM',
    compareColWeb: 'Version Web navigateur',
    compareRows: [
      {
        criterion: 'Moteur et fluidité',
        android: 'Cœurs natifs C++ ARM64 en 60 ips constants, faible chauffe batterie',
        web: 'WebAssembly dans le navigateur, performances réduites sur mobile',
      },
      {
        criterion: 'Nintendo 64 (3D)',
        android: 'Inclus en natif OpenGL ES 3 avec stick circulaire et boutons C/Z',
        web: 'Indisponible (trop exigeant pour le navigateur)',
      },
      {
        criterion: 'Nintendo DS et gros jeux',
        android: 'Fluide 60 ips (JIT ARM64) et lecture directe sur le stockage fichiers',
        web: 'Ralentissements fréquents sur jeux 3D lourds et RAM navigateur limitée',
      },
      {
        criterion: 'Consoles 8 et 16 bits',
        android: 'Exécution native sans latence audio',
        web: 'Jouable pour dépanner sur jeux légers, idéalement sur ordinateur',
      },
      {
        criterion: 'Immersion et toucher',
        android: 'Plein écran immersif, vraies vibrations haptiques, partage .sav natif',
        web: 'Barres du navigateur, haptique limitée et contraintes audio web',
      },
      {
        criterion: 'Stockage et hors-ligne',
        android: '100 % hors-ligne sur stockage Android sans purge surprise',
        web: 'Stockage IndexedDB plafonné et potentiellement vidé par le navigateur',
      },
    ],
    closingTitle: 'Prêt à lancer une cartouche dès maintenant',
    closingBody:
      'L’application Android arrive très prochainement sur Google Play. En attendant, vous pouvez déjà tester l’interface et vos jeux 8 ou 16 bits directement dans l’émulateur en ligne.',
    closingWebLink: 'Ouvrir l’émulateur Web léger',
    footerNote:
      'SéROM est une application indépendante sans publicité. Aucune ROM ni aucun BIOS n’est inclus.',
    footerPrivacy: 'Politique de confidentialité',
    footerWebApp: 'Émulateur en ligne',
  },
};

const EN: TranslationCatalog = {
  common: {
    closeWindow: 'Close window',
    cancel: 'Cancel',
    confirm: 'Confirm',
    delete: 'Delete',
    no: 'No',
    apply: 'Save',
    menu: 'Menu',
    play: 'Play',
    resume: 'Resume',
    retry: 'Retry',
    done: 'Done',
    load: 'Load',
    loading: 'Loading...',
    deleting: 'Deleting...',
    saving: 'Saving...',
    autoSaveBadge: 'Auto-save',
    newBadge: 'New',
  },
  library: {
    addRom: 'Add ROM',
    importingShort: 'Importing...',
    openSettings: 'Open settings',
    loadingCollection: 'Loading collection...',
    emptyIconAlt: 'SéROM icon',
    emptyTitle: 'Load your own cartridges',
    emptyCopyBefore: 'Import your game cartridges or ',
    emptyCopyAfter: ' archives to play in a custom neo-retro shell.',
    chooseFiles: 'Choose files',
    footnoteAndroid:
      '100% local on your device · No games or BIOS included · Compatible with .sav / .srm / .dsv saves',
    footnoteWeb:
      '100% local in your browser · No games or BIOS included · Compatible with .sav / .srm / .dsv saves',
    collectionTitle: 'Collection',
    cartridgeCount: (n) => `${n} ${n > 1 ? 'games' : 'game'}`,
    consolesCount: (n) => `${n} consoles`,
    consolesInfoTitle: (n) => `View all ${n} supported consoles and formats`,
    viewGrid: 'Grid',
    viewCompact: 'Compact',
    viewList: 'List',
    viewNextCompact: 'Switch to compact grid',
    viewNextList: 'Switch to list view',
    viewNextGrid: 'Switch back to square grid',
    viewAria: (current, next) => `View: ${current}. ${next}`,
    filterByConsole: 'Filter by console',
    allConsoles: 'All',
    searchPlaceholder: 'Search...',
    searchAria: 'Search a cartridge',
    noResultsTitle: 'No results',
    noResultsCopy: 'No cartridge matches this filter in your collection.',
    showAllCollection: 'Show full collection',
    savedIndicator: 'Save data stored',
    launchGame: (title) => `Play ${title}`,
    optionsForGame: (title) => `Options for ${title}`,
    footerLocal: (consoles) => `SéROM · 100% local (${consoles})`,
    footerDragHint: 'Drop a ROM anywhere to add it',
    dropTitle: 'Drop to load into SéROM',
    dropSubtitle: (n) => `${n} supported consoles · Cartridges, .zip and .7z`,
  },
  settings: {
    title: 'Settings',
    tabsAria: 'Settings sections',
    tabs: {
      style: 'Style',
      game: 'Game',
      consoles: 'Consoles',
      controls: 'Controls',
      licenses: 'Licenses',
    },
    appearanceTitle: 'Appearance',
    languageTitle: 'Language',
    languageDesc: 'Matches your device language by default',
    languageAuto: 'Auto',
    languageFr: 'Français',
    languageEn: 'English',
    themeTitle: 'Interface theme',
    themeDesc: 'Follows your device by default',
    themeSystem: 'System',
    themeLight: 'Light',
    themeDark: 'Dark',
    autoCoversTitle: 'Automatic box art',
    autoCoversDesc: 'Fetches artwork on import and stores it offline',
    autoCoversAria: 'Enable automatic box art lookup',
    missingCoversTitle: 'Missing artwork',
    missingCoversDesc: (n) =>
      `${n} ${
        n > 1 ? 'games use the SéROM cartridge' : 'game uses the SéROM cartridge'
      }`,
    searchCoversBtn: 'Fetch',
    defaultShellTitle: 'Default shell',
    screenAndFeelTitle: 'Display & feel',
    screenFilterTitle: 'Video filter',
    screenFilterDesc: 'Console pixel rendering style',
    filterSharp: 'Sharp pixels',
    filterLcd: 'LCD grid',
    filterSoft: 'Smooth',
    autoSaveTitle: 'Auto-resume',
    autoSaveDesc:
      'Automatically saves and resumes right where you left off (1 slot per game)',
    autoSaveAria: 'Enable automatic resume',
    hapticsTitle: 'Haptic feedback',
    hapticsDesc: 'Subtle tactile vibration on button presses',
    hapticsAria: 'Enable haptic feedback',
    uiSoundsTitle: 'Interface sounds',
    uiSoundsDesc: 'Audio feedback on actions',
    uiSoundsAria: 'Enable interface sounds',
    supportedConsolesTitle: (n) => `Supported consoles (${n})`,
    supportedConsolesDescBefore: 'Direct import or from a ',
    supportedConsolesDescAfter: ' archive (no BIOS needed except some DS games).',
    dsSystemFilesTitle: 'DS system files (optional)',
    biosArm7: 'ARM7 BIOS',
    biosArm9: 'ARM9 BIOS',
    dsFirmware: 'DS Firmware',
    installed: 'Installed',
    importBtn: 'Import',
    removeBiosAria: (fileName) => `Remove ${fileName}`,
    gamepadsTitle: 'Bluetooth & USB controllers',
    gamepadsDesc:
      'Bluetooth and USB gamepads (Xbox, PlayStation, 8BitDo, Switch Pro, Backbone, etc.) are detected automatically as soon as they connect.',
    keyboardTitle: 'Keyboard controls (desktop)',
    kbdDirections: 'Directions',
    kbdDirectionsKey: 'Arrows',
    kbdButtonsAB: 'A / B buttons',
    kbdButtonsXY: 'X / Y buttons',
    kbdShoulders: 'L / R triggers',
    kbdStartSelect: 'START / SELECT',
    kbdStartSelectKey: 'Enter / Shift',
    kbdFastMenu: 'Fast-forward / Menu',
    kbdFastMenuKey: 'Space / Esc',
    privacyNoteStrong: '100% local & private:',
    privacyNoteBody:
      'SéROM includes no ROMs and no BIOS files. All your games, artwork and saves stay strictly on this device.',
    licensesTitle: 'Licenses & open-source software',
    activePlatformLabel: 'Active platform:',
    platformAndroid: 'Android App',
    platformWeb: 'Web App',
    licensesIntro:
      'SéROM is built with zero ads, zero trackers, and no bundled ROMs or BIOS files.',
    brandNoteStrong: 'Brand & compliance:',
    brandNoteBody:
      'The SéROM name, logo and visual assets are reserved. Third-party components remain under their respective open-source licenses and their corresponding source code is made available according to their terms.',
  },
  gameOptions: {
    playTime: 'Play time',
    startFresh: 'Start fresh',
    saveStatesTitle: (n) => `Save states (${n})`,
    resumeStateAria: (label) => `Resume save state ${label}`,
    deleteStateAria: 'Delete this save state',
    displayName: 'Display name',
    coverTitle: 'Artwork',
    searchingCover: 'Searching artwork...',
    fetchOfficialCover: 'Find official box art',
    myImage: 'My image',
    seromCartridge: 'SéROM cartridge',
    shellForGame: 'Shell for this game',
    universalSaveTitle: 'Universal save (.sav / .srm / .dsv)',
    sramPresent: 'Cartridge save data is stored for this game.',
    sramAbsent: 'No cartridge save data recorded yet for this game.',
    importSram: 'Import .sav / .dsv',
    exportSram: 'Export .sav',
    removeCartridge: 'Remove cartridge',
    confirmDelete: 'Confirm removal',
    keepSavesLabel: 'Keep save data (.sav and save states)',
    keepSavesDescKeep:
      'They will be automatically restored if you re-import this game later.',
    keepSavesDescDelete:
      'Cartridge save data and all save states for this game will be permanently deleted.',
  },
  inGameMenu: {
    ariaLabel: (title) => `In-game menu — ${title}`,
    backToMenu: 'Back to main menu',
    statesTitle: 'Save states',
    optionsTitle: 'Shell & Settings',
    closeMenu: 'Close menu',
    savingShort: 'Saving...',
    saveTile: 'Quick Save',
    loadTile: 'Load',
    fastActive: (speed) => `Fast ×${speed}`,
    fastIdle: (speed) => `Speed ×${speed}`,
    dsBoth: 'Dual screen',
    dsTop: 'Top screen',
    dsBottom: 'Bottom screen',
    md6Btn: '6 buttons',
    md3Btn: '3 buttons',
    n64Stick: '3D Stick',
    n64Dpad: 'D-Pad',
    landscape: 'Landscape',
    portrait: 'Portrait',
    capturingShort: 'Capturing...',
    captureTile: 'Screenshot',
    exitFullscreen: 'Exit fullscreen',
    fullscreen: 'Fullscreen',
    controlsAndScreen: 'Controls & Screen',
    shellAndOptions: 'Shell & Options',
    confirmLoadTitle: 'Load this save state?',
    confirmDeleteTitle: 'Delete this save state?',
    confirmStateDate: (date, time) => `Save state from ${date} at ${time}.`,
    confirmAutoStateDate: (date, time) => `Auto-save from ${date} at ${time}.`,
    confirmLoadWarning:
      'Any unsaved progress in the current game will be replaced.',
    confirmDeleteWarning:
      'This action is permanent and will delete this save state.',
    creatingState: 'Saving...',
    createNewState: 'Create new save state',
    emptyStatesHint:
      'No save states recorded for this game yet. Create one to resume at the exact moment.',
    loadStateAria: (label) => `Load save state ${label}`,
    liveShellTitle: 'Live shell',
    dsDisplayLabel: 'DS display',
    n64RenderLabel: 'N64 3D engine (per game)',
    n64RenderAuto: 'Auto',
    n64RenderFast: 'Fast',
    n64RenderCompat: 'Compat (LLE)',
    screenFilterLabel: 'Video filter',
    hapticsLabel: 'Haptic feedback',
    uiSoundsLabel: 'Interface sounds',
    autoSaveLabel: 'Auto-resume',
    landscapeShell: 'Landscape shell',
    portraitShell: 'Portrait shell',
    idealFit: 'Ideal fit',
    cartridgeSaveTitle: 'Cartridge save (.sav / .srm / .dsv)',
    exportSram: 'Export .sav',
    importSram: 'Import .sav / .dsv',
    restartConsole: 'Restart console',
    returnToLibrary: 'Back to collection',
    unmute: 'Unmute audio',
    mute: 'Mute audio',
    switchToLandscape: 'Switch to landscape shell',
    switchToPortrait: 'Switch to portrait shell',
    resumeGame: 'Resume game',
    pauseGame: 'Pause game',
  },
  player: {
    loadingCore: (shortName) => `Loading ${shortName} core...`,
    launchFailed: 'Unable to play',
    dsBiosHint:
      'For some DS games, import your own system files in Settings.',
    cartridgeNotFound: 'Cartridge not found in local storage.',
    cannotStartEmulator: 'Unable to start the emulator.',
    pausedBadge: 'Paused · Resume',
    pausedBadgeTitle: 'Tap to resume game',
    disableFastForwardAria: (speed) => `Disable ×${speed} fast-forward`,
    disableFastForwardTitle: 'Tap to return to normal speed',
    editorAria: 'Controls editor',
    editorDragTitle: 'Drag to move this panel',
    editorShowPanel: 'Make panel more visible',
    editorHidePanel: 'Make panel transparent',
    editorNormalOpacity: 'Normal opacity',
    editorTransparentMode: 'Transparent mode',
    editorResetIdeal: 'Reset to ideal layout',
    editorButtonSize: 'Button size',
    editorScreenSize: 'Screen',
    groupDpad: 'D-Pad',
    groupAnalogStick: 'Analog Stick & D-Pad',
    groupAbxy: 'X / Y / A / B Buttons',
    groupMd3: 'A / B / C Buttons',
    groupMd6: '6-Button Pad',
    groupGg12: '1 / 2 Buttons',
    groupN64: 'Z / B / A & C Buttons',
    groupAb: 'A / B Buttons',
    groupShoulders: 'L / R Triggers',
    groupShouldersN64: 'L / Z / R Triggers',
    groupStartMenu: 'START / Menu',
    groupStartSelect: 'START / SELECT',
    exitDialogTitle: 'Leave game?',
    exitNoQuickSaveStrong: 'No quick save',
    exitNoQuickSaveRest:
      ' was recorded during this session. Unless you saved in-game, your current progress will be lost.',
    exitLastQuickSaveBefore: 'Your last quick save was ',
    exitLastQuickSaveAfter: ' min ago. Would you like to save before leaving?',
    savingBeforeExit: 'Saving...',
    saveAndExit: 'Save & exit',
    continuePlaying: 'Keep playing',
    exitWithoutSaving: 'Exit without saving',
    dpadAria: 'Directional pad',
    analogStickAria: '64-bit analog stick',
    actionButtonsAria: 'Action buttons',
    buttonLabel: (name) => `${name} button`,
    shouldersAria: 'L and R triggers',
    systemButtonsAria: 'System controls',
    openSeromMenuAria: 'Open SéROM menu',
  },
  toasts: {
    biosSaved: (fileName) => `${fileName} saved locally`,
    biosRemoved: (fileName) => `${fileName} removed`,
    extractingFile: (fileName) => `Extracting ${fileName}...`,
    loadingFile: (fileName) => `Loading ${fileName}...`,
    importError: 'Import failed.',
    androidImporting: 'Importing from Android...',
    androidImportError: 'Android import failed.',
    romAddedOne: 'Cartridge added to SéROM',
    romAddedMany: (n) => `${n} cartridges added`,
    romAddedRestoredOne: 'Cartridge added · Saves restored',
    romAddedRestoredMany: (n) => `${n} cartridges added · Saves restored`,
    romAlreadyInLibrary: 'Cartridge is already in your collection',
    titleUpdated: 'Title updated',
    coverUpdated: 'Artwork updated',
    imageNotSupported: 'Unsupported image format',
    noCoverFound: 'No box art found for this title',
    officialCoverFound: 'Official box art found',
    searchingCovers: 'Searching for missing artwork...',
    coversFound: (n) => `${n} ${n > 1 ? 'covers found' : 'cover found'}`,
    noExtraCoverFound: 'No additional artwork found',
    seromCartridgeRestored: 'SéROM cartridge restored',
    shellAssigned: 'Shell set for this game',
    sramImported: '.sav / .srm save imported',
    sramNoneToExport: 'No save data to export for this game',
    sramShareTitle: 'Share or save cartridge backup',
    sramReadyToShare: '.sav backup ready to share',
    sramExported: '.sav backup exported',
    romRemoved: 'Cartridge removed',
    romRemovedKeptSaves: 'Cartridge removed (saves kept)',
    stateLoaded: 'Save state loaded',
    stateLoadOnStartError: 'Could not load save state on launch',
    autoResumed: 'Game resumed automatically',
    fastForwardOn: (speed) => `Fast-forward ×${speed}`,
    normalSpeed: 'Normal speed',
    dsBothToast: 'Dual DS screen',
    dsTopToast: 'Top screen enlarged',
    dsBottomToast: 'Touch screen enlarged',
    gameResumed: 'Game resumed',
    gamePaused: 'Game paused',
    fullscreenPwaTip: 'Tip: install SéROM to your home screen for fullscreen',
    landscapeToast: 'Landscape shell',
    portraitToast: 'Portrait shell',
    captureUnavailable: 'Screenshot unavailable right now',
    captureReadyToShare: 'Screenshot ready to share',
    captureFailed: 'Could not capture screenshot',
    captureShareTitle: 'Share or save screenshot',
    captureSaved: 'Screenshot saved',
    idealFitApplied: 'Ideal layout applied',
    layoutSaved: 'Layout saved',
    quickSaveCreated: 'Quick save created',
    quickSaveFailed: (detail) => `Could not create quick save${detail}`,
    stateLoadFailed: 'Could not load this save state',
    stateDeleted: 'Save state deleted',
    sramNoneInGame: 'No cartridge save to export for this game',
    sramImportedRestarting: 'Save imported, restarting cartridge',
    soundMuted: 'Audio muted',
    soundUnmuted: 'Audio unmuted',
    md6BtnEnabled: 'Mega Drive 6-button pad enabled',
    md3BtnEnabled: 'Mega Drive 3-button pad enabled',
    n64StickEnabled: 'N64 analog stick enabled',
    n64DpadEnabled: 'N64 directional pad enabled',
    consoleRestarted: 'Console restarted',
    lastExitStateLabel: 'Last exit',
    snapshotLabel: (n) => `State ${n}`,
  },
  consoles: {
    gb: { label: '8-bit Handheld', bezelCaption: '8-BIT MATRIX · SÉROM' },
    gbc: { label: 'Color Handheld', bezelCaption: 'COLOR · SÉROM' },
    gba: { label: '32-bit Handheld', bezelCaption: 'SÉROM · 32-BIT' },
    ds: { label: 'Dual Screen', bezelCaption: 'SÉROM · DUAL SCREEN' },
    nes: { label: '8-bit Home Console', bezelCaption: 'SÉROM · 8-BIT HOME' },
    snes: { label: 'Super 16-bit', bezelCaption: 'SÉROM · SUPER 16-BIT' },
    md: { label: 'Mega 16-bit', bezelCaption: 'SÉROM · MEGA 16-BIT' },
    gg: { label: '8-bit Color Handheld', bezelCaption: 'SÉROM · GG HANDHELD' },
    n64: { label: '64-bit 3D Console', bezelCaption: 'SÉROM · 64-BIT 3D' },
  },
  shells: {
    'serum-lime': 'Serum Lime',
    'labo-89': 'Lab 89',
    'corail-pop': 'Coral Pop',
    'atomic-fume': 'Atomic Smoke',
    'indigo-pop': 'Indigo Arcade',
    obsidienne: 'Obsidian',
  },
  licenses: {
    android: [
      {
        name: 'LibretroDroid',
        license: 'GPLv3',
        role: 'Native OpenGL ES / C++ ARM64 emulation engine',
      },
      {
        name: 'mGBA',
        license: 'MPL-2.0',
        role: 'GB / GBC / GBA emulation',
      },
      {
        name: 'melonDS DS',
        license: 'GPLv3+',
        role: 'Dual-screen DS emulation with ARM64 JIT and built-in FreeBIOS',
      },
      {
        name: 'FCEUmm',
        license: 'GPLv2+',
        role: '8-bit home console (NES) emulation',
      },
      {
        name: 'Beetle Supafaust',
        license: 'GPLv2+',
        role: 'ARM64-optimized Super 16-bit (SNES) emulation',
      },
      {
        name: 'BlastEm',
        license: 'GPLv3+',
        role: 'Mega 16-bit (Mega Drive / Genesis) emulation',
      },
      {
        name: 'Gearsystem',
        license: 'GPLv3+',
        role: '8-bit color handheld (Game Gear) emulation',
      },
      {
        name: 'Mupen64Plus-Next',
        license: 'GPLv2+',
        role: '64-bit 3D (N64) emulation with GLideN64 / OpenGL ES 3',
      },
      {
        name: 'Capacitor 8, React 19, Lucide, Apache Commons Compress',
        license: 'MIT / ISC / Apache 2.0',
        role: 'UI, Android bridge and .zip / .7z archive extraction',
      },
    ],
    web: [
      {
        name: 'Nostalgist.js & RetroArch Web',
        license: 'MIT / GPLv3',
        role: 'WebAssembly emulation engine in the browser',
      },
      {
        name: 'mGBA',
        license: 'MPL-2.0',
        role: 'GB / GBC / GBA emulation',
      },
      {
        name: 'melonDS',
        license: 'GPLv3',
        role: 'Dual-screen DS emulation',
      },
      {
        name: 'FCEUmm',
        license: 'GPLv2+',
        role: '8-bit home console (NES) emulation',
      },
      {
        name: 'Snes9x',
        license: 'Non-Commercial',
        role: 'Super 16-bit (SNES) emulation — Web only',
      },
      {
        name: 'Genesis Plus GX',
        license: 'Non-Commercial',
        role: 'Mega Drive & Game Gear emulation — Web only',
      },
      {
        name: 'React 19, Vite, Lucide, 7z-wasm',
        license: 'MIT / ISC',
        role: 'PWA web interface and .7z archive extraction',
      },
    ],
  },
  privacyPolicyLabel: 'WebSpell Privacy Policy',
  androidSourceCodeLabel: 'Android source code (GPLv3)',
  webCompanion: {
    backToOverview: 'Android overview',
    noticeTitle: 'Lightweight browser mode',
    noticeBody:
      'Handy for quick 8-bit and 16-bit sessions. Browser limits reduce performance on heavy 3D games and exclude N64.',
    discoverAndroid: 'View Android app',
  },
  landing: {
    navAria: 'Primary navigation',
    navConsoles: 'Consoles',
    navCompare: 'Android vs Web',
    navPrivacy: 'Privacy',
    navOpenWeb: 'Online emulator',
    menuButtonLabel: 'Menu',
    heroTitle: 'Your retro library inside a true Android shell',
    heroSubtitle:
      'Nine consoles from 8-bit handhelds to Nintendo 64 at native 60 fps offline. Zero ads, zero accounts, 100% local.',
    ctaAndroidComing: 'Coming soon on Google Play',
    ctaAndroidReady: 'Get it on Google Play',
    ctaTryWeb: 'Try the lightweight web version',
    stageHint: 'Drag the analog stick and switch shells live',
    stageModeN64: 'Nintendo 64',
    stageModeDs: 'Dual-screen DS',
    stageShellAria: 'Choose a SéROM shell',
    stagePlayNote: 'Native ARM64 C++ engine on Android',
    demoTitle: 'See SéROM in action',
    demoSubtitle:
      'Real 60fps gameplay, live shell switching and dual-screen touch controls recorded straight on an Android phone.',
    demoBadge: '0:27 · 60fps · Recorded on Android',
    demoPlayAria: 'Play SéROM demo video',
    demoCaption:
      'Recorded on Android using free indie homebrews: Mission: Lost Control (N64), Goodboy Galaxy (GBA) and POWDER (DS).',
    consolesTitle: 'Nine classic systems in one place',
    consolesIntro:
      'Import your own cartridges or .zip and .7z archives. SéROM organizes your library, fetches box art automatically and adapts touch controls to each system.',
    consolesAndroidOnlyNote: 'Android app exclusive',
    consoleItems: [
      {
        code: 'N64',
        name: 'Nintendo 64',
        detail: 'OpenGL ES 3 native engine, circular touch analog stick, dedicated C and Z buttons.',
        androidOnly: true,
      },
      {
        code: 'DS',
        name: 'Dual-screen DS',
        detail: 'Edge-to-edge stacked or side-by-side screens with calibrated stylus and built-in FreeBIOS.',
      },
      {
        code: 'GBA',
        name: '32-bit Handheld',
        detail: 'Crisp 60 fps rendering, ergonomic L/R triggers and standard .sav files.',
      },
      {
        code: 'GBC / GB',
        name: '8-bit Handhelds',
        detail: 'Classic matrix or vivid color, optional LCD grid and 1989-inspired shell.',
      },
      {
        code: 'SNES',
        name: 'Super 16-bit',
        detail: 'Fast ARM64 core, diamond X/Y/A/B cluster and full-width landscape shell.',
      },
      {
        code: 'NES',
        name: '8-bit Home Console',
        detail: 'Instant response on touch controls or Bluetooth and USB gamepads.',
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
        title: 'Automatic resume down to the second',
        body: 'Your session saves automatically when you leave and resumes right where you stopped, alongside quick save states and exportable .sav files.',
      },
      {
        title: 'Six neo-retro shells and custom layouts',
        body: 'Serum Lime, Labo 89, Coral Pop, Smoked Crystal, Indigo Arcade or Obsidian. Move and scale every control cluster, or pair a Bluetooth controller.',
      },
      {
        title: 'Zero ads, zero accounts, zero bundled ROMs',
        body: 'SéROM runs completely offline with your own legal backups. Your cartridges, artwork and saves stay strictly on your device.',
      },
    ],
    compareTitle: 'Why the Android app makes the difference',
    compareIntro:
      'The online emulator lets you preview the interface or play lightweight 8-bit and 16-bit games, while browser restrictions noticeably degrade heavy 3D titles and battery efficiency.',
    compareCaption: 'Honest comparison between the SéROM Android app and the lightweight web browser version',
    compareColCriterion: 'Feature',
    compareColAndroid: 'SéROM Android App',
    compareColWeb: 'Web Browser Version',
    compareRows: [
      {
        criterion: 'Engine & framerate',
        android: 'Native ARM64 C++ cores at steady 60 fps with low heat',
        web: 'In-browser WebAssembly, reduced performance on phones',
      },
      {
        criterion: 'Nintendo 64 (3D)',
        android: 'Included natively (OpenGL ES 3) with circular analog stick and C/Z buttons',
        web: 'Unavailable (too demanding for the browser)',
      },
      {
        criterion: 'Nintendo DS & large games',
        android: 'Smooth 60 fps (ARM64 JIT) and direct native file storage',
        web: 'Stutters on demanding 3D titles and limited browser RAM',
      },
      {
        criterion: '8-bit & 16-bit consoles',
        android: 'Native execution with low-latency audio',
        web: 'Playable for quick lightweight sessions, best on desktop',
      },
      {
        criterion: 'Immersion & haptics',
        android: 'Immersive fullscreen, crisp haptic feedback, native .sav sharing',
        web: 'Browser chrome, limited vibration and web audio constraints',
      },
      {
        criterion: 'Storage & offline use',
        android: '100% offline Android storage without unexpected eviction',
        web: 'Capped IndexedDB quota that browsers may clear',
      },
    ],
    closingTitle: 'Ready to try a cartridge right now',
    closingBody:
      'The Android app is coming soon to Google Play. Until then, you can test the interface and your lightweight 8-bit or 16-bit games in the online emulator.',
    closingWebLink: 'Open lightweight web emulator',
    footerNote:
      'SéROM is an independent ad-free application. No ROMs or BIOS files are included.',
    footerPrivacy: 'Privacy Policy',
    footerWebApp: 'Online emulator',
  },
};

const CATALOGS: Record<ResolvedLanguage, TranslationCatalog> = {
  fr: FR,
  en: EN,
};

export interface I18nContextValue {
  lang: ResolvedLanguage;
  locale: string;
  t: TranslationCatalog;
  formatShortDate: (ts: number) => string;
  formatShortTime: (ts: number) => string;
  formatDuration: (totalSeconds: number) => string;
  formatFileSize: (bytes: number) => string;
}

function buildI18nValue(lang: ResolvedLanguage): I18nContextValue {
  const locale = lang === 'fr' ? 'fr-FR' : 'en-US';
  const t = CATALOGS[lang];

  return {
    lang,
    locale,
    t,
    formatShortDate: (ts: number) =>
      new Date(ts).toLocaleDateString(locale, {
        day: '2-digit',
        month: '2-digit',
      }),
    formatShortTime: (ts: number) =>
      new Date(ts).toLocaleTimeString(locale, {
        hour: '2-digit',
        minute: '2-digit',
      }),
    formatDuration: (totalSeconds: number) => {
      if (totalSeconds < 60) return t.common.newBadge;
      const minutes = Math.floor(totalSeconds / 60);
      if (minutes < 60) return `${minutes} min`;
      const hours = Math.floor(minutes / 60);
      const remMin = minutes % 60;
      if (lang === 'fr') {
        return remMin > 0 ? `${hours} h ${remMin}` : `${hours} h`;
      }
      return remMin > 0 ? `${hours}h ${remMin}m` : `${hours}h`;
    },
    formatFileSize: (bytes: number) => {
      if (lang === 'fr') {
        if (bytes < 1024) return `${bytes} o`;
        if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} Ko`;
        return `${(bytes / (1024 * 1024)).toFixed(1)} Mo`;
      }
      if (bytes < 1024) return `${bytes} B`;
      if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
      return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    },
  };
}

const I18nContext = createContext<I18nContextValue>(buildI18nValue('fr'));

interface I18nProviderProps {
  language: AppLanguage;
  children: ReactNode;
}

export function I18nProvider({ language, children }: I18nProviderProps) {
  const resolved = resolveAppLanguage(language);

  useEffect(() => {
    document.documentElement.lang = resolved;
    try {
      if (language === 'system') {
        localStorage.removeItem('serom-language');
      } else {
        localStorage.setItem('serom-language', language);
      }
    } catch {
      // Ignorer si localStorage est indisponible
    }
  }, [language, resolved]);

  const value = useMemo(() => buildI18nValue(resolved), [resolved]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  return useContext(I18nContext);
}
