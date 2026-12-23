import type {
  ConsoleControlLayout,
  ConsoleId,
  ControlGroupId,
  ControlTransform,
  FaceButtonsLayout,
  OrientationMode,
  ShellThemeId,
  SystemButtonsLayout,
} from '../types/serom';

export interface ConsoleSpec {
  id: ConsoleId;
  shortName: string;
  label: string;
  bezelCaption: string;
  extensions: string[];
  /** Ratio natif largeur / hauteur en portrait */
  aspectRatio: number;
  /** Ratio natif largeur / hauteur en paysage */
  landscapeAspectRatio: number;
  nativeWidth: number;
  nativeHeight: number;
  hasShoulders: boolean;
  faceLayout: FaceButtonsLayout;
  systemLayout: SystemButtonsLayout;
  hasTouchScreen: boolean;
  /** Console réservée au moteur natif ARM64 de l'application Android */
  androidOnly?: boolean;
  core:
    | 'mgba'
    | 'melonds'
    | 'fceumm'
    | 'snes9x'
    | 'genesis_plus_gx'
    | 'mupen64plus_next'
    | 'pcsx_rearmed'
    | 'ppsspp';
  accentColor: string;
  cartridgeTone: string;
}

export const CONSOLES: Record<ConsoleId, ConsoleSpec> = {
  gb: {
    id: 'gb',
    shortName: 'GB',
    label: 'Portable 8 bits',
    bezelCaption: 'MATRICE 8-BIT · SÉROM',
    extensions: ['.gb'],
    aspectRatio: 160 / 144,
    landscapeAspectRatio: 160 / 144,
    nativeWidth: 160,
    nativeHeight: 144,
    hasShoulders: false,
    faceLayout: 'ab-slanted',
    systemLayout: 'slanted',
    hasTouchScreen: false,
    core: 'mgba',
    accentColor: '#7c9a3d',
    cartridgeTone: '#9fa7ad',
  },
  gbc: {
    id: 'gbc',
    shortName: 'GBC',
    label: 'Portable Couleur',
    bezelCaption: 'COULEUR · SÉROM',
    extensions: ['.gbc'],
    aspectRatio: 160 / 144,
    landscapeAspectRatio: 160 / 144,
    nativeWidth: 160,
    nativeHeight: 144,
    hasShoulders: false,
    faceLayout: 'ab-slanted',
    systemLayout: 'flat',
    hasTouchScreen: false,
    core: 'mgba',
    accentColor: '#00b894',
    cartridgeTone: '#2f3d56',
  },
  gba: {
    id: 'gba',
    shortName: 'GBA',
    label: 'Portable 32 bits',
    bezelCaption: 'SÉROM · 32-BIT',
    extensions: ['.gba'],
    aspectRatio: 240 / 160,
    landscapeAspectRatio: 240 / 160,
    nativeWidth: 240,
    nativeHeight: 160,
    hasShoulders: true,
    faceLayout: 'ab-slanted',
    systemLayout: 'round',
    hasTouchScreen: false,
    core: 'mgba',
    accentColor: '#ff5c39',
    cartridgeTone: '#3c4352',
  },
  ds: {
    id: 'ds',
    shortName: 'DS',
    label: 'Double Écran',
    bezelCaption: 'SÉROM · DOUBLE ÉCRAN',
    extensions: ['.nds'],
    aspectRatio: 256 / 384,
    landscapeAspectRatio: (256 * 2) / 192,
    nativeWidth: 256,
    nativeHeight: 384,
    hasShoulders: true,
    faceLayout: 'abxy-diamond',
    systemLayout: 'round',
    hasTouchScreen: true,
    core: 'melonds',
    accentColor: '#3b82f6',
    cartridgeTone: '#242b38',
  },
  nes: {
    id: 'nes',
    shortName: 'NES',
    label: 'Salon 8 bits',
    bezelCaption: 'SÉROM · SALON 8-BIT',
    extensions: ['.nes'],
    aspectRatio: 4 / 3,
    landscapeAspectRatio: 4 / 3,
    nativeWidth: 256,
    nativeHeight: 240,
    hasShoulders: false,
    faceLayout: 'ab-flat',
    systemLayout: 'flat',
    hasTouchScreen: false,
    core: 'fceumm',
    accentColor: '#e53935',
    cartridgeTone: '#7d838c',
  },
  snes: {
    id: 'snes',
    shortName: 'SNES',
    label: 'Super 16 bits',
    bezelCaption: 'SÉROM · SUPER 16-BIT',
    extensions: ['.sfc', '.smc'],
    aspectRatio: 4 / 3,
    landscapeAspectRatio: 4 / 3,
    nativeWidth: 256,
    nativeHeight: 224,
    hasShoulders: true,
    faceLayout: 'abxy-diamond',
    systemLayout: 'slanted',
    hasTouchScreen: false,
    core: 'snes9x',
    accentColor: '#8b5cf6',
    cartridgeTone: '#8f94a0',
  },
  md: {
    id: 'md',
    shortName: 'MD',
    label: 'Mega 16 bits',
    bezelCaption: 'SÉROM · MEGA 16-BIT',
    extensions: ['.md', '.gen', '.smd'],
    aspectRatio: 4 / 3,
    landscapeAspectRatio: 4 / 3,
    nativeWidth: 320,
    nativeHeight: 224,
    hasShoulders: false,
    faceLayout: 'md-3',
    systemLayout: 'start-only',
    hasTouchScreen: false,
    core: 'genesis_plus_gx',
    accentColor: '#f59e0b',
    cartridgeTone: '#1f232c',
  },
  gg: {
    id: 'gg',
    shortName: 'GG',
    label: 'Portable Couleur 8 bits',
    bezelCaption: 'SÉROM · PORTABLE GG',
    extensions: ['.gg'],
    aspectRatio: 4 / 3,
    landscapeAspectRatio: 4 / 3,
    nativeWidth: 160,
    nativeHeight: 144,
    hasShoulders: false,
    faceLayout: 'gg-12',
    systemLayout: 'start-only',
    hasTouchScreen: false,
    core: 'genesis_plus_gx',
    accentColor: '#06b6d4',
    cartridgeTone: '#2c323d',
  },
  n64: {
    id: 'n64',
    shortName: 'N64',
    label: 'Salon 64 bits 3D',
    bezelCaption: 'SÉROM · 64-BIT 3D',
    extensions: ['.z64', '.n64', '.v64'],
    aspectRatio: 4 / 3,
    landscapeAspectRatio: 4 / 3,
    nativeWidth: 320,
    nativeHeight: 240,
    hasShoulders: true,
    faceLayout: 'n64',
    systemLayout: 'n64-start',
    hasTouchScreen: false,
    androidOnly: true,
    core: 'mupen64plus_next',
    accentColor: '#10b981',
    cartridgeTone: '#4b5563',
  },
  ps1: {
    id: 'ps1',
    shortName: 'PS1',
    label: 'Console 32 bits 3D',
    bezelCaption: 'SÉROM · 32-BIT CD',
    extensions: ['.chd', '.pbp', '.cue', '.m3u'],
    aspectRatio: 4 / 3,
    landscapeAspectRatio: 4 / 3,
    nativeWidth: 320,
    nativeHeight: 240,
    hasShoulders: true,
    faceLayout: 'ps1-diamond',
    systemLayout: 'flat',
    hasTouchScreen: false,
    androidOnly: true,
    core: 'pcsx_rearmed',
    accentColor: '#6366f1',
    cartridgeTone: '#3f4552',
  },
  psp: {
    id: 'psp',
    shortName: 'PSP',
    label: 'Portable 16:9 3D',
    bezelCaption: 'SÉROM · WIDE 16:9',
    extensions: ['.iso', '.cso', '.chd', '.pbp'],
    aspectRatio: 480 / 272,
    landscapeAspectRatio: 480 / 272,
    nativeWidth: 480,
    nativeHeight: 272,
    hasShoulders: true,
    faceLayout: 'ps1-diamond',
    systemLayout: 'flat',
    hasTouchScreen: false,
    androidOnly: true,
    core: 'ppsspp',
    accentColor: '#0ea5e9',
    cartridgeTone: '#1f2937',
  },
};

