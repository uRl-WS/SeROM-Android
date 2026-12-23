export type ConsoleId =
  | 'gb'
  | 'gbc'
  | 'gba'
  | 'ds'
  | 'nes'
  | 'snes'
  | 'md'
  | 'gg'
  | 'n64'
  | 'ps1'
  | 'psp';

export type FaceButtonsLayout =
  | 'ab-slanted'
  | 'ab-flat'
  | 'gg-12'
  | 'abxy-diamond'
  | 'ps1-diamond'
  | 'md-3'
  | 'md-6'
  | 'n64';

export type SystemButtonsLayout =
  | 'slanted'
  | 'flat'
  | 'round'
  | 'start-only'
  | 'n64-start';

export type AnalogStickId = 'left' | 'right';

export type N64LeftControlMode = 'stick' | 'dpad';

export type OrientationMode = 'portrait' | 'landscape';

export type ColorSchemePreference = 'system' | 'light' | 'dark';

export type AppLanguage = 'system' | 'fr' | 'en';

export type ResolvedLanguage = 'fr' | 'en';

export type ScreenFilter = 'sharp' | 'lcd' | 'crt' | 'soft';

export type DsScreenMode = 'both' | 'top' | 'bottom';

/** Disposition DS étendue côté moteur natif (inclut le rendu 2 écrans OpenGL indépendants pour skins DS) */
export type NativeDsLayoutMode =
  | DsScreenMode
  | 'custom-split'
  | 'hybrid-top-2'
  | 'hybrid-top-3';

export interface InstalledCommunitySkin {
  id: string;
  name: string;
  identifier: string;
  consoleId: ConsoleId;
  sourceFileName: string;
  importedAt: number;
  hasPortrait: boolean;
  hasLandscape: boolean;
  sizeBytes: number;
  /** Map nom de fichier tel que référencé dans info.json -> chemin absolu sur disque Android */
  assetFiles: Record<string, string>;
  /** Contenu JSON brut de info.json */
  infoJson: string;
}

export type MegaDrivePadMode = '3btn' | '6btn';

export type N64RenderMode = 'auto' | 'fast' | 'compat';

export type Ps1PadMode = 'standard' | 'analog';

export type ShellThemeId =
  | 'labo-89'
  | 'serum-lime'
  | 'atomic-fume'
  | 'indigo-pop'
  | 'obsidienne'
  | 'corail-pop'
  | 'minimal';

export type CheatFormat =
  | 'gameshark'
  | 'action-replay'
  | 'game-genie'
  | 'cht'
  | 'raw';

export interface CheatEntry {
  id: string;
  romId: string;
  title: string;
  code: string;
  format: CheatFormat;
  enabled: boolean;
  createdAt: number;
}

export type ControlGroupId =
  | 'dpad'
  | 'ab'
  | 'shoulderLeft'
  | 'shoulderRight'
  | 'stickLeft'
  | 'stickRight'
  | 'comboLR'
  | 'system';

export type BiosFileName =
  | 'bios7.bin'
  | 'bios9.bin'
  | 'firmware.bin'
  | 'scph5502.bin'
  | 'scph5501.bin'
  | 'scph5500.bin'
  | 'scph1001.bin';

export type BiosStatus = Record<BiosFileName, boolean>;

export interface ControlTransform {
  /** Position horizontale en pourcentage (0 à 100) dans la zone de contrôles */
  x: number;
  /** Position verticale en pourcentage (0 à 100) dans la zone de contrôles */
  y: number;
  /** Facteur d'échelle (0.72 à 1.4) */
  scale: number;
}

export interface ConsoleControlLayout {
  /** Version du schéma de disposition (v2 = stick analogique et gâchettes L/R indépendants) */
  schemaVersion?: number;
  /** Pourcentage de la hauteur (portrait) ou largeur (paysage) dédié à l'écran */
  screenRatio: number;
  groups: Record<ControlGroupId, ControlTransform>;
  /** Affiche une pastille tactile dédiée Combo L+R en jeu (optionnelle) */
  showComboLR?: boolean;
  /** Gâchettes tactiles configurées en mode Maintien (bascule 1 appui = verrouillé) */
  holdTriggers?: {
    left?: boolean;
    right?: boolean;
  };
}

export interface RomCompanionFile {
  virtualPath: string;
  uri: string;
}

