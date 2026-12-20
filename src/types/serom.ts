export type ConsoleId =
  | 'gb'
  | 'gbc'
  | 'gba'
  | 'ds'
  | 'nes'
  | 'snes'
  | 'md'
  | 'gg'
  | 'n64';

export type FaceButtonsLayout =
  | 'ab-slanted'
  | 'ab-flat'
  | 'gg-12'
  | 'abxy-diamond'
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

export type ScreenFilter = 'sharp' | 'lcd' | 'soft';

export type DsScreenMode = 'both' | 'top' | 'bottom';

export type MegaDrivePadMode = '3btn' | '6btn';

export type N64RenderMode = 'auto' | 'fast' | 'compat';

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

export type ControlGroupId = 'dpad' | 'ab' | 'shoulders' | 'system';

export type BiosFileName = 'bios7.bin' | 'bios9.bin' | 'firmware.bin';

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
  /** Pourcentage de la hauteur (portrait) ou largeur (paysage) dédié à l'écran */
  screenRatio: number;
  groups: Record<ControlGroupId, ControlTransform>;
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
  /** Chemin sur le stockage fichiers privé Android (absent sur Web) */
  nativePath?: string;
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
  | 'start'
  | 'select';
