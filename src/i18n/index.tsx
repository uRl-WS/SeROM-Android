/**
 * @author Thomas Perrot <thomas.perrot35@gmail.com>
 * @copyright Copyright (c) 2026 Thomas Perrot.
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
    gameBackupSummary: (hasSram: boolean, statesCount: number) => string;
    sramPresent: string;
    sramAbsent: string;
    exportBtn: string;
    importBtn: string;
    exportZipTitle: string;
    exportZipDesc: string;
    exportSramTitle: string;
    exportSramDesc: string;
    importSram: string;
    exportGameZip: string;
    exportSram: string;
    sramOnlyLabel: string;
    deleteSramAria: string;
    deleteSramConfirmTitle: string;
    deleteSramConfirmBody: string;
    deleteAllSaves: string;
    deleteAllSavesConfirmTitle: string;
    deleteAllSavesConfirmBody: (hasSram: boolean, statesCount: number) => string;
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
    gameSaveImportedFull: (hasSram: boolean, statesCount: number) => string;
    sramDeleted: string;
    gameSavesDeleted: string;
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
  v110: {
    sortRecent: string;
    sortAlpha: string;
    sortMostPlayed: string;
    sortAria: string;
    favoritesFilterAria: string;
    favoriteToggleAria: string;
    addToFavorites: string;
    removeFromFavorites: string;
    searchToggleAria: string;
    allConsolesSelect: (n: number) => string;
    gamepadConnectedBadge: string;
    emptyStepsTitle: string;
    emptyStep1Title: string;
    emptyStep1Desc: string;
    emptyStep1DescWeb: string;
    emptyStep2Title: string;
    emptyStep2Desc: string;
    emptyStep3Title: string;
    emptyStep3Desc: string;
    openFaqBtn: string;
    gameTabs: {
      saves: string;
      appearance: string;
      cheats: string;
    };
    renameAria: string;
    cheats: {
      title: string;
      subtitle: string;
      addCodeBtn: string;
      importChtBtn: string;
      namePlaceholder: string;
      codePlaceholder: string;
      formatHint: string;
      addSubmit: string;
      disableAll: string;
      emptyTitle: string;
      emptyDesc: string;
      safetyTip: string;
      activeCount: (n: number) => string;
      webNote: string;
      importedToast: (n: number) => string;
      importEmptyToast: string;
      addedToast: string;
      disabledAllToast: string;
      deleteAll: string;
      deleteAllConfirmTitle: (n: number) => string;
      deleteAllConfirmBody: string;
      deletedAllToast: string;
    };
    settingsGroups: {
      consoleAndControls: string;
      systemsAndData: string;
      helpAndAbout: string;
    };
    settingsNav: {
      shellsTouch: string;
      gamepad: string;
      displayPlay: string;
      consolesBios: string;
      savesCovers: string;
      guideFaq: string;
      support: string;
      licensesPrivacy: string;
      backToSettings: string;
      footerSummary: string;
    };
    minimal: {
      badgeNew: string;
      opacityTitle: string;
      opacityDesc: string;
      snapGridTitle: string;
      snapGridDesc: string;
      hitboxesTitle: string;
      hitboxesDesc: string;
      layoutNote: string;
    };
    gamepadScreen: {
      connectedTitle: (n: number) => string;
      waitingTitle: string;
      waitingDesc: string;
      hideTouchTitle: string;
      hideTouchDesc: string;
      liveTesterTitle: string;
      liveTesterHint: string;
      pressedLabel: string;
    };
    savesScreen: {
      autoBackupTitle: string;
      autoBackupDesc: string;
      archiveTitle: string;
      archiveDesc: string;
      archiveSummary: (gamesCount: number, statesCount: number) => string;
      archiveEmpty: string;
      exportZipBtn: string;
      importZipBtn: string;
      pickerTitle: string;
      selectAll: string;
      deselectAll: string;
      selectedCount: (selected: number, total: number) => string;
      includeStatesTitle: string;
      includeStatesDesc: string;
      sramPill: string;
      statesPill: (count: number) => string;
      orphanBadge: string;
      saveArchiveBtn: (count: number) => string;
      exportingBtn: string;
      importingBtn: string;
      exportSuccess: (sramCount: number, stateCount: number) => string;
      importSuccess: (sramCount: number, stateCount: number) => string;
      importSuccessPendingRoms: (
        sramCount: number,
        stateCount: number
      ) => string;
      archiveError: string;
      deleteAllBtn: string;
      deleteAllConfirmTitle: string;
      deleteAllConfirmBody: (gamesCount: number, statesCount: number) => string;
      deleteAllConfirmBtn: string;
      deletingAllBtn: string;
      deleteAllSuccess: string;
    };
    supportScreen: {
      bugTitle: string;
      bugDesc: string;
      rateTitle: string;
      rateDesc: string;
      shareTitle: string;
      shareDesc: string;
      shareCopied: string;
      shareText: string;
    };
    faq: {
      title: string;
      items: { q: string; a: string }[];
    };
    pauseMenu: {
      toolsHeading: string;
      consoleHeading: string;
      cheatTile: string;
      cheatDesc: string;
      fastDesc: string;
      captureDesc: string;
      orientationTitle: string;
      orientationToLandscape: string;
      orientationToPortrait: string;
      controlsDesc: string;
      saveDesc: string;
      loadDesc: string;
      quitBtn: string;
      resumeBtn: string;
      resetLayoutTitle: string;
      resetLayoutDesc: string;
      confirmRestart: string;
      confirmRestartHint: string;
    };
  };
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
    androidNoticeTitle: string;
    androidNoticeBody: string;
    getOnPlayStore: string;
    getAndroidApp: string;
    n64ModalTitle: string;
    n64ModalBody: string;
    n64ModalClose: string;
    dsMobileTipTitle: string;
    dsMobileTipBody: string;
    dsMobileTipDismiss: string;
    cheatsGetAndroid: string;
  };
  landing: {
    navAria: string;
    navScreens: string;
    navConsoles: string;
    navCompare: string;
    navFaq: string;
    navPrivacy: string;
    navOpenWeb: string;
    menuButtonLabel: string;
    heroTitle: string;
    heroSubtitle: string;
    ctaAndroidComing: string;
    ctaAndroidReady: string;
    ctaTryWeb: string;
    trustBadgeOffline: string;
    trustBadgeNoAds: string;
    trustBadgeOpenSource: string;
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
    screensTitle: string;
    screensIntro: string;
    screensLandscapeHeading: string;
    screensLandscapeTabsAria: string;
    screensLandscapeItems: {
      id: 'n64' | 'gba' | 'ds';
      label: string;
      caption: string;
      alt: string;
    }[];
    screensPortraitItems: {
      id: 'library' | 'menu' | 'skins' | 'cheats';
      title: string;
      caption: string;
      alt: string;
    }[];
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
    faqTitle: string;
    faqIntro: string;
    faqItems: { question: string; answer: string }[];
    closingTitle: string;
    closingBody: string;
    closingWebLink: string;
    footerNote: string;
    footerDisclaimer: string;
    footerPrivacy: string;
    footerLegal: string;
    footerOpenSource: string;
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
    universalSaveTitle: 'Sauvegarde & transfert',
    gameBackupSummary: (hasSram, statesCount) =>
      hasSram && statesCount > 0
        ? `Sauvegarde interne + ${statesCount} instantané${statesCount > 1 ? 's' : ''}`
        : statesCount > 0
          ? `${statesCount} instantané${statesCount > 1 ? 's' : ''} enregistré${statesCount > 1 ? 's' : ''}`
          : hasSram
            ? 'Sauvegarde interne (.sav) enregistrée'
            : 'Aucune sauvegarde enregistrée pour ce jeu.',
    sramPresent: 'Une sauvegarde de cartouche est enregistrée pour ce jeu.',
    sramAbsent: 'Aucune sauvegarde cartouche encore enregistrée pour ce jeu.',
    exportBtn: 'Exporter',
    importBtn: 'Importer',
    exportZipTitle: 'Archive complète (.zip)',
    exportZipDesc: 'Sauvegarde interne + instantanés',
    exportSramTitle: 'Sauvegarde interne (.sav)',
    exportSramDesc: 'Autres émulateurs (sans instantanés)',
    importSram: 'Importer (.zip / .sav)',
    exportGameZip: 'Exporter (.zip)',
    exportSram: 'Exporter .sav',
    sramOnlyLabel: 'Mémoire cartouche (.sav)',
    deleteSramAria: 'Supprimer la sauvegarde cartouche (.sav)',
    deleteSramConfirmTitle: 'Supprimer la sauvegarde cartouche (.sav) ?',
    deleteSramConfirmBody:
      'La progression enregistrée dans ce jeu sera définitivement supprimée.',
    deleteAllSaves: 'Tout supprimer',
    deleteAllSavesConfirmTitle: 'Supprimer toutes les sauvegardes de ce jeu ?',
    deleteAllSavesConfirmBody: (hasSram, statesCount) =>
      hasSram && statesCount > 0
        ? `Supprime définitivement la sauvegarde cartouche (.sav) et ${
            statesCount > 1 ? `les ${statesCount} instantanés` : 'l’instantané'
          }. La cartouche reste dans votre collection.`
        : hasSram
          ? 'Supprime définitivement la sauvegarde cartouche (.sav). La cartouche reste dans votre collection.'
          : `Supprime définitivement ${
              statesCount > 1
                ? `les ${statesCount} instantanés`
                : 'l’instantané'
            } de ce jeu. La cartouche reste dans votre collection.`,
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
    gameSaveImportedFull: (hasSram, statesCount) =>
      hasSram && statesCount > 0
        ? `Sauvegarde importée (.sav + ${statesCount} instantané${statesCount > 1 ? 's' : ''})`
        : statesCount > 0
          ? `${statesCount} instantané${statesCount > 1 ? 's' : ''} importé${statesCount > 1 ? 's' : ''}`
          : 'Sauvegarde .sav / .srm importée',
    sramDeleted: 'Sauvegarde cartouche (.sav) supprimée',
    gameSavesDeleted: 'Toutes les sauvegardes de ce jeu ont été supprimées',
    sramNoneToExport: 'Aucune sauvegarde à exporter pour ce jeu',
    sramShareTitle: 'Partager ou enregistrer la sauvegarde',
    sramReadyToShare: 'Sauvegarde .sav enregistrée',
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
    minimal: 'Minimale',
  },
  v110: {
    sortRecent: 'Récents',
    sortAlpha: 'A → Z',
    sortMostPlayed: '+ Joués',
    sortAria: 'Changer l’ordre de tri',
    favoritesFilterAria: 'Filtrer par favoris',
    favoriteToggleAria: 'Basculer en favori',
    addToFavorites: 'Ajouter aux favoris',
    removeFromFavorites: 'Retirer des favoris',
    searchToggleAria: 'Rechercher un jeu',
    allConsolesSelect: (n) => `Consoles (${n})`,
    gamepadConnectedBadge: 'Manette',
    emptyStepsTitle: 'Prêt à jouer en 30 secondes',
    emptyStep1Title: 'Préparez vos fichiers',
    emptyStep1Desc: '.gba, .nds, .z64, .sfc, .md, .zip ou .7z',
    emptyStep1DescWeb: '.gba, .gbc, .nds, .sfc, .md, .zip ou .7z',
    emptyStep2Title: 'Importez vos cartouches',
    emptyStep2Desc: 'Touchez « + » pour ajouter un ou plusieurs jeux',
    emptyStep3Title: 'Jouez 100 % hors-ligne',
    emptyStep3Desc: 'Sauvegarde auto à la seconde et zéro pub',
    openFaqBtn: 'Consulter le guide & la FAQ',
    gameTabs: {
      saves: 'Sauvegardes',
      appearance: 'Apparence',
      cheats: 'Triche',
    },
    renameAria: 'Renommer cette cartouche',
    cheats: {
      title: 'Codes de triche',
      subtitle: 'Codes & .cht',
      addCodeBtn: 'Saisir un code',
      importChtBtn: 'Importer .cht',
      namePlaceholder: 'Nom du code (ex. Vies infinies)',
      codePlaceholder: 'Code (ex. 82024042 0063 ou une ligne par code)',
      formatHint: 'GameShark, Action Replay, Game Genie ou multi-lignes',
      addSubmit: 'Ajouter',
      disableAll: 'Tout couper',
      emptyTitle: 'Aucun code enregistré',
      emptyDesc:
        'Saisissez un code manuellement ou importez un fichier .cht RetroArch pour ce jeu.',
      safetyTip:
        'Astuce : créez un instantané avant d’activer un ou plusieurs codes.',
      activeCount: (n) => (n > 1 ? `${n} actifs` : `${n} actif`),
      webNote:
        'Les codes sont enregistrés pour ce jeu et appliqués en temps réel dans le moteur natif Android.',
      importedToast: (n) =>
        n > 1 ? `${n} codes importés (.cht)` : '1 code importé (.cht)',
      importEmptyToast: 'Aucun code valide trouvé dans ce fichier .cht.',
      addedToast: 'Code de triche ajouté.',
      disabledAllToast: 'Tous les codes de triche ont été coupés.',
      deleteAll: 'Tout supprimer',
      deleteAllConfirmTitle: (n) =>
        n > 1 ? `Supprimer les ${n} codes ?` : 'Supprimer ce code ?',
      deleteAllConfirmBody:
        'Tous les codes de triche enregistrés pour ce jeu seront définitivement retirés.',
      deletedAllToast: 'Tous les codes de triche ont été supprimés.',
    },
    settingsGroups: {
      consoleAndControls: 'Console & Contrôles',
      systemsAndData: 'Systèmes & Données',
      helpAndAbout: 'Aide & À propos',
    },
    settingsNav: {
      shellsTouch: 'Coques & Tactile',
      gamepad: 'Manette',
      displayPlay: 'Affichage & Jeu',
      consolesBios: 'Consoles & BIOS',
      savesCovers: 'Sauvegardes & Jaquettes',
      guideFaq: 'Guide & FAQ',
      support: 'Assistance',
      licensesPrivacy: 'Licences & Confidentialité',
      backToSettings: 'Réglages',
      footerSummary: 'SéROM · 100 % hors-ligne · Zéro pub ni compte',
    },
    minimal: {
      badgeNew: 'Nouveau',
      opacityTitle: 'Opacité mode Minimale',
      opacityDesc: 'Transparence des touches en coque Minimale plein écran',
      snapGridTitle: 'Grille aimantée',
      snapGridDesc: 'Aligne proprement les blocs tactiles lors de l’édition',
      hitboxesTitle: 'Zones tactiles (hitboxes)',
      hitboxesDesc: 'Affiche le halo de contact autour des boutons en édition',
      layoutNote:
        'Une disposition personnalisée (portrait et paysage) est mémorisée automatiquement par console.',
    },
    gamepadScreen: {
      connectedTitle: (n) =>
        n > 1 ? `${n} manettes connectées` : '1 manette connectée',
      waitingTitle: 'En attente d’une manette',
      waitingDesc:
        'Appairez votre manette Bluetooth (Xbox, PlayStation, 8BitDo, Switch Pro, Backbone…) ou branchez-la en USB, puis appuyez sur un bouton.',
      hideTouchTitle: 'Masquer la coque tactile',
      hideTouchDesc:
        'Passe automatiquement en plein écran lorsqu’une manette physique est utilisée',
      liveTesterTitle: 'Testeur en direct',
      liveTesterHint: 'Appuyez sur un bouton de la manette pour vérifier la détection.',
      pressedLabel: 'Actif',
    },
    savesScreen: {
      autoBackupTitle: 'Conservation & Android Auto Backup',
      autoBackupDesc:
        'Vos sauvegardes .sav sont liées à l’empreinte du jeu : elles sont conservées au retrait (option cochée) et sauvegardées sur votre compte Google si Android Auto Backup est actif.',
      archiveTitle: 'Archive complète des sauvegardes (.zip)',
      archiveDesc:
        'Exportez tout ou partie de vos sauvegardes (.sav et instantanés) dans Mes fichiers, Téléchargements, carte SD ou Drive, et restaurez-les en 1 clic.',
      archiveSummary: (gamesCount, statesCount) =>
        statesCount > 0
          ? `${gamesCount} ${gamesCount > 1 ? 'jeux' : 'jeu'} · ${statesCount} ${statesCount > 1 ? 'instantanés' : 'instantané'}`
          : `${gamesCount} ${gamesCount > 1 ? 'jeux sauvegardés' : 'jeu sauvegardé'}`,
      archiveEmpty: 'Aucune sauvegarde locale enregistrée pour le moment.',
      exportZipBtn: 'Exporter (.zip)',
      importZipBtn: 'Importer (.zip)',
      pickerTitle: 'Choisir les jeux à exporter',
      selectAll: 'Tout sélectionner',
      deselectAll: 'Tout désélectionner',
      selectedCount: (selected, total) => `${selected} / ${total}`,
      includeStatesTitle: 'Inclure les instantanés',
      includeStatesDesc:
        'Ajoute les sauvegardes rapides (.state) et leurs aperçus (archive plus lourde sur DS / N64)',
      sramPill: '.sav',
      statesPill: (count) => `${count} inst.`,
      orphanBadge: 'Cartouche retirée',
      saveArchiveBtn: (count) =>
        `Enregistrer l’archive .zip (${count})`,
      exportingBtn: 'Création de l’archive…',
      importingBtn: 'Restauration…',
      exportSuccess: (sramCount, stateCount) =>
        stateCount > 0
          ? `Archive enregistrée (${sramCount} .sav · ${stateCount} instantané${stateCount > 1 ? 's' : ''}).`
          : `Archive enregistrée (${sramCount} sauvegarde${sramCount > 1 ? 's' : ''} .sav).`,
      importSuccess: (sramCount, stateCount) =>
        stateCount > 0
          ? `Restauration réussie : ${sramCount} .sav et ${stateCount} instantané${stateCount > 1 ? 's' : ''}.`
          : `Restauration réussie : ${sramCount} sauvegarde${sramCount > 1 ? 's' : ''} .sav.`,
      importSuccessPendingRoms: (sramCount, stateCount) =>
        `Restauré (${sramCount} .sav · ${stateCount} inst.) : réimportez vos cartouches pour les retrouver automatiquement.`,
      archiveError: 'Impossible de traiter cette archive de sauvegardes.',
      deleteAllBtn: 'Tout supprimer',
      deleteAllConfirmTitle: 'Supprimer toutes les sauvegardes ?',
      deleteAllConfirmBody: (gamesCount, statesCount) =>
        `Supprime définitivement les sauvegardes .sav et les instantanés de ${gamesCount} ${
          gamesCount > 1 ? 'jeux' : 'jeu'
        }${
          statesCount > 0
            ? ` (${statesCount} instantané${statesCount > 1 ? 's' : ''})`
            : ''
        }. Vos jeux (ROMs) et jaquettes sont conservés.`,
      deleteAllConfirmBtn: 'Tout supprimer',
      deletingAllBtn: 'Suppression…',
      deleteAllSuccess: 'Toutes les sauvegardes ont été supprimées.',
    },
    supportScreen: {
      bugTitle: 'Signaler un bug',
      bugDesc: 'Écrire à android@webspell.fr',
      rateTitle: 'Noter SéROM sur Google Play',
      rateDesc: 'Un avis aide énormément un projet indépendant sans pub',
      shareTitle: 'Partager SéROM',
      shareDesc: 'Envoyer le lien serom.app à un ami',
      shareCopied: 'Lien serom.app copié dans le presse-papiers.',
      shareText:
        'Découvre SéROM, un émulateur rétro Android 9 consoles en 60 ips natifs, sans pub et 100 % local : https://serom.app',
    },
    faq: {
      title: 'Questions fréquentes',
      items: [
        {
          q: 'Pourquoi aucun jeu n’est inclus dans SéROM ?',
          a: 'SéROM est un lecteur 100 % légal (BYOR). Comme un lecteur audio ne contient pas de musique, vous importez vos propres sauvegardes légales de cartouches ou des jeux indépendants gratuits (homebrews).',
        },
        {
          q: 'Quels formats de fichiers sont acceptés ?',
          a: 'Tous les formats classiques (.gb, .gbc, .gba, .nds, .nes, .sfc, .smc, .md, .gen, .smd, .gg, .z64, .n64, .v64) ainsi que les archives .zip et .7z directement sans décompression préalable.',
        },
        {
          q: 'Mes sauvegardes sont-elles conservées si je retire un jeu ou désinstalle ?',
          a: 'Oui : vos fichiers .sav et instantanés sont associés à l’empreinte unique du jeu. Si vous gardez l’option cochée lors du retrait, tout revient automatiquement au réimport. Sur Android, Android Auto Backup protège aussi vos .sav en cas de réinstallation.',
        },
        {
          q: 'Comment utiliser des codes de triche ou un fichier .cht ?',
          a: 'Ouvrez la fiche d’un jeu (•••) onglet Triche, ou la tuile Triche depuis le Menu Pause en plein jeu. Vous pouvez saisir un code manuellement (GameShark, Action Replay, Game Genie) ou importer directement un fichier .cht RetroArch.',
        },
        {
          q: 'Comment brancher une manette Bluetooth ou USB ?',
          a: 'Appairez simplement votre manette dans les réglages Bluetooth d’Android (ou branchez-la en USB-C). SéROM la détecte automatiquement dès le premier bouton pressé et peut masquer la coque tactile.',
        },
      ],
    },
    pauseMenu: {
      toolsHeading: 'Outils de partie',
      consoleHeading: 'Console & Contrôles',
      cheatTile: 'Triche',
      cheatDesc: 'Codes & .cht',
      fastDesc: 'Accélérer le jeu',
      captureDesc: 'Image sans touches',
      orientationTitle: 'Orientation',
      orientationToLandscape: 'Passer en paysage',
      orientationToPortrait: 'Passer en portrait',
      controlsDesc: 'Déplacer et redimensionner sur la coque',
      saveDesc: 'Instantané',
      loadDesc: 'Liste rapide',
      quitBtn: 'Quitter',
      resumeBtn: 'Reprendre',
      resetLayoutTitle: 'Réinitialiser la disposition',
      resetLayoutDesc: 'Proportions optimales pour cet écran',
      confirmRestart: 'Confirmer le redémarrage',
      confirmRestartHint: 'Confirmer',
    },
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
        name: 'Capacitor 8, React 19, Lucide, Apache Commons Compress, XZ',
        license: 'MIT / ISC / Apache 2.0 / 0BSD',
        role: 'Interface, pont Android et décompression d’archives .zip / .7z',
      },
      {
        name: 'Space Grotesk & Plus Jakarta Sans',
        license: 'SIL OFL 1.1',
        role: 'Polices typographiques embarquées localement',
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
        name: 'React 19, Vite, Lucide',
        license: 'MIT / ISC',
        role: 'Interface Web PWA',
      },
      {
        name: '7z-wasm (7-Zip)',
        license: 'LGPL-2.1+ & unRAR',
        role: 'Décompression d’archives .7z dans le navigateur. Conformément à la licence unRAR d’Alexander Roshal, le code unRAR ne peut pas être utilisé pour recréer l’algorithme de compression RAR ni développer un archiveur compatible RAR (WinRAR).',
      },
      {
        name: 'Space Grotesk & Plus Jakarta Sans',
        license: 'SIL OFL 1.1',
        role: 'Polices typographiques auto-hébergées',
      },
    ],
  },
  privacyPolicyLabel: 'Politique de confidentialité WebSPELL',
  androidSourceCodeLabel: 'Code source Android (GPLv3)',
  webCompanion: {
    backToOverview: 'Présentation Android',
    noticeTitle: 'Version navigateur légère',
    noticeBody:
      'Idéale sur ordinateur pour dépanner en 8 et 16 bits. Sur smartphone, l’application Android offre les 60 ips natifs, la N64 et les codes de triche.',
    androidNoticeTitle: 'Vous êtes sur Android',
    androidNoticeBody:
      'Passez sur l’application Google Play pour les 60 ips natifs, le plein écran sans barre navigateur, la N64 et les codes de triche gratuits.',
    getOnPlayStore: 'Google Play',
    getAndroidApp: 'Télécharger sur Google Play',
    n64ModalTitle: 'Nintendo 64 disponible sur l’application Android',
    n64ModalBody:
      'Les cartouches Nintendo 64 (.z64, .n64, .v64) nécessitent le moteur 3D natif OpenGL ES 3 que le navigateur ne peut pas exécuter avec fluidité. Retrouvez la N64 en 60 ips gratuits sur Google Play.',
    n64ModalClose: 'Continuer sur le Web',
    dsMobileTipTitle: 'Astuce Nintendo DS sur Android',
    dsMobileTipBody:
      'La DS tourne en 60 ips natifs sans limite mémoire ni ralentissement sur l’application Google Play.',
    dsMobileTipDismiss: 'Fermer l’astuce',
    cheatsGetAndroid: 'Ouvrir sur Google Play',
  },
  landing: {
    navAria: 'Navigation principale',
    navScreens: 'Aperçu',
    navConsoles: 'Consoles',
    navCompare: 'Android vs Web',
    navFaq: 'FAQ',
    navPrivacy: 'Confidentialité',
    navOpenWeb: 'Émulateur en ligne',
    menuButtonLabel: 'Menu',
    heroTitle: 'Votre ludothèque rétro dans une vraie coque Android',
    heroSubtitle:
      'Neuf consoles de la 8 bits à la Nintendo 64 en 60 ips natifs hors-ligne, 7 coques dont Minimale et codes de triche gratuits. Zéro pub, open source.',
    ctaAndroidComing: 'Bientôt sur Google Play',
    ctaAndroidReady: 'Télécharger sur Google Play',
    ctaTryWeb: 'Essayer la version Web légère',
    trustBadgeOffline: '100 % local',
    trustBadgeNoAds: 'Zéro pub',
    trustBadgeOpenSource: 'Code source (GPLv3)',
    stageHint: 'Testez le stick tactile et changez de coque en direct',
    stageModeN64: 'Nintendo 64',
    stageModeDs: 'Double écran DS',
    stageShellAria: 'Choisir une coque SéROM',
    stagePlayNote: 'Rendu natif C++ ARM64 sur Android',
    demoTitle: 'Voir SéROM en action',
    demoSubtitle:
      'Gameplay 60 ips en portrait et mode paysage, 7 coques dont Minimale, menu pause verre dépoli et codes de triche capturés sur Android.',
    demoBadge: '0:30 · 60 ips · Capturé sur Android',
    demoPlayAria: 'Lancer la vidéo de démonstration SéROM',
    demoCaption:
      'Enregistré sur Android avec des jeux homebrews libres : Mission: Lost Control (N64), Goodboy Galaxy (GBA) et POWDER (DS).',
    screensTitle: 'L’application en vrai, sur Android',
    screensIntro:
      'Conçue pour lancer vos jeux en deux secondes, en portrait comme en paysage, avec une interface moderne qui s’efface quand vous jouez.',
    screensLandscapeHeading: 'Mode paysage plein cadre',
    screensLandscapeTabsAria: 'Choisir un aperçu en mode paysage',
    screensLandscapeItems: [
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
        id: 'library',
        title: 'Collection & jaquettes',
        caption: 'Tri par console, favoris, recherche rapide et récupération automatique des pochettes.',
        alt: 'Bibliothèque locale SéROM sur Android avec jaquettes et filtres consoles',
      },
      {
        id: 'menu',
        title: 'Menu pause verre dépoli',
        caption: 'Sauvegardes rapides, avance ×2, capture sans touches et bascule d’orientation en un geste.',
        alt: 'Menu pause verre dépoli SéROM avec sauvegardes rapides et outils de partie',
      },
      {
        id: 'skins',
        title: '7 coques + mode Minimale',
        caption: 'Changez de coque en pleine partie et ajustez l’opacité du mode transparent.',
        alt: 'Sélecteur des 7 coques en direct dans SéROM dont la coque Minimale transparente',
      },
      {
        id: 'cheats',
        title: 'Codes de triche gratuits',
        caption: 'Saisie manuelle ou import .cht sans paywall, activables en direct sur Android.',
        alt: 'Écran des codes de triche gratuits SéROM avec saisie manuelle et import .cht',
      },
    ],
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
        body: 'Votre partie s’enregistre automatiquement dès que vous quittez ou recevez un appel, en plus des sauvegardes rapides et fichiers .sav exportables.',
      },
      {
        title: 'Sept coques néo-rétro, Minimale & paysage',
        body: 'Sérum Lime, Labo 89, Corail Pop, Fumé Translucide, Indigo Arcade, Obsidienne et Minimale transparente. Personnalisez chaque touche ou jouez à la manette Bluetooth.',
      },
      {
        title: 'Codes de triche gratuits sans paywall',
        body: 'Ajoutez vos propres codes manuellement ou importez vos fichiers .cht et activez-les en pleine partie sur Android, sans abonnement ni option payante.',
      },
      {
        title: '100 % local, zéro pub & open source GPLv3',
        body: 'Aucune ROM ni aucun compte requis. Vos cartouches et sauvegardes restent strictement sur votre appareil et le code Android est vérifiable sur GitHub.',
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
        criterion: 'Codes de triche (.cht)',
        android: 'Gratuits en direct : saisie manuelle et import .cht inclus',
        web: 'Non pris en charge dans le moteur navigateur',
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
    faqTitle: 'Questions fréquentes',
    faqIntro:
      'L’essentiel pour démarrer sereinement avant d’installer SéROM.',
    faqItems: [
      {
        question: 'Pourquoi aucun jeu n’est fourni avec SéROM ?',
        answer:
          'SéROM est un lecteur multi-consoles vierge. Pour respecter le droit d’auteur, aucune ROM ni aucun BIOS propriétaire n’est inclus : vous importez uniquement vos propres sauvegardes de cartouches ou jeux homebrew libres.',
      },
      {
        question: 'Quels formats de fichiers et archives sont acceptés ?',
        answer:
          'SéROM accepte les cartouches .gb, .gbc, .gba, .nds, .nes, .sfc, .smc, .md, .gen, .smd, .gg ainsi que .z64, .n64 et .v64 sur Android, directement ou compressées en .zip et .7z.',
      },
      {
        question: 'SéROM est-il vraiment gratuit, sans publicité et hors-ligne ?',
        answer:
          'Oui. Toutes les consoles, les 7 coques, les sauvegardes rapides et les codes de triche .cht sont gratuits, sans publicité, sans création de compte et fonctionnent hors-ligne.',
      },
      {
        question: 'Mes sauvegardes .sav sont-elles compatibles et exportables ?',
        answer:
          'Oui. En plus de la reprise automatique et des sauvegardes rapides, SéROM lit et exporte les sauvegardes universelles .sav, .srm et .dsv compatibles avec les autres émulateurs.',
      },
      {
        question: 'Puis-je jouer avec une manette Bluetooth ou USB ?',
        answer:
          'Oui. Les manettes Bluetooth et USB standard (Xbox, PlayStation, 8BitDo, Backbone, Razer Kishi...) sont reconnues automatiquement, et les commandes tactiles s’effacent pour libérer l’écran.',
      },
      {
        question: 'Le projet est-il open source et mes données restent-elles privées ?',
        answer:
          'Oui. Le code source Android est publié sous licence GPLv3 sur GitHub. Vos jeux et sauvegardes restent 100 % stockés localement sur votre appareil, sans traceur ni collecte de données.',
      },
    ],
    closingTitle: 'Prêt à lancer une cartouche dès maintenant',
    closingBody:
      'Téléchargez gratuitement SéROM sur Google Play pour profiter des 9 consoles en 60 ips natifs hors-ligne, ou essayez l’émulateur en ligne sur vos jeux 8 et 16 bits.',
    closingWebLink: 'Ouvrir l’émulateur Web léger',
    footerNote:
      'SéROM est une application indépendante sans publicité. Aucune ROM ni aucun BIOS n’est inclus.',
    footerDisclaimer:
      'Nintendo 64, Nintendo DS, Mega Drive et Game Gear sont des marques déposées de leurs propriétaires respectifs. SéROM est un projet indépendant non affilié à aucun constructeur.',
    footerPrivacy: 'Politique de confidentialité',
    footerLegal: 'Mentions légales',
    footerOpenSource: 'Code source (GPLv3)',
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
    defaultShellTitle: 'Default skin',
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
    shellForGame: 'Skin for this game',
    universalSaveTitle: 'Backup & transfer',
    gameBackupSummary: (hasSram, statesCount) =>
      hasSram && statesCount > 0
        ? `In-game save + ${statesCount} state${statesCount > 1 ? 's' : ''}`
        : statesCount > 0
          ? `${statesCount} save state${statesCount > 1 ? 's' : ''} stored`
          : hasSram
            ? 'In-game save (.sav) stored'
            : 'No saves recorded yet for this game.',
    sramPresent: 'Cartridge save data is stored for this game.',
    sramAbsent: 'No cartridge save data recorded yet for this game.',
    exportBtn: 'Export',
    importBtn: 'Import',
    exportZipTitle: 'Full backup (.zip)',
    exportZipDesc: 'In-game save + save states',
    exportSramTitle: 'In-game save (.sav)',
    exportSramDesc: 'Other emulators (no save states)',
    importSram: 'Import (.zip / .sav)',
    exportGameZip: 'Export (.zip)',
    exportSram: 'Export .sav',
    sramOnlyLabel: 'Cartridge memory (.sav)',
    deleteSramAria: 'Delete cartridge save (.sav)',
    deleteSramConfirmTitle: 'Delete cartridge save (.sav)?',
    deleteSramConfirmBody:
      'In-game progress stored on this cartridge will be permanently deleted.',
    deleteAllSaves: 'Delete all',
    deleteAllSavesConfirmTitle: 'Delete all saves for this game?',
    deleteAllSavesConfirmBody: (hasSram, statesCount) =>
      hasSram && statesCount > 0
        ? `Permanently deletes the cartridge save (.sav) and ${
            statesCount > 1 ? `all ${statesCount} save states` : '1 save state'
          }. Your ROM stays in your collection.`
        : hasSram
          ? 'Permanently deletes the cartridge save (.sav). Your ROM stays in your collection.'
          : `Permanently deletes ${
              statesCount > 1 ? `all ${statesCount} save states` : '1 save state'
            } for this game. Your ROM stays in your collection.`,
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
    optionsTitle: 'Skin & Settings',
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
    shellAndOptions: 'Skin & Options',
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
    liveShellTitle: 'Live skin',
    dsDisplayLabel: 'DS display',
    n64RenderLabel: 'N64 3D engine (per game)',
    n64RenderAuto: 'Auto',
    n64RenderFast: 'Fast',
    n64RenderCompat: 'Compat (LLE)',
    screenFilterLabel: 'Video filter',
    hapticsLabel: 'Haptic feedback',
    uiSoundsLabel: 'Interface sounds',
    autoSaveLabel: 'Auto-resume',
    landscapeShell: 'Landscape skin',
    portraitShell: 'Portrait skin',
    idealFit: 'Ideal fit',
    cartridgeSaveTitle: 'Cartridge save (.sav / .srm / .dsv)',
    exportSram: 'Export .sav',
    importSram: 'Import .sav / .dsv',
    restartConsole: 'Restart console',
    returnToLibrary: 'Back to collection',
    unmute: 'Unmute audio',
    mute: 'Mute audio',
    switchToLandscape: 'Switch to landscape skin',
    switchToPortrait: 'Switch to portrait skin',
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
    shellAssigned: 'Skin set for this game',
    sramImported: '.sav / .srm save imported',
    gameSaveImportedFull: (hasSram, statesCount) =>
      hasSram && statesCount > 0
        ? `Save imported (.sav + ${statesCount} state${statesCount > 1 ? 's' : ''})`
        : statesCount > 0
          ? `${statesCount} save state${statesCount > 1 ? 's' : ''} imported`
          : '.sav / .srm save imported',
    sramDeleted: 'Cartridge save (.sav) deleted',
    gameSavesDeleted: 'All saves for this game have been deleted',
    sramNoneToExport: 'No save data to export for this game',
    sramShareTitle: 'Share or save cartridge backup',
    sramReadyToShare: '.sav backup saved',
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
    landscapeToast: 'Landscape skin',
    portraitToast: 'Portrait skin',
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
    minimal: 'Minimal',
  },
  v110: {
    sortRecent: 'Recent',
    sortAlpha: 'A → Z',
    sortMostPlayed: 'Most played',
    sortAria: 'Change sort order',
    favoritesFilterAria: 'Filter by favorites',
    favoriteToggleAria: 'Toggle favorite',
    addToFavorites: 'Add to favorites',
    removeFromFavorites: 'Remove from favorites',
    searchToggleAria: 'Search games',
    allConsolesSelect: (n) => `Consoles (${n})`,
    gamepadConnectedBadge: 'Gamepad',
    emptyStepsTitle: 'Ready to play in 30 seconds',
    emptyStep1Title: 'Prepare your files',
    emptyStep1Desc: '.gba, .nds, .z64, .sfc, .md, .zip or .7z',
    emptyStep1DescWeb: '.gba, .gbc, .nds, .sfc, .md, .zip or .7z',
    emptyStep2Title: 'Import cartridges',
    emptyStep2Desc: 'Tap "+" to add one or multiple games',
    emptyStep3Title: 'Play 100% offline',
    emptyStep3Desc: 'Auto-resume to the second and zero ads',
    openFaqBtn: 'Open Guide & FAQ',
    gameTabs: {
      saves: 'Saves',
      appearance: 'Appearance',
      cheats: 'Cheats',
    },
    renameAria: 'Rename this cartridge',
    cheats: {
      title: 'Cheat codes',
      subtitle: 'Codes & .cht',
      addCodeBtn: 'Add code',
      importChtBtn: 'Import .cht',
      namePlaceholder: 'Code name (e.g. Infinite Lives)',
      codePlaceholder: 'Code (e.g. 82024042 0063 or one per line)',
      formatHint: 'GameShark, Action Replay, Game Genie or multi-line',
      addSubmit: 'Add',
      disableAll: 'Disable all',
      emptyTitle: 'No cheat codes yet',
      emptyDesc:
        'Enter a code manually or import a RetroArch .cht file for this game.',
      safetyTip: 'Tip: create a save state before enabling cheat codes.',
      activeCount: (n) => (n === 1 ? '1 active' : `${n} active`),
      webNote:
        'Codes are saved for this game and applied live by the native Android engine.',
      importedToast: (n) =>
        n > 1 ? `${n} codes imported (.cht)` : '1 code imported (.cht)',
      importEmptyToast: 'No valid codes found in this .cht file.',
      addedToast: 'Cheat code added.',
      disabledAllToast: 'All cheat codes disabled.',
      deleteAll: 'Delete all',
      deleteAllConfirmTitle: (n) =>
        n > 1 ? `Delete all ${n} codes?` : 'Delete this code?',
      deleteAllConfirmBody:
        'All cheat codes saved for this game will be permanently removed.',
      deletedAllToast: 'All cheat codes deleted.',
    },
    settingsGroups: {
      consoleAndControls: 'Console & Controls',
      systemsAndData: 'Systems & Data',
      helpAndAbout: 'Help & About',
    },
    settingsNav: {
      shellsTouch: 'Skins & Touch',
      gamepad: 'Controller',
      displayPlay: 'Display & Gameplay',
      consolesBios: 'Systems & BIOS',
      savesCovers: 'Saves & Artwork',
      guideFaq: 'Guide & FAQ',
      support: 'Support',
      licensesPrivacy: 'Licenses & Privacy',
      backToSettings: 'Settings',
      footerSummary: 'SéROM · 100% offline · Zero ads, no accounts',
    },
    minimal: {
      badgeNew: 'New',
      opacityTitle: 'Minimal skin opacity',
      opacityDesc: 'Touch controls transparency in fullscreen Minimal mode',
      snapGridTitle: 'Snap to grid',
      snapGridDesc: 'Aligns touch control clusters cleanly while editing',
      hitboxesTitle: 'Show touch hitboxes',
      hitboxesDesc: 'Displays the active touch area around buttons while editing',
      layoutNote:
        'One custom portrait and landscape layout is automatically saved per console.',
    },
    gamepadScreen: {
      connectedTitle: (n) =>
        n > 1 ? `${n} controllers connected` : '1 controller connected',
      waitingTitle: 'Waiting for a controller',
      waitingDesc:
        'Pair your Bluetooth controller (Xbox, PlayStation, 8BitDo, Switch Pro, Backbone…) or plug via USB, then press any button.',
      hideTouchTitle: 'Hide touch skin',
      hideTouchDesc:
        'Automatically switches to clean fullscreen when a physical controller is active',
      liveTesterTitle: 'Live tester',
      liveTesterHint: 'Press any button on your controller to verify detection.',
      pressedLabel: 'Active',
    },
    savesScreen: {
      autoBackupTitle: 'Save persistence & Android Auto Backup',
      autoBackupDesc:
        'Your .sav files are linked to each game fingerprint: kept on removal when checked, and backed up via Google Android Auto Backup if enabled on your device.',
      archiveTitle: 'Full saves backup (.zip)',
      archiveDesc:
        'Export all or selected game saves (.sav & save states) to My Files, Downloads, SD card or Drive, and restore them in one tap.',
      archiveSummary: (gamesCount, statesCount) =>
        statesCount > 0
          ? `${gamesCount} ${gamesCount > 1 ? 'games' : 'game'} · ${statesCount} ${statesCount > 1 ? 'states' : 'state'}`
          : `${gamesCount} ${gamesCount > 1 ? 'saved games' : 'saved game'}`,
      archiveEmpty: 'No local saves recorded yet.',
      exportZipBtn: 'Export (.zip)',
      importZipBtn: 'Import (.zip)',
      pickerTitle: 'Choose games to export',
      selectAll: 'Select all',
      deselectAll: 'Deselect all',
      selectedCount: (selected, total) => `${selected} / ${total}`,
      includeStatesTitle: 'Include save states',
      includeStatesDesc:
        'Adds quick save states (.state) and thumbnails (larger archive for DS / N64)',
      sramPill: '.sav',
      statesPill: (count) => `${count} ${count > 1 ? 'states' : 'state'}`,
      orphanBadge: 'Removed ROM',
      saveArchiveBtn: (count) => `Save .zip archive (${count})`,
      exportingBtn: 'Building archive…',
      importingBtn: 'Restoring…',
      exportSuccess: (sramCount, stateCount) =>
        stateCount > 0
          ? `Archive saved (${sramCount} .sav · ${stateCount} state${stateCount > 1 ? 's' : ''}).`
          : `Archive saved (${sramCount} .sav save${sramCount > 1 ? 's' : ''}).`,
      importSuccess: (sramCount, stateCount) =>
        stateCount > 0
          ? `Restored ${sramCount} .sav and ${stateCount} save state${stateCount > 1 ? 's' : ''}.`
          : `Restored ${sramCount} .sav save${sramCount > 1 ? 's' : ''}.`,
      importSuccessPendingRoms: (sramCount, stateCount) =>
        `Restored (${sramCount} .sav · ${stateCount} states): re-import your ROMs to reconnect them automatically.`,
      archiveError: 'Could not process this saves archive.',
      deleteAllBtn: 'Delete all',
      deleteAllConfirmTitle: 'Delete all saves?',
      deleteAllConfirmBody: (gamesCount, statesCount) =>
        `Permanently deletes .sav files and save states for ${gamesCount} ${
          gamesCount > 1 ? 'games' : 'game'
        }${
          statesCount > 0
            ? ` (${statesCount} save state${statesCount > 1 ? 's' : ''})`
            : ''
        }. Your ROMs and covers remain untouched.`,
      deleteAllConfirmBtn: 'Delete all',
      deletingAllBtn: 'Deleting…',
      deleteAllSuccess: 'All saves have been deleted.',
    },
    supportScreen: {
      bugTitle: 'Report a bug',
      bugDesc: 'Email android@webspell.fr',
      rateTitle: 'Rate SéROM on Google Play',
      rateDesc: 'Reviews help an independent ad-free project grow',
      shareTitle: 'Share SéROM',
      shareDesc: 'Send serom.app link to a friend',
      shareCopied: 'serom.app link copied to clipboard.',
      shareText:
        'Check out SéROM, an ad-free 100% offline retro emulator for Android running 9 consoles at 60 fps: https://serom.app',
    },
    faq: {
      title: 'Frequently asked questions',
      items: [
        {
          q: 'Why are no games included in SéROM?',
          a: 'SéROM is a 100% legal BYOR player. Just like a music player ships without songs, you import your own legal cartridge backups or free indie homebrews.',
        },
        {
          q: 'Which file formats are supported?',
          a: 'All standard formats (.gb, .gbc, .gba, .nds, .nes, .sfc, .smc, .md, .gen, .smd, .gg, .z64, .n64, .v64) as well as .zip and .7z archives directly without manual extraction.',
        },
        {
          q: 'Will I keep my saves if I remove a game or reinstall?',
          a: 'Yes: your .sav files and save states are matched by game fingerprint. Keep the option checked when removing a game and everything restores on re-import. Android Auto Backup also backs up .sav files automatically.',
        },
        {
          q: 'How do cheat codes and .cht files work?',
          a: 'Open any game’s menu (•••) under the Cheats tab, or tap Cheats in the In-Game Pause Menu. You can enter codes manually (GameShark, Action Replay, Game Genie) or import RetroArch .cht files.',
        },
        {
          q: 'How do I connect a Bluetooth or USB controller?',
          a: 'Pair your gamepad in Android Bluetooth settings (or plug in via USB-C). SéROM detects it automatically on the first button press and can hide on-screen touch controls.',
        },
      ],
    },
    pauseMenu: {
      toolsHeading: 'Session tools',
      consoleHeading: 'Console & Controls',
      cheatTile: 'Cheats',
      cheatDesc: 'Codes & .cht',
      fastDesc: 'Speed up gameplay',
      captureDesc: 'Clean screen capture',
      orientationTitle: 'Orientation',
      orientationToLandscape: 'Switch to landscape',
      orientationToPortrait: 'Switch to portrait',
      controlsDesc: 'Move and resize on-screen layout',
      saveDesc: 'Save state',
      loadDesc: 'Quick list',
      quitBtn: 'Quit',
      resumeBtn: 'Resume',
      resetLayoutTitle: 'Reset layout',
      resetLayoutDesc: 'Optimal fit for this screen',
      confirmRestart: 'Confirm restart',
      confirmRestartHint: 'Confirm',
    },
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
        name: 'Capacitor 8, React 19, Lucide, Apache Commons Compress, XZ',
        license: 'MIT / ISC / Apache 2.0 / 0BSD',
        role: 'UI, Android bridge and .zip / .7z archive extraction',
      },
      {
        name: 'Space Grotesk & Plus Jakarta Sans',
        license: 'SIL OFL 1.1',
        role: 'Locally bundled typefaces',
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
        name: 'React 19, Vite, Lucide',
        license: 'MIT / ISC',
        role: 'PWA web interface',
      },
      {
        name: '7z-wasm (7-Zip)',
        license: 'LGPL-2.1+ & unRAR',
        role: 'In-browser .7z archive extraction. Per Alexander Roshal’s unRAR license, the unRAR code may not be used to re-create the RAR compression algorithm or develop a RAR (WinRAR) compatible archiver.',
      },
      {
        name: 'Space Grotesk & Plus Jakarta Sans',
        license: 'SIL OFL 1.1',
        role: 'Self-hosted typefaces',
      },
    ],
  },
  privacyPolicyLabel: 'WebSPELL Privacy Policy',
  androidSourceCodeLabel: 'Android source code (GPLv3)',
  webCompanion: {
    backToOverview: 'Android overview',
    noticeTitle: 'Lightweight browser mode',
    noticeBody:
      'Handy on desktop for quick 8-bit and 16-bit play. On phones, the Android app adds native 60fps, N64 and free cheat codes.',
    androidNoticeTitle: 'You’re on Android',
    androidNoticeBody:
      'Switch to the Google Play app for native 60fps, immersive fullscreen, Nintendo 64 and free cheat codes.',
    getOnPlayStore: 'Google Play',
    getAndroidApp: 'Get it on Google Play',
    n64ModalTitle: 'Nintendo 64 requires the Android app',
    n64ModalBody:
      'Nintendo 64 cartridges (.z64, .n64, .v64) need a native OpenGL ES 3 engine that web browsers cannot run smoothly. Play N64 at native 60fps for free on Google Play.',
    n64ModalClose: 'Stay on Web',
    dsMobileTipTitle: 'Nintendo DS tip for Android',
    dsMobileTipBody:
      'DS runs at native 60fps with no browser memory limits or stutters on the Google Play app.',
    dsMobileTipDismiss: 'Dismiss tip',
    cheatsGetAndroid: 'Get on Google Play',
  },
  landing: {
    navAria: 'Primary navigation',
    navScreens: 'Preview',
    navConsoles: 'Consoles',
    navCompare: 'Android vs Web',
    navFaq: 'FAQ',
    navPrivacy: 'Privacy',
    navOpenWeb: 'Online emulator',
    menuButtonLabel: 'Menu',
    heroTitle: 'Your retro library inside a true Android shell',
    heroSubtitle:
      'Nine consoles from 8-bit handhelds to Nintendo 64 at native 60fps offline, 7 shells including Minimal and free cheat codes. Zero ads, open source.',
    ctaAndroidComing: 'Coming soon on Google Play',
    ctaAndroidReady: 'Get it on Google Play',
    ctaTryWeb: 'Try the lightweight web version',
    trustBadgeOffline: '100% local',
    trustBadgeNoAds: 'Zero ads',
    trustBadgeOpenSource: 'Source code (GPLv3)',
    stageHint: 'Drag the analog stick and switch shells live',
    stageModeN64: 'Nintendo 64',
    stageModeDs: 'Dual-screen DS',
    stageShellAria: 'Choose a SeROM shell',
    stagePlayNote: 'Native ARM64 C++ engine on Android',
    demoTitle: 'See SeROM in action',
    demoSubtitle:
      'Real 60fps gameplay in portrait and landscape, 7 shells including Minimal, frosted pause menu and free cheats recorded straight on Android.',
    demoBadge: '0:30 · 60fps · Recorded on Android',
    demoPlayAria: 'Play SeROM demo video',
    demoCaption:
      'Recorded on Android using free indie homebrews: Mission: Lost Control (N64), Goodboy Galaxy (GBA) and POWDER (DS).',
    screensTitle: 'The real app, on Android',
    screensIntro:
      'Built to get you playing in two taps, in portrait or landscape, with a clean UI that stays out of your way.',
    screensLandscapeHeading: 'Full-width landscape mode',
    screensLandscapeTabsAria: 'Choose a landscape preview',
    screensLandscapeItems: [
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
        id: 'library',
        title: 'Local library & box art',
        caption: 'Console filters, favorites, quick search and automatic cover art lookup.',
        alt: 'SeROM local game library on Android with box art and console filters',
      },
      {
        id: 'menu',
        title: 'Frosted-glass pause menu',
        caption: 'Quick save states, 2x fast-forward, clean screenshots and instant rotation.',
        alt: 'SeROM frosted-glass pause menu with save states and quick game tools',
      },
      {
        id: 'skins',
        title: '7 shells + Minimal mode',
        caption: 'Switch shells mid-game and tune the transparency of the Minimal overlay.',
        alt: 'Live 7-shell picker in SeROM including the Minimal transparent shell',
      },
      {
        id: 'cheats',
        title: 'Free cheat codes',
        caption: 'Manual entry or .cht import with zero paywall, toggleable live on Android.',
        alt: 'SeROM free cheat codes screen with manual entry and .cht file import',
      },
    ],
    consolesTitle: 'Nine classic systems in one place',
    consolesIntro:
      'Import your own cartridges or .zip and .7z archives. SeROM organizes your library, fetches box art automatically and adapts touch controls to each system.',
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
        body: 'Your session saves automatically when you leave or take a phone call, alongside quick save states and exportable .sav files.',
      },
      {
        title: 'Seven neo-retro shells, Minimal & landscape',
        body: 'Serum Lime, Labo 89, Coral Pop, Smoked Crystal, Indigo Arcade, Obsidian and transparent Minimal. Move and scale every cluster or pair a Bluetooth gamepad.',
      },
      {
        title: 'Free cheat codes with zero paywall',
        body: 'Enter your own codes manually or import .cht files and toggle them live on Android, with no subscription or locked features.',
      },
      {
        title: '100% local, zero ads & GPLv3 open source',
        body: 'No bundled ROMs and no account needed. Your games and saves stay strictly on your device and the Android source code is public on GitHub.',
      },
    ],
    compareTitle: 'Why the Android app makes the difference',
    compareIntro:
      'The online emulator lets you preview the interface or play lightweight 8-bit and 16-bit games, while browser restrictions noticeably degrade heavy 3D titles and battery efficiency.',
    compareCaption: 'Honest comparison between the SeROM Android app and the lightweight web browser version',
    compareColCriterion: 'Feature',
    compareColAndroid: 'SeROM Android App',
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
        criterion: 'Cheat codes (.cht)',
        android: 'Free live cheats: manual entry and .cht import included',
        web: 'Not supported in the browser engine',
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
    faqTitle: 'Frequently asked questions',
    faqIntro:
      'Everything you need to know before installing SeROM.',
    faqItems: [
      {
        question: 'Why are no games included with SeROM?',
        answer:
          'SeROM is a clean multi-console emulator. To respect copyright, no commercial ROMs or proprietary BIOS files are bundled: you import only your own cartridge backups or free homebrew games.',
      },
      {
        question: 'Which file formats and archives are supported?',
        answer:
          'SeROM supports .gb, .gbc, .gba, .nds, .nes, .sfc, .smc, .md, .gen, .smd, .gg plus .z64, .n64 and .v64 on Android, either directly or inside .zip and .7z archives.',
      },
      {
        question: 'Is SeROM really free, ad-free and offline?',
        answer:
          'Yes. All 9 consoles, all 7 shells, quick save states and .cht cheat codes are free with zero ads, zero accounts and full offline support.',
      },
      {
        question: 'Are my .sav files compatible and exportable?',
        answer:
          'Yes. Alongside automatic resume and quick save states, SeROM imports and exports standard .sav, .srm and .dsv battery saves compatible with other emulators.',
      },
      {
        question: 'Can I use a Bluetooth or USB controller?',
        answer:
          'Yes. Standard Bluetooth and USB controllers (Xbox, PlayStation, 8BitDo, Backbone, Razer Kishi...) work out of the box, and on-screen controls hide automatically.',
      },
      {
        question: 'Is the project open source and does it respect my privacy?',
        answer:
          'Yes. The Android source code is published under the GPLv3 license on GitHub. Your games and saves stay 100% local on your device with no trackers or data collection.',
      },
    ],
    closingTitle: 'Ready to try a cartridge right now',
    closingBody:
      'Download SeROM for free on Google Play to enjoy all 9 consoles at native 60 fps offline, or try the lightweight web emulator with your 8-bit and 16-bit games.',
    closingWebLink: 'Open lightweight web emulator',
    footerNote:
      'SeROM is an independent ad-free application. No ROMs or BIOS files are included.',
    footerDisclaimer:
      'Nintendo 64, Nintendo DS, Mega Drive and Game Gear are registered trademarks of their respective owners. SeROM is an independent project not affiliated with any console manufacturer.',
    footerPrivacy: 'Privacy Policy',
    footerLegal: 'Legal Notice',
    footerOpenSource: 'Source code (GPLv3)',
    footerWebApp: 'Online emulator',
  },
};

const CATALOGS: Record<ResolvedLanguage, TranslationCatalog> = {
  fr: FR,
  en: EN,
};

export function getCatalog(lang: ResolvedLanguage): TranslationCatalog {
  return CATALOGS[lang];
}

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
