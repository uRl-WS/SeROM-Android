/**
 * @author Thomas Perrot <thomas.perrot35@gmail.com>
 * @copyright Copyright (c) 2026 Thomas Perrot.
 * @license GPL-3.0-or-later
 */

import type { AppTranslationCatalog } from './types';

export const APP_FR: AppTranslationCatalog = {
  common: {
    closeWindow: 'Fermer la fenêtre',
    cancel: 'Annuler',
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
      '100 % local dans votre navigateur · Aucun jeu commercial ni BIOS fourni · Sauvegardes .sav / .srm / .dsv compatibles',
    collectionTitle: 'Collection',
    cartridgeCount: (n) => `${n} ${n > 1 ? 'cartouches' : 'cartouche'}`,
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
    screenFilterTitle: 'Rendu vidéo',
    screenFilterDesc: 'Aspect des pixels de la console',
    filterSharp: 'Net',
    filterLcd: 'LCD',
    filterCrt: 'CRT',
    filterSoft: 'Lisse',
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
    supportedConsolesDescAfter: ' (zéro BIOS requis ; BIOS DS et PS1 optionnels).',
    dsSystemFilesTitle: 'Fichiers système DS (optionnels)',
    biosArm7: 'BIOS ARM7',
    biosArm9: 'BIOS ARM9',
    dsFirmware: 'Micrologiciel DS',
    ps1SystemFilesTitle: 'Fichiers système PS1 (optionnels)',
    ps1SystemFilesNote:
      'SéROM intègre déjà un BIOS HLE permettant de lancer la majorité des jeux PS1 sans fichier. Importer votre propre BIOS améliore la compatibilité de certains titres.',
    biosPs1Eu: 'BIOS PS1 Europe (PAL)',
    biosPs1Us: 'BIOS PS1 Amérique (NTSC-U)',
    biosPs1Jp: 'BIOS PS1 Japon (NTSC-J)',
    biosPs1Classic: 'BIOS PS1 Classique',
    installed: 'Installé',
    importBtn: 'Importer',
    removeBiosAria: (fileName) => `Retirer ${fileName}`,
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
    exportBtn: 'Exporter',
    importBtn: 'Importer',
    exportZipTitle: 'Archive complète (.zip)',
    exportZipDesc: 'Sauvegarde interne + instantanés',
    exportSramTitle: 'Sauvegarde interne (.sav)',
    exportSramDesc: 'Autres émulateurs (sans instantanés)',
    exportSram: 'Exporter .sav',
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
    landscape: 'Horizontal',
    portrait: 'Vertical',
    capturingShort: 'Capture...',
    captureTile: 'Capture',
    exitFullscreen: 'Quitter plein écran',
    fullscreen: 'Plein écran',
    controlsAndScreen: 'Touches & Écran',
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
    ps1PadLabel: 'Manette PS1 (par jeu)',
    ps1PadStandard: 'Standard',
    ps1PadAnalog: 'Analogique',
    ps1PadTileStandard: 'Croix PS1',
    ps1PadTileAnalog: 'Analogique',
    discLabel: 'Changement de disque',
    discCurrent: (current, total) => `Disque ${current} / ${total}`,
    discOption: (n) => `Disque ${n}`,
    discSwitching: 'Changement...',
    screenFilterLabel: "Rendu de l'écran",
    hapticsLabel: 'Retour haptique',
    uiSoundsLabel: "Sons de l'interface",
    autoSaveLabel: 'Reprise automatique',
    landscapeShell: 'Coque horizontale',
    portraitShell: 'Coque verticale',
    cartridgeSaveTitle: 'Sauvegarde cartouche (.sav / .srm / .dsv)',
    exportSram: 'Exporter .sav',
    importSram: 'Importer .sav / .dsv',
    restartConsole: 'Redémarrer la console',
    unmute: 'Réactiver le son',
    mute: 'Couper le son',
    resumeGame: 'Reprendre la partie',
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
    groupPs1: 'Boutons △ / ○ / × / □',
    groupAb: 'Boutons A / B',
    groupShoulders: 'Gâchettes L / R',
    groupShouldersPs1: 'Gâchettes L1 / L2 / R1 / R2',
    groupShoulderLeft: 'Gâchette L',
    groupShoulderRight: 'Gâchette R',
    groupShoulderLeftPs1: 'Gâchettes L1 / L2',
    groupShoulderRightPs1: 'Gâchettes R1 / R2',
    groupStickLeft: 'Stick analogique',
    groupStickRight: 'Stick droit',
    groupComboLR: 'Combo L + R',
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
    ps1StickAria: 'Stick analogique gauche PS1',
    ps1RightStickAria: 'Stick analogique droit PS1',
    ps1AnalogToggleAria: 'Basculer entre mode Standard et Analogique PS1',
    pspStickAria: 'Stick analogique PSP',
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
    gameSavesDeleted: 'Toutes les sauvegardes de ce jeu ont été supprimées',
    sramNoneToExport: 'Aucune sauvegarde à exporter pour ce jeu',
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
    ps1PadStandardEnabled: 'Manette PS1 Standard (croix) activée',
    ps1PadAnalogEnabled: 'Manette PS1 Analogique (stick) activée',
    discChanged: (n) => `Disque ${n} inséré`,
    discChangeError: 'Impossible de changer de disque pour le moment',
    ps1LibCryptMissingSbi:
      'Jeu PAL protégé (LibCrypt) : ajoutez le fichier .sbi correspondant dans le dossier du jeu (et idéalement un BIOS PS1 PAL) en cas d’écran noir.',
    editorSnapOnToast: 'Aimantation & guides d’alignement activés',
    editorSnapOffToast: 'Aimantation désactivée (placement libre)',
    editorHitboxesOnToast: 'Zones tactiles affichées',
    editorHitboxesOffToast: 'Zones tactiles masquées',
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
    ps1: {
      label: 'Console 32 bits 3D',
      bezelCaption: 'SÉROM · 32-BIT CD',
    },
    psp: {
      label: 'Portable 16:9 3D',
      bezelCaption: 'SÉROM · WIDE 16:9',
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
    addToFavorites: 'Ajouter aux favoris',
    removeFromFavorites: 'Retirer des favoris',
    searchToggleAria: 'Rechercher un jeu',
    allConsolesSelect: (n) => `Consoles (${n})`,
    gamepadConnectedBadge: 'Manette',
    emptyStepsTitle: 'Prêt à jouer en 30 secondes',
    emptyStep1Title: 'Préparez vos fichiers',
    emptyStep1Desc: '.chd, .pbp, .z64, .nds, .gba, .sfc, .md, .zip ou .7z',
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
        'Découvre SéROM, un émulateur rétro Android 11 consoles (dont PS1, PSP et N64) en 60 ips natifs, sans pub et 100 % local : https://serom.app',
    },
    faq: {
      title: 'Questions fréquentes',
      items: [
        {
          q: 'Pourquoi aucun jeu n’est inclus dans SéROM ?',
          a: 'SéROM est un lecteur 100 % légal (BYOR). Comme un lecteur audio ne contient pas de musique, vous utilisez vos propres sauvegardes légales de cartouches/disques ou des jeux indépendants gratuits (homebrews).',
        },
        {
          q: 'Quels formats de fichiers sont acceptés (11 consoles) ?',
          a: 'PSP (.iso, .cso, .chd, .pbp), PS1 (.chd, .pbp, .cue/.bin, .m3u + .sbi), N64 (.z64, .n64, .v64), DS (.nds) et cartouches 8/16/32 bits (.gba, .gbc, .gb, .sfc, .smc, .nes, .md, .gen, .smd, .gg), ainsi que les archives .zip et .7z.',
        },
        {
          q: 'Comment lier un dossier ROM sans copier les fichiers (Android) ?',
          a: 'Dans Réglages → Sauvegardes & Jaquettes, liez un sous-dossier dédié (ex. Documents/ROMs) : SéROM lit directement vos gros jeux PS1/PSP sans dupliquer l’espace disque. Sur Android 11+, évitez la racine brute de Téléchargements et créez un sous-dossier.',
        },
        {
          q: 'PS1 : pourquoi un jeu PAL reste-t-il sur un écran noir (.sbi) ?',
          a: 'Certains jeux PS1 européens utilisent la protection LibCrypt. Placez le fichier .sbi correspondant dans le même dossier (même nom que le disque ou son numéro de série, ex. SLES_020.82.sbi) : SéROM le détecte automatiquement. Pour les jeux multi-CD, listez chaque disque dans un fichier .m3u pour changer de CD depuis le Menu Pause.',
        },
        {
          q: 'Quel format privilégier pour la PS1 et la PSP ?',
          a: 'Préférez le format .chd (PS1 et PSP) ou .cso (PSP) : fichier unique, 30 à 50 % plus léger qu’un .cue/.bin ou .iso, et lancement instantané sans extraction.',
        },
        {
          q: 'Comment importer un skin (.deltaskin / .seromskin) ?',
          a: 'Dans Réglages → Coques & Tactile ou depuis le Menu Pause en jeu, touchez la pastille Personnalisé pour importer un fichier .seromskin, .deltaskin, .manicskin ou .gammaskin (skins DS double écran inclus). Créez ou téléchargez des skins gratuits sur serom.app/skins.',
        },
        {
          q: 'Mes sauvegardes sont-elles conservées si je retire un jeu ou désinstalle ?',
          a: 'Oui : vos fichiers .sav, .dsv, Memory Stick PSP et instantanés sont associés à l’empreinte unique du jeu. Si vous gardez l’option cochée lors du retrait, tout revient automatiquement au réimport. Vous pouvez aussi tout exporter en .zip.',
        },
        {
          q: 'Comment utiliser des codes de triche ou un fichier .cht ?',
          a: 'Ouvrez la fiche d’un jeu (•••) onglet Triche, ou la tuile Triche depuis le Menu Pause en plein jeu. Vous pouvez saisir un code manuellement (GameShark, Action Replay, Game Genie) ou importer directement un fichier .cht RetroArch.',
        },
        {
          q: 'Comment brancher et remapper une manette Bluetooth ou USB ?',
          a: 'Appairez votre manette dans Android (ou branchez-la en USB-C) : SéROM la détecte automatiquement et masque les touches tactiles. Dans Réglages → Manette, personnalisez chaque console, la zone morte, les 5 boutons bonus (Menu, ×2, Save, Combo L+R, Hold) et les profils J1/J2. L3+R3 ou SELECT+START ouvrent toujours le menu en secours.',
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
        name: 'PCSX ReARMed',
        license: 'GPLv2+',
        role: 'Émulation PlayStation 1 (PS1) ARM64 avec BIOS HLE intégré',
      },
      {
        name: 'PPSSPP (v2.0.1)',
        license: 'GPLv2+',
        role: 'Émulation PlayStation Portable (PSP) OpenGL ES 3 avec assets libres intégrés',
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
    web: __SEROM_ANDROID__
      ? []
      : [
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
      {
        name: 'Tobu Tobu Girl Deluxe (Tangram Games)',
        license: 'MIT / CC BY 4.0',
        role: 'Jeu homebrew Game Boy Color libre proposé en démo sur la version Web uniquement',
      },
      {
        name: 'Glacia Dungeon (NotImplementedLife)',
        license: 'GPLv3',
        role: 'Jeu homebrew Game Boy Advance libre proposé en démo sur la version Web uniquement',
      },
    ],
  },
  privacyPolicyLabel: 'Politique de confidentialité WebSPELL',
  androidSourceCodeLabel: 'Code source Android (GPLv3)',
  webCompanion: __SEROM_ANDROID__
    ? ({} as AppTranslationCatalog['webCompanion'])
    : {
        backToOverview: 'Présentation Android',
        noticeTitle: 'Version navigateur légère',
        noticeBody:
          'Idéale sur ordinateur pour dépanner en 8 et 16 bits ou tester des skins. Sur smartphone, l’application Android offre les 11 consoles (PSP, PS1, N64 incluses), les 60 ips natifs et les codes de triche.',
        androidNoticeTitle: 'Vous êtes sur Android',
        androidNoticeBody:
          'Passez sur l’application Google Play pour les 11 consoles (PSP, PS1, N64), le dossier ROM sans copie, les 60 ips natifs et les codes de triche gratuits.',
        getOnPlayStore: 'Google Play',
        getAndroidApp: 'Télécharger sur Google Play',
        n64ModalTitle: 'Nintendo 64 disponible sur l’application Android',
        n64ModalBody:
          'Les cartouches Nintendo 64 (.z64, .n64, .v64) nécessitent le moteur 3D natif OpenGL ES 3 que le navigateur ne peut pas exécuter avec fluidité. Retrouvez la N64 en 60 ips gratuits sur Google Play.',
        ps1ModalTitle: 'PlayStation 1 disponible sur l’application Android',
        ps1ModalBody:
          'Les disques PlayStation 1 (.chd, .pbp, .cue, .m3u) nécessitent le moteur natif ARM64 et la lecture directe sur votre dossier ROM Android. Retrouvez la PS1 gratuitement sur Google Play.',
        pspModalTitle: 'PSP disponible sur l’application Android',
        pspModalBody:
          'Les jeux PSP (.iso, .cso, .chd, .pbp) nécessitent le moteur natif OpenGL ES 3 et la lecture directe sur votre dossier ROM Android. Retrouvez la PSP gratuitement sur Google Play.',
        n64ModalClose: 'Continuer sur le Web',
        dsMobileTipTitle: 'Astuce Nintendo DS sur Android',
        dsMobileTipBody:
          'La DS tourne en 60 ips natifs sans limite mémoire ni ralentissement sur l’application Google Play.',
        dsMobileTipDismiss: 'Fermer l’astuce',
        cheatsGetAndroid: 'Ouvrir sur Google Play',
      },
  webDemos: __SEROM_ANDROID__
    ? ({ loadingDemo: () => '' } as unknown as AppTranslationCatalog['webDemos'])
    : {
        title: 'Pas de ROM sous la main ? Testez 2 jeux libres',
        subtitle: 'Jeux indépendants open source, lancés localement en 1 clic',
        playBtn: 'Essayer',
        loadingDemo: (title) => `Chargement de ${title}...`,
        loadError: 'Impossible de charger cette démo.',
        tobuTag: 'Plateforme arcade · Tangram Games',
        glaciaTag: 'Action-aventure · NotImplementedLife',
      },
  romFolder: {
    title: 'Dossier ROM lié (sans copie)',
    descUnlinked:
      'Lisez vos jeux directement depuis votre téléphone ou carte SD sans doubler l’espace disque. Les nouveaux fichiers importés y seront aussi rangés automatiquement.',
    androidDownloadsTip:
      'Astuce Android : choisissez ou créez un dossier dédié (ex. ROMs ou SeROM) — Android bloque la racine de Téléchargements.',
    linkBtn: 'Lier un dossier',
    changeBtn: 'Changer',
    refreshBtn: 'Actualiser',
    unlinkBtn: 'Délier',
    unlinkConfirmTitle: 'Délier ce dossier ROM ?',
    unlinkConfirmBody: (safCount) =>
      safCount > 0
        ? `Les ${safCount} ${safCount > 1 ? 'jeux lus' : 'jeu lu'} depuis ce dossier seront retirés de la bibliothèque tant que l’accès est coupé. Vos fichiers ROM, sauvegardes, favoris, noms personnalisés, jaquettes et réglages par jeu sont conservés et reviendront à l’identique si vous le reliez plus tard.`
        : 'SéROM n’accédera plus à ce dossier. Vos fichiers ROM, sauvegardes et préférences par jeu restent conservés.',
    unlinkConfirmBtn: 'Délier le dossier',
    statusAutoSort: 'Lecture sans copie · Rangement auto actif',
    statusReadOnly: 'Lecture sans copie (lecture seule)',
    scanningLabel: 'Analyse du dossier ROM...',
    refreshAria: 'Actualiser le dossier ROM lié',
    linkedToast: (folder, count) =>
      `Dossier « ${folder} » lié (${count} ${count > 1 ? 'jeux' : 'jeu'})`,
    linkedEmptyToast: (folder) =>
      `Dossier « ${folder} » lié · Prêt pour vos jeux`,
    refreshedAddedToast: (added) =>
      `${added} ${added > 1 ? 'nouveaux jeux détectés' : 'nouveau jeu détecté'}`,
    refreshedRemovedToast: (removed) =>
      `Dossier actualisé (${removed} ${removed > 1 ? 'retirés' : 'retiré'})`,
    refreshedUpToDateToast: 'Dossier ROM à jour',
    skippedArchivesToast: (count) =>
      `${count} ${count > 1 ? 'archives .zip/.7z non décompressées dans le dossier' : 'archive .zip/.7z non décompressée dans le dossier'} — utilisez « + » pour les extraire automatiquement.`,
    importProgressLabel: (name, percent, copiedMb, totalMb) =>
      percent >= 0 && totalMb > 0
        ? `Extraction ${name} · ${percent} % (${copiedMb}/${totalMb} Mo)`
        : `Extraction ${name} (${copiedMb} Mo)...`,
    unlinkedToast: 'Dossier ROM délié (sauvegardes et préférences conservées)',
    savedToFolderOne: (folder) => `Cartouche rangée dans « ${folder} »`,
    savedToFolderMany: (n, folder) => `${n} cartouches rangées dans « ${folder} »`,
    deleteLinkedNote:
      'Ce jeu est lu directement depuis votre dossier ROM lié : le fichier d’origine reste intact sur votre appareil.',
    linkError: 'Impossible d’accéder à ce dossier ROM.',
  },
  controlsAdvanced: {
    pauseMenuRowTitle: 'Manette & Remapping',
    pauseMenuRowDesc: (connectedCount) =>
      connectedCount > 0
        ? `${connectedCount} ${connectedCount > 1 ? 'manettes connectées' : 'manette connectée'} · Touches & J1/J2`
        : 'Remapper les touches, Switch/Xbox, raccourcis & J1/J2',
    playersTitle: 'Profils multi-manettes (J1 / J2)',
    playersHintMulti:
      'NES, SNES, Mega Drive, N64 et PS1 prennent en charge 2 manettes simultanées.',
    playersHintSolo:
      'Cette console portable utilise uniquement le port J1.',
    playerSlotP1: 'J1',
    playerSlotP2: 'J2',
    playerSlotIgnored: 'Off',
    presetTitle: 'Préréglage des boutons',
    presetDesc:
      'Inversez automatiquement A/B et X/Y pour les manettes Nintendo Switch / 8BitDo.',
    presetStandard: 'Xbox / PS',
    presetNintendo: 'Nintendo / Switch',
    deadzoneTitle: 'Zone morte des sticks',
    deadzoneDesc:
      'Augmentez légèrement si votre stick analogique dérive au repos (stick drift).',
    shortcutsTitle: 'Raccourcis manette (boutons bonus)',
    shortcutsHint:
      'Assignez L3, R3, L2/R2, Capture ou palettes arrière à vos actions rapides.',
    shortcutMenu: 'Menu Pause',
    shortcutFastForward: 'Avance rapide ×2',
    shortcutQuickSave: 'Sauvegarde rapide',
    shortcutComboLR: 'Combo L + R',
    shortcutHold: 'Maintien (Hold)',
    holdShortcutHelp:
      'Maintenez Hold + une touche du jeu pour la verrouiller enfoncée ; rappuyez sur la touche (ou Hold seul) pour libérer.',
    remapTitle: 'Remapping par console',
    remapHint:
      'Appuyez sur une action puis sur n’importe quel bouton ou axe de votre manette.',
    remapN64StickNote:
      'Le stick gauche pilote le stick 3D N64 ; les 4 flèches C utilisent le stick droit par défaut mais restent remappables.',
    resetConsoleBtn: 'Réinitialiser cette console',
    resetConsoleToast: (consoleName) =>
      `Touches manette ${consoleName} réinitialisées`,
    listeningTitle: (label) => `Appuyez sur une touche pour « ${label} »…`,
    listeningHint:
      'Bouton, gâchette L2/R2, L3/R3, Capture ou direction de stick acceptés.',
    listeningNoPadHint:
      'Aucune manette détectée — appuyez sur un bouton de votre manette Bluetooth/USB pour la réveiller.',
    cancelListenBtn: 'Annuler',
    clearBindingAria: (label) => `Effacer l’assignation de ${label}`,
    boundToast: (actionLabel, inputLabel) => `${actionLabel} → ${inputLabel}`,
    clearedToast: (actionLabel) => `${actionLabel} effacé`,
    holdLockedToast: (buttonLabel) => `Maintien verrouillé : ${buttonLabel}`,
    holdReleasedToast: (buttonLabel) => `Maintien relâché : ${buttonLabel}`,
    holdClearedAllToast: 'Toutes les touches maintenues ont été relâchées',
    holdActiveBadge: (labels) => `HOLD · ${labels}`,
    holdActiveBadgeAria: 'Relâcher toutes les touches maintenues',
    editorComboLRToggle: 'Afficher la pastille Combo L+R',
    editorComboLROnToast: 'Pastille tactile Combo L+R ajoutée',
    editorComboLROffToast: 'Pastille tactile Combo L+R masquée',
    editorHoldTriggerToggle: 'Mode Maintien (Hold) sur cette gâchette',
    editorHoldTriggerOnToast: (sideLabel) =>
      `${sideLabel} : mode Maintien activé (1 appui = verrouillé)`,
    editorHoldTriggerOffToast: (sideLabel) =>
      `${sideLabel} : mode appui normal rétabli`,
    comboLRAria: 'Bouton combo L et R simultanés',
    openBluetoothBtn: 'Ouvrir le Bluetooth Android',
    fallbackMenuHint:
      'Astuce en jeu : L3 + R3 (ou SELECT + START maintenus) ouvre toujours le Menu Pause à la manette.',
  },
  skins: {
    sectionTitle: 'Skin personnalisé importé',
    sectionDesc:
      'Importez un skin communautaire (.deltaskin, .manicskin, .gammaskin ou .seromskin).',
    customSwatchTitle: 'Personnalisé',
    customSwatchImportBadge: 'Importer',
    emptyTitle: 'Aucun skin importé',
    emptyDesc:
      'Choisissez un fichier .deltaskin, .manicskin, .gammaskin ou .seromskin. Les fichiers PDF sont convertis automatiquement sur l’appareil.',
    importBtn: 'Importer un skin',
    importingBtn: 'Importation…',
    replaceBtn: 'Remplacer',
    deleteBtn: 'Supprimer',
    enableLabel: 'Activer ce skin en jeu',
    enableDesc: 'S’applique automatiquement à sa console compatible',
    portraitBadge: 'Portrait',
    landscapeBadge: 'Paysage',
    storageNote:
      'Stocké dans un dossier interne dédié aux skins, séparé de vos jeux et sauvegardes.',
    importedToast: (name, consoleName) =>
      `Skin « ${name} » importé (${consoleName})`,
    deletedToast: 'Skin personnalisé supprimé',
    importErrorFallback: 'Impossible d’importer ce fichier skin.',
    inGameToggleLabel: 'Skin personnalisé',
    inGameToggleDesc: (skinName) => `Utiliser « ${skinName} » pour cette console`,
    inGameImportForConsoleBtn: (consoleName) => `Importer un skin ${consoleName}`,
    inGameOrientationNote: (onlyOrientation) =>
      `Ce skin est prévu uniquement en mode ${onlyOrientation}.`,
    landscapeOnlyHintToast: (skinName) =>
      `Skin « ${skinName} » actif en mode paysage`,
    portraitOnlyHintToast: (skinName) =>
      `Skin « ${skinName} » actif en mode portrait`,
    quickSaveLabel: 'Instantané rapide',
    quickLoadEmptyToast: 'Aucun instantané enregistré pour ce jeu',
    editUnavailableToast:
      'Non compatible avec les skins importés (réservé aux coques SéROM)',
    webStudioLinkLabel: 'Créer ou découvrir des skins sur serom.app',
    webActivatedToast: (name, consoleName) =>
      `Skin « ${name} » (${consoleName}) prêt — lancez un jeu ${consoleName} ou une démo libre pour le tester !`,
    webStorageNote:
      '1 seul skin actif à la fois (stocké localement dans votre navigateur après vérification sécurité PNG pure).',
  },
};