export const CONSOLE_LIST: ConsoleSpec[] = [
  CONSOLES.psp,
  CONSOLES.ps1,
  CONSOLES.n64,
  CONSOLES.ds,
  CONSOLES.gba,
  CONSOLES.gbc,
  CONSOLES.gb,
  CONSOLES.snes,
  CONSOLES.nes,
  CONSOLES.md,
  CONSOLES.gg,
];

export interface ShellTheme {
  id: ShellThemeId;
  name: string;
  subtitle: string;
  swatchPrimary: string;
  swatchAccent: string;
  cssClass: string;
}

export const SHELL_THEMES: ShellTheme[] = [
  {
    id: 'serum-lime',
    name: 'Sérum Lime',
    subtitle: 'Édition Labo pétillante',
    swatchPrimary: '#c6f528',
    swatchAccent: '#182028',
    cssClass: 'shell-theme-serum-lime',
  },
  {
    id: 'labo-89',
    name: 'Labo 89',
    subtitle: 'Plastique mat rétro & bordeaux',
    swatchPrimary: '#d7d5cc',
    swatchAccent: '#9b234e',
    cssClass: 'shell-theme-labo-89',
  },
  {
    id: 'corail-pop',
    name: 'Corail Pop',
    subtitle: 'Corail mat & touches crème',
    swatchPrimary: '#f25749',
    swatchAccent: '#f8f4e8',
    cssClass: 'shell-theme-corail-pop',
  },
  {
    id: 'atomic-fume',
    name: 'Fumé Translucide',
    subtitle: 'Coque cristal fumée & cyan',
    swatchPrimary: '#3c4658',
    swatchAccent: '#2ce6d2',
    cssClass: 'shell-theme-atomic-fume',
  },
  {
    id: 'indigo-pop',
    name: 'Indigo Arcade',
    subtitle: 'Cobalt mat & boutons mandarine',
    swatchPrimary: '#3f48b8',
    swatchAccent: '#ff6d3f',
    cssClass: 'shell-theme-indigo-pop',
  },
  {
    id: 'obsidienne',
    name: 'Obsidienne',
    subtitle: 'Carbone mat & LED néon',
    swatchPrimary: '#1b1f27',
    swatchAccent: '#b8ff24',
    cssClass: 'shell-theme-obsidienne',
  },
  {
    id: 'minimal',
    name: 'Minimale',
    subtitle: 'Plein écran & boutons translucides',
    swatchPrimary: 'linear-gradient(135deg, rgba(255,255,255,0.22), rgba(15,23,34,0.65))',
    swatchAccent: '#4bf0c8',
    cssClass: 'shell-theme-minimal',
  },
];

