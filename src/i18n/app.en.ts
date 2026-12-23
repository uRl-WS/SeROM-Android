/**
 * @author Thomas Perrot <thomas.perrot35@gmail.com>
 * @copyright Copyright (c) 2026 Thomas Perrot.
 * @license GPL-3.0-or-later
 */

import type { AppTranslationCatalog } from './types';

export const APP_EN: AppTranslationCatalog = {
  common: {
    closeWindow: 'Close window',
    cancel: 'Cancel',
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
      '100% local in your browser · No commercial games or BIOS included · Compatible with .sav / .srm / .dsv saves',
    collectionTitle: 'Collection',
    cartridgeCount: (n) => `${n} ${n > 1 ? 'games' : 'game'}`,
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
    screenFilterTitle: 'Video filter',
    screenFilterDesc: 'Console pixel rendering style',
    filterSharp: 'Sharp',
    filterLcd: 'LCD',
    filterCrt: 'CRT',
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
    supportedConsolesDescAfter: ' archive (no BIOS needed; optional DS & PS1 BIOS).',
    dsSystemFilesTitle: 'DS system files (optional)',
    biosArm7: 'ARM7 BIOS',
    biosArm9: 'ARM9 BIOS',
    dsFirmware: 'DS Firmware',
    ps1SystemFilesTitle: 'PS1 system files (optional)',
    ps1SystemFilesNote:
      'SéROM includes a built-in HLE BIOS so most PS1 games boot right away with no extra files. Importing your own BIOS improves compatibility on select titles.',
    biosPs1Eu: 'PS1 Europe BIOS (PAL)',
    biosPs1Us: 'PS1 Americas BIOS (NTSC-U)',
    biosPs1Jp: 'PS1 Japan BIOS (NTSC-J)',
    biosPs1Classic: 'PS1 Classic BIOS',
    installed: 'Installed',
    importBtn: 'Import',
    removeBiosAria: (fileName) => `Remove ${fileName}`,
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
    exportBtn: 'Export',
    importBtn: 'Import',
    exportZipTitle: 'Full backup (.zip)',
    exportZipDesc: 'In-game save + save states',
    exportSramTitle: 'In-game save (.sav)',
    exportSramDesc: 'Other emulators (no save states)',
    exportSram: 'Export .sav',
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
    landscape: 'Landscape',
    portrait: 'Portrait',
    capturingShort: 'Capturing...',
    captureTile: 'Screenshot',
    exitFullscreen: 'Exit fullscreen',
    fullscreen: 'Fullscreen',
    controlsAndScreen: 'Controls & Screen',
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
    ps1PadLabel: 'PS1 controller (per game)',
    ps1PadStandard: 'Standard',
    ps1PadAnalog: 'Analog',
    ps1PadTileStandard: 'PS1 D-Pad',
    ps1PadTileAnalog: 'Analog',
    discLabel: 'Disc switcher',
    discCurrent: (current, total) => `Disc ${current} / ${total}`,
    discOption: (n) => `Disc ${n}`,
    discSwitching: 'Switching...',
    screenFilterLabel: 'Video filter',
    hapticsLabel: 'Haptic feedback',
    uiSoundsLabel: 'Interface sounds',
    autoSaveLabel: 'Auto-resume',
    landscapeShell: 'Landscape skin',
    portraitShell: 'Portrait skin',
    cartridgeSaveTitle: 'Cartridge save (.sav / .srm / .dsv)',
    exportSram: 'Export .sav',
    importSram: 'Import .sav / .dsv',
    restartConsole: 'Restart console',
    unmute: 'Unmute audio',
    mute: 'Mute audio',
    resumeGame: 'Resume game',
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
    groupPs1: '△ / ○ / × / □ Buttons',
    groupAb: 'A / B Buttons',
    groupShoulders: 'L / R Triggers',
    groupShouldersPs1: 'L1 / L2 / R1 / R2 Triggers',
    groupShoulderLeft: 'L Trigger',
    groupShoulderRight: 'R Trigger',
    groupShoulderLeftPs1: 'L1 / L2 Triggers',
    groupShoulderRightPs1: 'R1 / R2 Triggers',
    groupStickLeft: 'Analog Stick',
    groupStickRight: 'Right Stick',
    groupComboLR: 'L + R Combo',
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
    ps1StickAria: 'PS1 left analog stick',
    ps1RightStickAria: 'PS1 right analog stick',
    ps1AnalogToggleAria: 'Toggle PS1 Standard and Analog mode',
    pspStickAria: 'PSP analog stick',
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
    gameSavesDeleted: 'All saves for this game have been deleted',
    sramNoneToExport: 'No save data to export for this game',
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
    ps1PadStandardEnabled: 'PS1 Standard (D-Pad) mode enabled',
    ps1PadAnalogEnabled: 'PS1 Analog (stick) mode enabled',
    discChanged: (n) => `Switched to Disc ${n}`,
    discChangeError: 'Could not switch disc right now',
    ps1LibCryptMissingSbi:
      'LibCrypt-protected PAL game: place the matching .sbi file in the game folder (and ideally a PAL PS1 BIOS) if you get a black screen.',
    editorSnapOnToast: 'Magnetic snap & alignment guides enabled',
    editorSnapOffToast: 'Magnetic snap disabled (free placement)',
    editorHitboxesOnToast: 'Touch hitboxes shown',
    editorHitboxesOffToast: 'Touch hitboxes hidden',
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
    ps1: { label: '32-bit 3D Console', bezelCaption: 'SÉROM · 32-BIT CD' },
    psp: { label: '16:9 3D Handheld', bezelCaption: 'SÉROM · WIDE 16:9' },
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
    addToFavorites: 'Add to favorites',
    removeFromFavorites: 'Remove from favorites',
    searchToggleAria: 'Search games',
    allConsolesSelect: (n) => `Consoles (${n})`,
    gamepadConnectedBadge: 'Gamepad',
    emptyStepsTitle: 'Ready to play in 30 seconds',
    emptyStep1Title: 'Prepare your files',
    emptyStep1Desc: '.chd, .pbp, .z64, .nds, .gba, .sfc, .md, .zip or .7z',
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
        'Check out SéROM, an ad-free 100% offline retro emulator for Android running 11 consoles (including PS1, PSP & N64) at 60 fps: https://serom.app/en',
    },
    faq: {
      title: 'Frequently asked questions',
      items: [
        {
          q: 'Why are no games included in SéROM?',
          a: 'SéROM is a 100% legal BYOR player. Just like a music player ships without songs, you use your own legal cartridge/disc backups or free indie homebrews.',
        },
        {
          q: 'Which file formats are supported (11 consoles)?',
          a: 'PSP (.iso, .cso, .chd, .pbp), PS1 (.chd, .pbp, .cue/.bin, .m3u + .sbi), N64 (.z64, .n64, .v64), DS (.nds) and 8/16/32-bit cartridges (.gba, .gbc, .gb, .sfc, .smc, .nes, .md, .gen, .smd, .gg), plus .zip and .7z archives.',
        },
        {
          q: 'How do I link a ROM folder without duplicating files (Android)?',
          a: 'In Settings → Saves & Covers, link a dedicated subfolder (e.g. Documents/ROMs): SéROM streams large PS1/PSP files straight in place without doubling storage. On Android 11+, create a subfolder instead of picking the root Downloads folder.',
        },
        {
          q: 'PS1: why does a European (PAL) game stay on a black screen (.sbi)?',
          a: 'Some European PS1 games use LibCrypt protection. Place the matching .sbi file in the same folder (matching the disc name or serial number, e.g. SLES_020.82.sbi): SéROM pairs it automatically. For multi-disc titles, list each disc inside a .m3u playlist to swap discs from the Pause Menu.',
        },
        {
          q: 'Which disc format should I use for PS1 and PSP?',
          a: 'Prefer .chd (PS1 & PSP) or .cso (PSP): a single file 30–50% smaller than .cue/.bin or .iso, launching instantly with no extraction delay.',
        },
        {
          q: 'How do I import a custom skin (.deltaskin / .seromskin)?',
          a: 'In Settings → Shells & Touch or the In-Game Pause Menu, tap the Custom slot to import any .seromskin, .deltaskin, .manicskin or .gammaskin file (including dual-screen DS skins). Browse or build free skins at serom.app/en/skins.',
        },
        {
          q: 'Will I keep my saves if I remove a game or reinstall?',
          a: 'Yes: your .sav, .dsv, PSP Memory Stick saves and save states are matched by game fingerprint. Keep the option checked when removing a game and everything restores on re-import, or export a complete .zip backup anytime.',
        },
        {
          q: 'How do cheat codes and .cht files work?',
          a: 'Open any game’s menu (•••) under the Cheats tab, or tap Cheats in the In-Game Pause Menu. You can enter codes manually (GameShark, Action Replay, Game Genie) or import RetroArch .cht files.',
        },
        {
          q: 'How do I connect and remap a Bluetooth or USB controller?',
          a: 'Pair your gamepad in Android Bluetooth settings (or plug in via USB-C): SéROM detects it automatically and hides touch controls. In Settings → Controller, remap every console, tune deadzone, bind 5 bonus shortcuts (Menu, 2x, Quick Save, L+R Combo, Hold) and configure P1/P2. L3+R3 or SELECT+START always open the menu.',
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
        name: 'PCSX ReARMed',
        license: 'GPLv2+',
        role: 'ARM64 PlayStation 1 (PS1) emulation with built-in HLE BIOS',
      },
      {
        name: 'PPSSPP (v2.0.1)',
        license: 'GPLv2+',
        role: 'OpenGL ES 3 PlayStation Portable (PSP) emulation with bundled open-source assets',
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
    web: __SEROM_ANDROID__
      ? []
      : [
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
      {
        name: 'Tobu Tobu Girl Deluxe (Tangram Games)',
        license: 'MIT / CC BY 4.0',
        role: 'Free open-source Game Boy Color homebrew demo (Web edition only)',
      },
      {
        name: 'Glacia Dungeon (NotImplementedLife)',
        license: 'GPLv3',
        role: 'Free open-source Game Boy Advance homebrew demo (Web edition only)',
      },
    ],
  },
  privacyPolicyLabel: 'WebSPELL Privacy Policy',
  androidSourceCodeLabel: 'Android source code (GPLv3)',
  webCompanion: __SEROM_ANDROID__
    ? ({} as AppTranslationCatalog['webCompanion'])
    : {
        backToOverview: 'Android overview',
        noticeTitle: 'Lightweight browser mode',
        noticeBody:
          'Handy on desktop for quick 8-bit/16-bit play or testing skins. On phones, the Android app unlocks all 11 consoles (PSP, PS1 & N64), native 60fps and free cheat codes.',
        androidNoticeTitle: 'You’re on Android',
        androidNoticeBody:
          'Switch to the Google Play app for all 11 consoles (PSP, PS1, N64), zero-copy ROM folder, native 60fps and free cheat codes.',
        getOnPlayStore: 'Google Play',
        getAndroidApp: 'Get it on Google Play',
        n64ModalTitle: 'Nintendo 64 requires the Android app',
        n64ModalBody:
          'Nintendo 64 cartridges (.z64, .n64, .v64) need a native OpenGL ES 3 engine that web browsers cannot run smoothly. Play N64 at native 60fps for free on Google Play.',
        ps1ModalTitle: 'PlayStation 1 requires the Android app',
        ps1ModalBody:
          'PlayStation 1 discs (.chd, .pbp, .cue, .m3u) require the native ARM64 engine and zero-copy folder reading on Android. Play PS1 for free on Google Play.',
        pspModalTitle: 'PSP requires the Android app',
        pspModalBody:
          'PSP games (.iso, .cso, .chd, .pbp) require the native OpenGL ES 3 engine and zero-copy folder reading on Android. Play PSP for free on Google Play.',
        n64ModalClose: 'Stay on Web',
        dsMobileTipTitle: 'Nintendo DS tip for Android',
        dsMobileTipBody:
          'DS runs at native 60fps with no browser memory limits or stutters on the Google Play app.',
        dsMobileTipDismiss: 'Dismiss tip',
        cheatsGetAndroid: 'Get on Google Play',
      },
  webDemos: __SEROM_ANDROID__
    ? ({ loadingDemo: () => '' } as unknown as AppTranslationCatalog['webDemos'])
    : {
        title: 'No ROM handy? Try 2 free homebrews',
        subtitle: 'Original open-source indie games, playable locally in one click',
        playBtn: 'Try',
        loadingDemo: (title) => `Loading ${title}...`,
        loadError: 'Could not load this demo.',
        tobuTag: 'Arcade platformer · Tangram Games',
        glaciaTag: 'Action-adventure · NotImplementedLife',
      },
  romFolder: {
    title: 'Linked ROM folder (zero copy)',
    descUnlinked:
      'Play games directly from your phone or SD card with zero disk duplication. Newly imported files will also be organized there automatically.',
    androidDownloadsTip:
      'Android tip: pick or create a dedicated folder (e.g. ROMs or SeROM) — Android blocks the root Downloads folder.',
    linkBtn: 'Link folder',
    changeBtn: 'Change',
    refreshBtn: 'Refresh',
    unlinkBtn: 'Unlink',
    unlinkConfirmTitle: 'Unlink this ROM folder?',
    unlinkConfirmBody: (safCount) =>
      safCount > 0
        ? `The ${safCount} ${safCount === 1 ? 'game' : 'games'} read from this folder will be removed from the library while access is disconnected. Your ROM files, saves, favorites, custom titles, covers, and per-game settings are preserved and will return identically if you link it again.`
        : 'SéROM will no longer access this folder. Your ROM files, saves, and per-game preferences stay preserved.',
    unlinkConfirmBtn: 'Unlink folder',
    statusAutoSort: 'Zero-copy read · Auto-organize active',
    statusReadOnly: 'Zero-copy read (read-only)',
    scanningLabel: 'Scanning ROM folder...',
    refreshAria: 'Refresh linked ROM folder',
    linkedToast: (folder, count) =>
      `Linked "${folder}" (${count} ${count === 1 ? 'game' : 'games'})`,
    linkedEmptyToast: (folder) => `Linked "${folder}" · Ready for your games`,
    refreshedAddedToast: (added) =>
      `${added} new ${added === 1 ? 'game' : 'games'} detected`,
    refreshedRemovedToast: (removed) =>
      `Folder refreshed (${removed} removed)`,
    refreshedUpToDateToast: 'ROM folder is up to date',
    skippedArchivesToast: (count) =>
      `${count} ${count === 1 ? '.zip/.7z archive' : '.zip/.7z archives'} in folder skipped — use "+" to extract automatically, or unzip in the folder.`,
    importProgressLabel: (name, percent, copiedMb, totalMb) =>
      percent >= 0 && totalMb > 0
        ? `Extracting ${name} · ${percent}% (${copiedMb}/${totalMb} MB)`
        : `Extracting ${name} (${copiedMb} MB)...`,
    unlinkedToast: 'ROM folder unlinked (saves and preferences kept)',
    savedToFolderOne: (folder) => `Cartridge saved to "${folder}"`,
    savedToFolderMany: (n, folder) => `${n} cartridges saved to "${folder}"`,
    deleteLinkedNote:
      'This game is read directly from your linked ROM folder: the original file stays untouched on your device.',
    linkError: 'Could not access this ROM folder.',
  },
  controlsAdvanced: {
    pauseMenuRowTitle: 'Gamepad & Remapping',
    pauseMenuRowDesc: (connectedCount) =>
      connectedCount > 0
        ? `${connectedCount} ${connectedCount === 1 ? 'controller connected' : 'controllers connected'} · Buttons & P1/P2`
        : 'Remap buttons, Switch/Xbox preset, shortcuts & P1/P2',
    playersTitle: 'Multi-controller slots (P1 / P2)',
    playersHintMulti:
      'NES, SNES, Genesis, N64, and PS1 support 2 simultaneous controllers.',
    playersHintSolo: 'This handheld console uses Player 1 only.',
    playerSlotP1: 'P1',
    playerSlotP2: 'P2',
    playerSlotIgnored: 'Off',
    presetTitle: 'Button layout preset',
    presetDesc:
      'Automatically swap A/B and X/Y for Nintendo Switch / 8BitDo controllers.',
    presetStandard: 'Xbox / PS',
    presetNintendo: 'Nintendo / Switch',
    deadzoneTitle: 'Analog stick deadzone',
    deadzoneDesc:
      'Increase slightly if your analog stick drifts when centered.',
    shortcutsTitle: 'Controller shortcuts (bonus buttons)',
    shortcutsHint:
      'Bind L3, R3, L2/R2, Capture, or back paddles to quick actions.',
    shortcutMenu: 'Pause Menu',
    shortcutFastForward: 'Fast-Forward ×2',
    shortcutQuickSave: 'Quick Save',
    shortcutComboLR: 'L + R Combo',
    shortcutHold: 'Hold / Lock',
    holdShortcutHelp:
      'Hold this button + any game button to lock it pressed; press that button again (or tap Hold alone) to release.',
    remapTitle: 'Per-console button remapping',
    remapHint:
      'Tap any action, then press any button or stick direction on your controller.',
    remapN64StickNote:
      'Left stick controls the N64 3D stick; C-buttons default to right stick axes and can be remapped to buttons.',
    resetConsoleBtn: 'Reset this console',
    resetConsoleToast: (consoleName) =>
      `${consoleName} controller mapping reset`,
    listeningTitle: (label) => `Press a controller input for "${label}"…`,
    listeningHint:
      'Buttons, analog triggers, L3/R3, Capture, and stick directions are supported.',
    listeningNoPadHint:
      'No controller detected — press any button on your Bluetooth/USB controller to wake it.',
    cancelListenBtn: 'Cancel',
    clearBindingAria: (label) => `Clear binding for ${label}`,
    boundToast: (actionLabel, inputLabel) => `${actionLabel} → ${inputLabel}`,
    clearedToast: (actionLabel) => `${actionLabel} cleared`,
    holdLockedToast: (buttonLabel) => `Hold locked: ${buttonLabel}`,
    holdReleasedToast: (buttonLabel) => `Hold released: ${buttonLabel}`,
    holdClearedAllToast: 'Released all held buttons',
    holdActiveBadge: (labels) => `HOLD · ${labels}`,
    holdActiveBadgeAria: 'Release all held buttons',
    editorComboLRToggle: 'Show L+R Combo touch button',
    editorComboLROnToast: 'L+R Combo touch button added',
    editorComboLROffToast: 'L+R Combo touch button hidden',
    editorHoldTriggerToggle: 'Hold toggle mode on this trigger',
    editorHoldTriggerOnToast: (sideLabel) =>
      `${sideLabel}: Hold mode enabled (1 tap = locked)`,
    editorHoldTriggerOffToast: (sideLabel) =>
      `${sideLabel}: normal press mode restored`,
    comboLRAria: 'Simultaneous L and R combo button',
    openBluetoothBtn: 'Open Android Bluetooth',
    fallbackMenuHint:
      'In-game tip: L3 + R3 (or holding SELECT + START) always opens the Pause Menu from your controller.',
  },
  skins: {
    sectionTitle: 'Imported custom skin',
    sectionDesc:
      'Import a community skin (.deltaskin, .manicskin, .gammaskin, or .seromskin).',
    customSwatchTitle: 'Custom',
    customSwatchImportBadge: 'Import',
    emptyTitle: 'No skin imported',
    emptyDesc:
      'Pick a .deltaskin, .manicskin, .gammaskin, or .seromskin file. Vector PDF assets are automatically rendered on-device.',
    importBtn: 'Import a skin',
    importingBtn: 'Importing…',
    replaceBtn: 'Replace',
    deleteBtn: 'Delete',
    enableLabel: 'Use this skin in game',
    enableDesc: 'Applies automatically to its matching console',
    portraitBadge: 'Portrait',
    landscapeBadge: 'Landscape',
    storageNote:
      'Stored in a dedicated internal skins folder, separate from your games and saves.',
    importedToast: (name, consoleName) =>
      `Skin "${name}" imported (${consoleName})`,
    deletedToast: 'Custom skin deleted',
    importErrorFallback: 'Could not import this skin file.',
    inGameToggleLabel: 'Custom skin',
    inGameToggleDesc: (skinName) => `Use "${skinName}" for this console`,
    inGameImportForConsoleBtn: (consoleName) => `Import a ${consoleName} skin`,
    inGameOrientationNote: (onlyOrientation) =>
      `This skin is designed for ${onlyOrientation} mode only.`,
    landscapeOnlyHintToast: (skinName) =>
      `Skin "${skinName}" active in landscape mode`,
    portraitOnlyHintToast: (skinName) =>
      `Skin "${skinName}" active in portrait mode`,
    quickSaveLabel: 'Quick Save',
    quickLoadEmptyToast: 'No save state available for this game yet',
    editUnavailableToast:
      'Not compatible with imported skins (SéROM shells only)',
    webStudioLinkLabel: 'Create or browse skins on serom.app',
    webActivatedToast: (name, consoleName) =>
      `Skin "${name}" (${consoleName}) active — launch a ${consoleName} game or free demo to try it live!`,
    webStorageNote:
      '1 active skin at a time (stored locally in your browser after pure-PNG security sanitization).',
  },
};