export interface RomMetadata {
  id: string;
  title: string;
  fileName: string;
  consoleId: ConsoleId;
  sizeBytes: number;
  addedAt: number;
  lastPlayedAt: number | null;
  playTimeSeconds: number;
  coverDataUrl: string | null;
  accentHue: number;
  hasSram: boolean;
  sramUpdatedAt: number | null;
  isFavorite?: boolean;
  preferredShell?: ShellThemeId;
  /** Mode de manette Mega Drive mémorisé par jeu (3 ou 6 boutons) */
  megaDrivePadMode?: MegaDrivePadMode;
  /** Mode de rendu N64 mémorisé par jeu (auto, rapide HLE ou compatibilité LLE) */
  n64RenderMode?: N64RenderMode;
  /** Mode de manette PS1 mémorisé par jeu (standard croix ou analogique) */
  ps1PadMode?: Ps1PadMode;
  /** Chemin sur disque privé Android ou URI `content://` d'un dossier SAF lié (absent sur Web) */
  nativePath?: string;
  /** Ancien chemin interne privé conservé si un jeu déjà importé a été relié à un dossier SAF */
  internalNativePath?: string;
  /** Origine du fichier sur Android : copie interne privée ou lecture directe SAF sans copie */
  storageSource?: 'internal' | 'saf';
  /** Fichiers associés (.bin d'un .cue, disques d'un .m3u) ouverts via SAF VirtualFile */
  companionFiles?: RomCompanionFile[];
}

export interface RomRecord extends RomMetadata {
  /** Présent dans IndexedDB sur Web ; stocké sur le système de fichiers natif sur Android */
  romData?: ArrayBuffer;
}

export interface SaveStateEntry {
  id: string;
  romId: string;
  slot: number;
  label: string;
  createdAt: number;
  /** Emplacement unique rotatif géré automatiquement à la sortie / mise en veille */
  isAuto?: boolean;
  /** Présent sur Web ; sur Android le binaire vit sur disque natif via nativePath */
  stateBlob?: Blob;
  nativePath?: string;
  thumbnailDataUrl: string | null;
}

export interface AppSettings {
  language: AppLanguage;
  colorScheme: ColorSchemePreference;
  defaultShell: ShellThemeId;
  screenFilter: ScreenFilter;
  autoSaveEnabled: boolean;
  hapticsEnabled: boolean;
  soundEffectsEnabled: boolean;
  volume: number;
  fastForwardSpeed: 2 | 4;
  showKeyboardHints: boolean;
  autoFetchCovers: boolean;
  /** Opacité des contrôles tactiles en mode coque Minimale (0.20 à 0.95) */
  minimalOpacity: number;
  /** Masque automatiquement la coque tactile lorsqu'une manette Bluetooth/USB est active */
  hideTouchOnGamepad: boolean;
  /** Aimantation sur grille lors du déplacement des touches en mode édition */
  snapLayoutToGrid: boolean;
  /** Affiche les zones de contact tactiles (hitboxes) lors de l'édition */
  showTouchHitboxes: boolean;
  /** Utilise automatiquement le skin communautaire importé lorsqu'il correspond à la console jouée */
  useImportedSkin: boolean;
}

export type RetroButton =
  | 'up'
  | 'down'
  | 'left'
  | 'right'
  | 'a'
  | 'b'
  | 'x'
  | 'y'
  | 'l'
  | 'r'
  | 'l2'
  | 'r2'
  | 'l3'
  | 'r3'
  | 'start'
  | 'select';

export type GamepadPresetId = 'standard' | 'nintendo';

export type GamepadInputBinding =
  | { kind: 'button'; index: number }
  | { kind: 'axis'; index: number; direction: -1 | 1 };

export type GamepadConsoleAction =
  | RetroButton
  | 'cUp'
  | 'cDown'
  | 'cLeft'
  | 'cRight';

export type GamepadShortcutAction =
  | 'menu'
  | 'fastForward'
  | 'quickSave'
  | 'comboLR'
  | 'hold';

export type GamepadPlayerSlot = 0 | 1 | 'ignored';

export interface GamepadConfig {
  /** Préréglage de base (Xbox/PlayStation ou Nintendo/Switch) */
  preset: GamepadPresetId;
  /** Zone morte des sticks analogiques (0.05 à 0.35, défaut 0.12) */
  deadzone: number;
  /** Surcharges par console : action -> entrée physique (null = effacée volontairement) */
  consoleMappings: Partial<
    Record<
      ConsoleId,
      Partial<Record<GamepadConsoleAction, GamepadInputBinding | null>>
    >
  >;
  /** Raccourcis mappables sur les boutons bonus de la manette */
  shortcuts: Record<GamepadShortcutAction, GamepadInputBinding | null>;
  /** Attribution mémorisée par identifiant matériel de manette (pad.id) */
  playerAssignments: Record<string, GamepadPlayerSlot>;
}