export function getShellTheme(id: ShellThemeId): ShellTheme {
  return SHELL_THEMES.find((t) => t.id === id) ?? SHELL_THEMES[0];
}

export const LAYOUT_SCHEMA_VERSION = 2;

/**
 * Migre en douceur un profil sauvegardé (ex. ancien bloc unique `shoulders` ou
 * ancien bloc combiné croix + stick avant la v2) vers le schéma complet actuel
 * sans jamais faire chevaucher le stick et la croix.
 */
export function normalizeControlLayout(
  saved: ConsoleControlLayout | null | undefined,
  ideal: ConsoleControlLayout,
  consoleId?: ConsoleId
): ConsoleControlLayout {
  if (!saved || !saved.groups) return ideal;
  const raw = saved.groups as Partial<
    Record<ControlGroupId | 'shoulders', ControlTransform>
  >;
  const legacyShoulders = raw.shoulders;
  const needsStickSplitReset =
    (saved.schemaVersion ?? 1) < LAYOUT_SCHEMA_VERSION &&
    (consoleId === 'psp' || consoleId === 'ps1' || consoleId === 'n64');

  const pick = (
    id: ControlGroupId,
    fallbackFromLegacy?: ControlTransform
  ): ControlTransform => {
    const existing = raw[id];
    if (
      existing &&
      Number.isFinite(existing.x) &&
      Number.isFinite(existing.y) &&
      Number.isFinite(existing.scale)
    ) {
      return existing;
    }
    return fallbackFromLegacy ?? ideal.groups[id];
  };

  return {
    schemaVersion: LAYOUT_SCHEMA_VERSION,
    screenRatio: Number.isFinite(saved.screenRatio)
      ? saved.screenRatio
      : ideal.screenRatio,
    showComboLR: Boolean(saved.showComboLR),
    holdTriggers: saved.holdTriggers
      ? {
          left: Boolean(saved.holdTriggers.left),
          right: Boolean(saved.holdTriggers.right),
        }
      : undefined,
    groups: {
      dpad: needsStickSplitReset ? ideal.groups.dpad : pick('dpad'),
      ab:
        needsStickSplitReset && consoleId === 'ps1'
          ? ideal.groups.ab
          : pick('ab'),
      shoulderLeft: pick(
        'shoulderLeft',
        legacyShoulders
          ? {
              x: ideal.groups.shoulderLeft.x,
              y: legacyShoulders.y,
              scale: legacyShoulders.scale,
            }
          : undefined
      ),
      shoulderRight: pick(
        'shoulderRight',
        legacyShoulders
          ? {
              x: ideal.groups.shoulderRight.x,
              y: legacyShoulders.y,
              scale: legacyShoulders.scale,
            }
          : undefined
      ),
      stickLeft: needsStickSplitReset
        ? ideal.groups.stickLeft
        : pick('stickLeft'),
      stickRight: needsStickSplitReset
        ? ideal.groups.stickRight
        : pick('stickRight'),
      comboLR: pick('comboLR'),
      system: pick('system'),
    },
  };
}

/**
 * Calcule la disposition idéale (« Forme idéale en 1 clic ») selon la console,
 * l'orientation (portrait ou horizontal) et les dimensions exactes de la fenêtre.
 * `screenRatio` représente désormais le facteur d'agrandissement réel de l'écran
 * de jeu (68 à 100 %) sans jamais ajouter de bandes noires artificielles.
 */
export function computeIdealLayout(
  consoleId: ConsoleId,
  orientation: OrientationMode,
  viewportWidth: number,
  viewportHeight: number
): ConsoleControlLayout {
  const spec = CONSOLES[consoleId];
  const aspect = viewportHeight / Math.max(viewportWidth, 1);

  if (orientation === 'portrait') {
    const isTallPhone = aspect >= 1.9;

    // Disposition N64 portrait façon Delta : L et R séparés sous l'écran,
    // Stick 3D (haut) et Croix (bas) indépendants à gauche, triangle Z/B/A + C à droite,
    // Menu et START rouge centrés dans la colonne médiane.
    if (consoleId === 'n64') {
      const n64Scale =
        viewportWidth < 360
          ? 0.82
          : viewportWidth < 400
            ? 0.92
            : viewportWidth > 520
              ? 1.04
              : 0.98;

      return {
        schemaVersion: LAYOUT_SCHEMA_VERSION,
        screenRatio: 100,
        groups: {
          shoulderLeft: {
            x: 20,
            y: 6.5,
            scale: n64Scale,
          },
          shoulderRight: {
            x: 80,
            y: 6.5,
            scale: n64Scale,
          },
          stickLeft: {
            x: 22.5,
            y: isTallPhone ? 33 : 35,
            scale: n64Scale,
          },
          stickRight: {
            x: 77.5,
            y: isTallPhone ? 73 : 75,
            scale: n64Scale,
          },
          dpad: {
            x: 22.5,
            y: isTallPhone ? 73 : 75,
            scale: Math.round(n64Scale * 84) / 100,
          },
          ab: {
            x: 77.5,
            y: isTallPhone ? 54 : 56,
            scale: n64Scale,
          },
          comboLR: {
            x: 50,
            y: 10,
            scale: Math.min(n64Scale, 0.94),
          },
          system: {
            x: 50,
            y: isTallPhone ? 43 : 45,
            scale: n64Scale,
          },
        },
      };
    }

    if (consoleId === 'ps1') {
      const ps1Scale =
        viewportWidth < 360
          ? 0.82
          : viewportWidth < 400
            ? 0.9
            : viewportWidth > 520
              ? 1.02
              : 0.96;

      return {
        schemaVersion: LAYOUT_SCHEMA_VERSION,
        screenRatio: 100,
        groups: {
          shoulderLeft: {
            x: 22,
            y: 8,
            scale: ps1Scale,
          },
          shoulderRight: {
            x: 78,
            y: 8,
            scale: ps1Scale,
          },
          dpad: {
            x: 22,
            y: isTallPhone ? 34 : 35,
            scale: Math.round(ps1Scale * 88) / 100,
          },
          stickLeft: {
            x: 28,
            y: isTallPhone ? 69 : 70,
            scale: Math.round(ps1Scale * 94) / 100,
          },
          ab: {
            x: 78,
            y: isTallPhone ? 34 : 35,
            scale: Math.round(ps1Scale * 88) / 100,
          },
          stickRight: {
            x: 72,
            y: isTallPhone ? 69 : 70,
            scale: Math.round(ps1Scale * 94) / 100,
          },
          comboLR: {
            x: 50,
            y: 22,
            scale: Math.min(ps1Scale, 0.94),
          },
          system: {
            x: 50,
            y: isTallPhone ? 88 : 89,
            scale: Math.min(ps1Scale, 0.94),
          },
        },
      };
    }

    // Disposition PSP portrait Horizon 16:9 (Option A) : écran 16:9 haut, L et R séparés,
    // Croix (haut) + Stick analogique généreux franchement espacé dessous (indépendants),
    // losange géométrique à droite, SELECT/Menu/START en bas.
    if (consoleId === 'psp') {
      const pspScale =
        viewportWidth < 360
          ? 0.84
          : viewportWidth < 400
            ? 0.92
            : viewportWidth > 520
              ? 1.02
              : 0.96;

      return {
        schemaVersion: LAYOUT_SCHEMA_VERSION,
        screenRatio: 100,
        groups: {
          shoulderLeft: {
            x: 19,
            y: 7.5,
            scale: pspScale,
          },
          shoulderRight: {
            x: 81,
            y: 7.5,
            scale: pspScale,
          },
          dpad: {
            x: 21,
            y: isTallPhone ? 30 : 31,
            scale: Math.round(pspScale * 86) / 100,
          },
          stickLeft: {
            x: 25,
            y: isTallPhone ? 68 : 69,
            scale: Math.round(pspScale * 102) / 100,
          },
          stickRight: {
            x: 75,
            y: isTallPhone ? 68 : 69,
            scale: pspScale,
          },
          ab: {
            x: 78,
            y: isTallPhone ? 48 : 50,
            scale: pspScale,
          },
          comboLR: {
            x: 50,
            y: 18,
            scale: Math.min(pspScale, 0.96),
          },
          system: {
            x: 50,
            y: isTallPhone ? 89 : 90,
            scale: Math.min(pspScale, 0.94),
          },
        },
      };
    }

    const needsCompactButtons =
      consoleId === 'ds' ||
      consoleId === 'snes' ||
      consoleId === 'md';

    const baseScale =
      consoleId === 'ds'
        ? viewportWidth < 380
          ? 0.82
          : 0.9
        : needsCompactButtons
          ? viewportWidth < 380
            ? 0.86
            : 0.94
          : viewportWidth < 370
            ? 0.92
            : viewportWidth > 540
              ? 1.04
              : 1;

    const primaryThumbY =
      consoleId === 'ds'
        ? 54
        : isTallPhone
          ? spec.hasShoulders
            ? 50
            : 45
          : spec.hasShoulders
            ? 53
            : 47;

    return {
      schemaVersion: LAYOUT_SCHEMA_VERSION,
      screenRatio: 100,
      groups: {
        shoulderLeft: {
          x: consoleId === 'ds' ? 24 : 18,
          y: consoleId === 'ds' ? 10 : 11,
          scale: baseScale,
        },
        shoulderRight: {
          x: consoleId === 'ds' ? 76 : 82,
          y: consoleId === 'ds' ? 10 : 11,
          scale: baseScale,
        },
        dpad: {
          x: needsCompactButtons ? 22 : viewportWidth > 520 ? 24 : 23,
          y: primaryThumbY,
          scale: baseScale,
        },
        stickLeft: {
          x: 24,
          y: 72,
          scale: baseScale,
        },
        stickRight: {
          x: 76,
          y: 72,
          scale: baseScale,
        },
        ab: {
          x: needsCompactButtons ? 78 : viewportWidth > 520 ? 76 : 77,
          y: primaryThumbY,
          scale: baseScale,
        },
        comboLR: {
          x: 50,
          y: consoleId === 'ds' ? 24 : 22,
          scale: Math.min(baseScale, 0.94),
        },
        system: {
          x: 50,
          y: consoleId === 'ds' ? 89 : isTallPhone ? 86 : 87,
          scale: Math.min(baseScale, 0.95),
        },
      },
    };
  }

  // Mode HORIZONTAL (paysage) : format console portable large
  const isNarrowForcedLandscape = viewportWidth < viewportHeight;
  const isCompactLandscape = viewportHeight < 430;
  const isWideCluster =
    consoleId === 'ds' ||
    consoleId === 'snes' ||
    consoleId === 'md' ||
    consoleId === 'n64' ||
    consoleId === 'ps1' ||
    consoleId === 'psp';

  // Disposition DS paysage inspirée de Delta : 2 écrans côte à côte en haut,
  // L et R séparés directement dessous, croix en bas à gauche, X/Y/A/B en bas à droite
  if (consoleId === 'ds') {
    const dsSideScale = isNarrowForcedLandscape
      ? 0.72
      : isCompactLandscape
        ? 0.74
        : viewportHeight > 520
          ? 0.92
          : 0.82;

    return {
      schemaVersion: LAYOUT_SCHEMA_VERSION,
      screenRatio: 100,
      groups: {
        shoulderLeft: {
          x: isNarrowForcedLandscape ? 32 : 38,
          y: 69,
          scale: dsSideScale,
        },
        shoulderRight: {
          x: isNarrowForcedLandscape ? 68 : 62,
          y: 69,
          scale: dsSideScale,
        },
        dpad: {
          x: isNarrowForcedLandscape ? 16 : 10,
          y: 80,
          scale: dsSideScale,
        },
        stickLeft: {
          x: 10,
          y: 78,
          scale: dsSideScale,
        },
        stickRight: {
          x: 90,
          y: 78,
          scale: dsSideScale,
        },
        ab: {
          x: isNarrowForcedLandscape ? 84 : 90,
          y: 80,
          scale: dsSideScale,
        },
        comboLR: {
          x: 50,
          y: 72,
          scale: dsSideScale * 0.92,
        },
        system: {
          x: 50,
          y: 90,
          scale: dsSideScale * 0.92,
        },
      },
    };
  }

  // Disposition N64 paysage façon Delta : écran 4:3 plein cadre au centre,
  // aile gauche (L + Stick 3D + Croix indépendants), aile droite (R + triangle Z/B/A + C),
  // pilules MENU (haut) et START (bas) centrées.
  if (consoleId === 'n64') {
    const n64LandScale = isNarrowForcedLandscape
      ? 0.64
      : isCompactLandscape
        ? 0.72
        : viewportHeight > 520
          ? 0.9
          : 0.8;

    return {
      schemaVersion: LAYOUT_SCHEMA_VERSION,
      screenRatio: 100,
      groups: {
        shoulderLeft: {
          x: isNarrowForcedLandscape ? 15 : 10.5,
          y: 9,
          scale: n64LandScale,
        },
        shoulderRight: {
          x: isNarrowForcedLandscape ? 85 : 89.5,
          y: 9,
          scale: n64LandScale,
        },
        stickLeft: {
          x: isNarrowForcedLandscape ? 15 : 10.5,
          y: 38,
          scale: Math.round(n64LandScale * 88) / 100,
        },
        stickRight: {
          x: isNarrowForcedLandscape ? 85 : 89.5,
          y: 78,
          scale: n64LandScale,
        },
        dpad: {
          x: isNarrowForcedLandscape ? 15 : 10.5,
          y: 78,
          scale: Math.round(n64LandScale * 74) / 100,
        },
        ab: {
          x: isNarrowForcedLandscape ? 85 : 89.5,
          y: 59,
          scale: n64LandScale,
        },
        comboLR: {
          x: isNarrowForcedLandscape ? 85 : 89.5,
          y: 26,
          scale: n64LandScale * 0.92,
        },
        system: {
          x: 50,
          y: 50,
          scale: Math.min(1, n64LandScale + 0.14),
        },
      },
    };
  }

  if (consoleId === 'ps1') {
    const ps1LandScale = isNarrowForcedLandscape
      ? 0.66
      : isCompactLandscape
        ? 0.74
        : viewportHeight > 520
          ? 0.9
          : 0.82;

    return {
      schemaVersion: LAYOUT_SCHEMA_VERSION,
      screenRatio: 100,
      groups: {
        shoulderLeft: {
          x: isNarrowForcedLandscape ? 16 : 12,
          y: 9,
          scale: ps1LandScale,
        },
        shoulderRight: {
          x: isNarrowForcedLandscape ? 84 : 88,
          y: 9,
          scale: ps1LandScale,
        },
        dpad: {
          x: isNarrowForcedLandscape ? 15 : 10,
          y: 35,
          scale: Math.round(ps1LandScale * 80) / 100,
        },
        stickLeft: {
          x: isNarrowForcedLandscape ? 16 : 11.5,
          y: 77,
          scale: Math.round(ps1LandScale * 90) / 100,
        },
        ab: {
          x: isNarrowForcedLandscape ? 85 : 90,
          y: 35,
          scale: Math.round(ps1LandScale * 80) / 100,
        },
        stickRight: {
          x: isNarrowForcedLandscape ? 84 : 88.5,
          y: 77,
          scale: Math.round(ps1LandScale * 90) / 100,
        },
        comboLR: {
          x: isNarrowForcedLandscape ? 85 : 89.5,
          y: 22,
          scale: ps1LandScale * 0.92,
        },
        system: {
          x: 50,
          y: 90,
          scale: Math.min(0.92, ps1LandScale),
        },
      },
    };
  }

  // Disposition PSP paysage Horizon 16:9 (Option A) : écran 16:9 central bord à bord,
  // L et R séparés en haut, Croix (haut-gauche) + Stick analogique généreux bien espacé dessous (bas-gauche),
  // losange géométrique à droite.
  if (consoleId === 'psp') {
    const pspLandScale = isNarrowForcedLandscape
      ? 0.66
      : isCompactLandscape
        ? 0.74
        : viewportHeight > 520
          ? 0.9
          : 0.82;

    return {
      schemaVersion: LAYOUT_SCHEMA_VERSION,
      screenRatio: 100,
      groups: {
        shoulderLeft: {
          x: isNarrowForcedLandscape ? 15 : 10.5,
          y: 9.5,
          scale: pspLandScale,
        },
        shoulderRight: {
          x: isNarrowForcedLandscape ? 85 : 89.5,
          y: 9.5,
          scale: pspLandScale,
        },
        dpad: {
          x: isNarrowForcedLandscape ? 15 : 9.5,
          y: 34,
          scale: Math.round(pspLandScale * 78) / 100,
        },
        stickLeft: {
          x: isNarrowForcedLandscape ? 16 : 11,
          y: 77,
          scale: Math.round(pspLandScale * 104) / 100,
        },
        stickRight: {
          x: isNarrowForcedLandscape ? 84 : 89,
          y: 77,
          scale: pspLandScale,
        },
        ab: {
          x: isNarrowForcedLandscape ? 85 : 89.5,
          y: 55,
          scale: pspLandScale,
        },
        comboLR: {
          x: isNarrowForcedLandscape ? 85 : 89.5,
          y: 26,
          scale: pspLandScale * 0.96,
        },
        system: {
          x: 50,
          y: 91,
          scale: Math.min(0.9, pspLandScale),
        },
      },
    };
  }

  const sideScale = isNarrowForcedLandscape
    ? isWideCluster
      ? 0.72
      : 0.78
    : isCompactLandscape
      ? isWideCluster
        ? 0.78
        : 0.86
      : viewportHeight > 600
        ? 1.02
        : 0.92;

  return {
    schemaVersion: LAYOUT_SCHEMA_VERSION,
    screenRatio: 100,
    groups: {
      shoulderLeft: {
        x: isNarrowForcedLandscape ? 16 : 11.5,
        y: 11,
        scale: sideScale,
      },
      shoulderRight: {
        x: isNarrowForcedLandscape ? 84 : 88.5,
        y: 11,
        scale: sideScale,
      },
      dpad: {
        x: isNarrowForcedLandscape ? 16 : 11.5,
        y: spec.hasShoulders ? 56 : 50,
        scale: sideScale,
      },
      stickLeft: {
        x: 11.5,
        y: 74,
        scale: sideScale,
      },
      stickRight: {
        x: 88.5,
        y: 74,
        scale: sideScale,
      },
      ab: {
        x: isNarrowForcedLandscape ? 84 : 88.5,
        y: spec.hasShoulders ? 56 : 50,
        scale: sideScale,
      },
      comboLR: {
        x: isNarrowForcedLandscape ? 84 : 88.5,
        y: 28,
        scale: sideScale * 0.92,
      },
      system: {
        x: 50,
        y: 91,
        scale: sideScale * 0.9,
      },
    },
  };
}
