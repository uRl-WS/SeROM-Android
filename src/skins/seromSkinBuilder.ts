/**
 * @author Thomas Perrot <thomas.perrot35@gmail.com>
 * @copyright Copyright (c) 2026 Thomas Perrot.
 * @license GPL-3.0-or-later
 */

/**
 * Moteur de génération client-side v2 des skins communautaires `.seromskin`
 * pour le Studio Web (`serom.app/skins`). 100 % local, zéro serveur, zéro dépendance
 * externe (s'appuie sur `createZipArchive` de `src/utils/zipArchive.ts`).
 * Strictement exclu du bundle Android (`VITE_TARGET=android`).
 */

import { CONSOLES } from '../data/shells';
import { SKINS_SUBMIT_ISSUE_URL } from '../data/links';
import type { ConsoleId, OrientationMode } from '../types/serom';
import { createZipArchive, type ZipInputEntry } from '../utils/zipArchive';

export interface StudioRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface StudioScreenSlot {
  id: 'main' | 'top' | 'bottom';
  label: string;
  frame: StudioRect;
  /** Optionnel : découpe source sur le framebuffer (utile pour Nintendo DS 256×384) */
  inputFrame?: StudioRect;
}

export type StudioControlKind = 'dpad' | 'stick' | 'face' | 'pill';

export type StudioGeoGlyph = 'triangle' | 'circle' | 'cross' | 'square';

export type StudioMenuIcon = 'text' | 'burger' | 'gear' | 'pause' | 'home';

export type StudioButtonShape = 'auto' | 'round' | 'pill' | 'squircle';

export type StudioButtonStyle =
  | 'tactile-3d'
  | 'glass'
  | 'neon'
  | 'flat'
  | 'retro-matte';

export type StudioBezelStyle = 'classic' | 'neon' | 'metallic' | 'borderless';

export type StudioTexture =
  | 'crystal-ice'
  | 'smoked-cyber'
  | 'walnut-wood'
  | 'ceramic-dual'
  | 'carbon'
  | 'brushed-metal'
  | 'grid'
  | 'matte';

export interface StudioControlStyleOverride {
  bgColor?: string;
  borderColor?: string;
  inkColor?: string;
  opacity?: number;
  shape?: StudioButtonShape;
}

export interface StudioControlItem {
  id: string;
  label: string;
  kind: StudioControlKind;
  inputs: string[] | { up: string; down: string; left: string; right: string };
  frame: StudioRect;
  edgePadding: number;
  glyph?: StudioGeoGlyph;
  accent?: boolean;
  /** Optionnel : raccourci masquable (jamais sur `menu` qui est obligatoire) */
  optional?: boolean;
  /** Bouton obligatoire (ex. `menu`) impossible à désactiver */
  required?: boolean;
  enabled: boolean;
  /** Visuel du bouton MENU : texte libre ou icône vectorielle */
  menuIcon?: StudioMenuIcon;
  /** Surcharge de style propre à ce bouton */
  styleOverride?: StudioControlStyleOverride;
  /** Image PNG assainie remplaçant le dessin vectoriel de ce bouton */
  customImageDataUrl?: string | null;
}

export interface StudioDecoLayer {
  id: string;
  kind: 'text' | 'sticker';
  label: string;
  frame: StudioRect;
  text?: string;
  color?: string;
  fontSize?: number;
  opacity?: number;
  imageDataUrl?: string | null;
}

export interface StudioPalette {
  id: string;
  name: string;
  bgTop: string;
  bgMid: string;
  bgBot: string;
  useMidColor: boolean;
  gradientAngle: number;
  bezel: string;
  accent: string;
  btnBg: string;
  btnHi: string;
  btnBorder: string;
  ink: string;
  muted: string;
  /** Couleur secondaire de coque (ex. céramique bi-ton, accent interne) */
  surfaceAlt?: string;
}

export interface StudioPreset extends StudioPalette {
  texture: StudioTexture;
  buttonStyle: StudioButtonStyle;
  bezelStyle: StudioBezelStyle;
  /** Couleurs par défaut pour les boutons d'action (ex. touches corail sur Mint Ceramic) */
  faceBtnBg?: string;
  faceBtnHi?: string;
  faceBtnBorder?: string;
  faceBtnInk?: string;
}

export interface StudioDerivedFrom {
  skinId: string;
  name: string;
  author: string;
}

export type StudioDesignMode = 'generator' | 'custom-image';

export interface StudioOrientationLayout {
  mappingWidth: number;
  mappingHeight: number;
  screens: StudioScreenSlot[];
  items: StudioControlItem[];
  decos: StudioDecoLayer[];
}

export interface StudioSkinConfig {
  schemaVersion: 2;
  name: string;
  author: string;
  description: string;
  consoleId: ConsoleId;
  includePortrait: boolean;
  includeLandscape: boolean;
  designMode: StudioDesignMode;
  palette: StudioPalette;
  texture: StudioTexture;
  buttonStyle: StudioButtonStyle;
  bezelStyle: StudioBezelStyle;
  bezelCaption: string;
  translucentLandscape: boolean;
  syncStylesAcrossOrientations: boolean;
  cutoutCustomBg: boolean;
  drawControlsOverCustomBg: boolean;
  customPortraitDataUrl: string | null;
  customLandscapeDataUrl: string | null;
  customThumbstickDataUrl: string | null;
  derivedFrom: StudioDerivedFrom | null;
  portrait: StudioOrientationLayout;
  landscape: StudioOrientationLayout;
}

export interface BuiltSeromSkinResult {
  archiveBlob: Blob;
  archiveBytes: Uint8Array;
  previewBlob: Blob;
  fileName: string;
  slug: string;
  sizeBytes: number;
}

export const PORTRAIT_MAPPING = { width: 390, height: 844 } as const;
export const LANDSCAPE_MAPPING = { width: 844, height: 390 } as const;

export const STUDIO_PRESETS: StudioPreset[] = [
  {
    id: 'prism-ice',
    name: 'Prism Ice',
    bgTop: '#dce9f6',
    bgMid: '#bfd2e4',
    bgBot: '#9ab2cb',
    useMidColor: true,
    gradientAngle: 145,
    bezel: '#131c28',
    accent: '#0ea5e9',
    btnBg: '#8aa4c2',
    btnHi: '#eef7ff',
    btnBorder: '#ffffff',
    ink: '#10243a',
    muted: '#4d6785',
    surfaceAlt: '#c9b3ff',
    texture: 'crystal-ice',
    buttonStyle: 'glass',
    bezelStyle: 'metallic',
  },
  {
    id: 'vapor-smoke-crystal',
    name: 'Vapor Smoke',
    bgTop: '#1a2029',
    bgMid: '#121720',
    bgBot: '#090d14',
    useMidColor: true,
    gradientAngle: 150,
    bezel: '#06090f',
    accent: '#2ce6d2',
    btnBg: '#19212c',
    btnHi: '#2d394a',
    btnBorder: '#2ce6d2',
    ink: '#aefcf3',
    muted: '#6f949a',
    surfaceAlt: '#1e2836',
    texture: 'smoked-cyber',
    buttonStyle: 'glass',
    bezelStyle: 'neon',
  },
  {
    id: 'walnut-brass-atelier',
    name: 'Walnut & Brass',
    bgTop: '#563723',
    bgMid: '#3d2517',
    bgBot: '#29170d',
    useMidColor: true,
    gradientAngle: 165,
    bezel: '#16110d',
    accent: '#d6b272',
    btnBg: '#2e221b',
    btnHi: '#4a382c',
    btnBorder: '#c9a363',
    ink: '#f6ecd7',
    muted: '#d6b272',
    surfaceAlt: '#241a14',
    texture: 'walnut-wood',
    buttonStyle: 'tactile-3d',
    bezelStyle: 'metallic',
    faceBtnBg: '#e4dac4',
    faceBtnHi: '#faf4e6',
    faceBtnBorder: '#d6b272',
    faceBtnInk: '#3a291d',
  },
  {
    id: 'mint-ceramic-pocket',
    name: 'Mint Ceramic',
    bgTop: '#a7e3ce',
    bgMid: '#94d9c2',
    bgBot: '#84cfb7',
    useMidColor: false,
    gradientAngle: 155,
    bezel: '#1b232a',
    accent: '#ff6b57',
    btnBg: '#f6f1e4',
    btnHi: '#ffffff',
    btnBorder: '#d7d1c1',
    ink: '#2d3942',
    muted: '#4d6c64',
    surfaceAlt: '#f6f1e4',
    texture: 'ceramic-dual',
    buttonStyle: 'tactile-3d',
    bezelStyle: 'classic',
    faceBtnBg: '#eb5e4b',
    faceBtnHi: '#ff816e',
    faceBtnBorder: '#cf4837',
    faceBtnInk: '#fff7f2',
  },
  {
    id: 'aero-carbon',
    name: 'Aero Carbon',
    bgTop: '#262c36',
    bgMid: '#181c24',
    bgBot: '#0d1016',
    useMidColor: true,
    gradientAngle: 140,
    bezel: '#080a0f',
    accent: '#c7ff2b',
    btnBg: '#1d222c',
    btnHi: '#343c4d',
    btnBorder: '#505b70',
    ink: '#f2f7ff',
    muted: '#9aa8bf',
    texture: 'carbon',
    buttonStyle: 'tactile-3d',
    bezelStyle: 'neon',
  },
  {
    id: 'solar-orange-lab',
    name: 'Solar Orange',
    bgTop: '#f3efe6',
    bgMid: '#eae4d8',
    bgBot: '#ded7c8',
    useMidColor: false,
    gradientAngle: 160,
    bezel: '#ff4f17',
    accent: '#ff4f17',
    btnBg: '#2b2f36',
    btnHi: '#434954',
    btnBorder: '#1f2228',
    ink: '#f7f5f0',
    muted: '#736c60',
    surfaceAlt: '#d4ccc0',
    texture: 'grid',
    buttonStyle: 'retro-matte',
    bezelStyle: 'classic',
  },
  {
    id: 'obsidian-gold',
    name: 'Obsidian Gold',
    bgTop: '#1c1d21',
    bgMid: '#131418',
    bgBot: '#0a0b0e',
    useMidColor: true,
    gradientAngle: 145,
    bezel: '#060708',
    accent: '#e3c083',
    btnBg: '#1b1c20',
    btnHi: '#303138',
    btnBorder: '#c9a362',
    ink: '#f5dfb3',
    muted: '#b89a64',
    texture: 'brushed-metal',
    buttonStyle: 'tactile-3d',
    bezelStyle: 'metallic',
  },
  {
    id: 'kyoto-sunset',
    name: 'Kyoto Sunset',
    bgTop: '#24214a',
    bgMid: '#1b1d3e',
    bgBot: '#10142a',
    useMidColor: true,
    gradientAngle: 135,
    bezel: '#090b17',
    accent: '#ff5eb8',
    btnBg: '#1c1f3a',
    btnHi: '#303661',
    btnBorder: '#5ce1ff',
    ink: '#e0f7ff',
    muted: '#ffb668',
    surfaceAlt: '#ff9d52',
    texture: 'matte',
    buttonStyle: 'neon',
    bezelStyle: 'neon',
  },
];

export const STUDIO_PALETTES = STUDIO_PRESETS;

export function slugifySkinName(name: string): string {
  const cleaned = name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return cleaned.length >= 2 ? cleaned : 'custom-serom-skin';
}

function makeDpad(
  id: string,
  x: number,
  y: number,
  size: number,
  edgePadding = 12
): StudioControlItem {
  return {
    id,
    label: 'D-Pad',
    kind: 'dpad',
    inputs: { up: 'up', down: 'down', left: 'left', right: 'right' },
    frame: { x, y, width: size, height: size },
    edgePadding,
    enabled: true,
  };
}

function makeStick(
  id: string,
  label: string,
  side: 'left' | 'right',
  x: number,
  y: number,
  size: number,
  consoleId: ConsoleId
): StudioControlItem {
  const inputs =
    consoleId === 'n64' && side === 'left'
      ? {
          up: 'analogStickUp',
          down: 'analogStickDown',
          left: 'analogStickLeft',
          right: 'analogStickRight',
        }
      : side === 'right'
        ? {
            up: 'rightThumbstickUp',
            down: 'rightThumbstickDown',
            left: 'rightThumbstickLeft',
            right: 'rightThumbstickRight',
          }
        : {
            up: 'leftThumbstickUp',
            down: 'leftThumbstickDown',
            left: 'leftThumbstickLeft',
            right: 'leftThumbstickRight',
          };
  return {
    id,
    label,
    kind: 'stick',
    inputs,
    frame: { x, y, width: size, height: size },
    edgePadding: 20,
    enabled: true,
  };
}

function makeFace(
  id: string,
  label: string,
  input: string,
  x: number,
  y: number,
  size: number,
  glyph?: StudioGeoGlyph
): StudioControlItem {
  return {
    id,
    label,
    kind: 'face',
    inputs: [input],
    frame: { x, y, width: size, height: size },
    edgePadding: 8,
    glyph,
    enabled: true,
  };
}

function makePill(
  id: string,
  label: string,
  input: string,
  x: number,
  y: number,
  width: number,
  height: number,
  opts?: {
    accent?: boolean;
    optional?: boolean;
    required?: boolean;
    menuIcon?: StudioMenuIcon;
    edgePadding?: number;
  }
): StudioControlItem {
  return {
    id,
    label,
    kind: 'pill',
    inputs: [input],
    frame: { x, y, width, height },
    edgePadding: opts?.edgePadding ?? 8,
    accent: opts?.accent,
    optional: opts?.required ? false : opts?.optional,
    required: opts?.required,
    menuIcon: opts?.menuIcon,
    enabled: true,
  };
}

/**
 * Retourne la disposition ergonomique de référence pour chacune des 11 consoles
 * SéROM (Portrait 390×844 et Paysage 844×390). Le bouton `menu` est toujours
 * présent et marqué `required: true` (impossible à désactiver).
 */
export function buildDefaultOrientationLayout(
  consoleId: ConsoleId,
  orientation: OrientationMode
): StudioOrientationLayout {
  if (orientation === 'portrait') {
    const W = PORTRAIT_MAPPING.width;
    const H = PORTRAIT_MAPPING.height;

    if (consoleId === 'psp') {
      return {
        mappingWidth: W,
        mappingHeight: H,
        screens: [
          { id: 'main', label: 'Écran 16:9', frame: { x: 15, y: 78, width: 360, height: 204 } },
        ],
        items: [
          makePill('quick-load', 'LOAD', 'quickLoad', 20, 314, 78, 26, { optional: true }),
          makePill('menu', 'MENU', 'menu', 110, 314, 80, 26, {
            accent: true,
            required: true,
            menuIcon: 'text',
          }),
          makePill('ff', 'x2', 'toggleFastForward', 200, 314, 80, 26, { optional: true }),
          makePill('quick-save', 'SAVE', 'quickSave', 292, 314, 78, 26, { optional: true }),
          makePill('l', 'L', 'l', 18, 362, 104, 38, { edgePadding: 10 }),
          makePill('r', 'R', 'r', 268, 362, 104, 38, { edgePadding: 10 }),
          makeDpad('dpad', 24, 434, 126, 14),
          makeStick('stick-l', 'Stick', 'left', 44, 602, 88, 'psp'),
          makeFace('tri', '△', 'triangle', 264, 448, 56, 'triangle'),
          makeFace('cir', '○', 'circle', 318, 500, 56, 'circle'),
          makeFace('cro', '×', 'cross', 264, 552, 56, 'cross'),
          makeFace('squ', '□', 'square', 210, 500, 56, 'square'),
          makePill('select', 'SELECT', 'select', 114, 762, 74, 28, { edgePadding: 10 }),
          makePill('start', 'START', 'start', 202, 762, 74, 28, { edgePadding: 10 }),
        ],
        decos: [],
      };
    }

    if (consoleId === 'ps1') {
      return {
        mappingWidth: W,
        mappingHeight: H,
        screens: [
          { id: 'main', label: 'Écran 4:3', frame: { x: 15, y: 66, width: 360, height: 270 } },
        ],
        items: [
          makePill('quick-load', 'LOAD', 'quickLoad', 18, 362, 56, 24, { optional: true }),
          makePill('analog', 'ANALOG', 'toggleAnalog', 84, 362, 68, 24, { optional: true }),
          makePill('menu', 'MENU', 'menu', 162, 362, 66, 24, {
            accent: true,
            required: true,
            menuIcon: 'text',
          }),
          makePill('ff', 'x2', 'toggleFastForward', 238, 362, 68, 24, { optional: true }),
          makePill('quick-save', 'SAVE', 'quickSave', 316, 362, 56, 24, { optional: true }),
          makePill('l1', 'L1', 'l1', 16, 406, 76, 34),
          makePill('l2', 'L2', 'l2', 100, 406, 64, 34),
          makePill('r2', 'R2', 'r2', 226, 406, 64, 34),
          makePill('r1', 'R1', 'r1', 298, 406, 76, 34),
          makeDpad('dpad', 22, 468, 122, 12),
          makeFace('tri', '△', 'triangle', 266, 468, 52, 'triangle'),
          makeFace('cir', '○', 'circle', 318, 516, 52, 'circle'),
          makeFace('cro', '×', 'cross', 266, 564, 52, 'cross'),
          makeFace('squ', '□', 'square', 214, 516, 52, 'square'),
          makeStick('stick-l', 'Stick G', 'left', 66, 636, 80, 'ps1'),
          makeStick('stick-r', 'Stick D', 'right', 244, 636, 80, 'ps1'),
          makePill('select', 'SELECT', 'select', 114, 768, 74, 28, { edgePadding: 10 }),
          makePill('start', 'START', 'start', 202, 768, 74, 28, { edgePadding: 10 }),
        ],
        decos: [],
      };
    }

    if (consoleId === 'n64') {
      return {
        mappingWidth: W,
        mappingHeight: H,
        screens: [
          { id: 'main', label: 'Écran 4:3', frame: { x: 15, y: 66, width: 360, height: 270 } },
        ],
        items: [
          makePill('quick-load', 'LOAD', 'quickLoad', 20, 362, 76, 24, { optional: true }),
          makePill('menu', 'MENU', 'menu', 110, 362, 80, 24, {
            accent: true,
            required: true,
            menuIcon: 'text',
          }),
          makePill('ff', 'x2', 'toggleFastForward', 200, 362, 80, 24, { optional: true }),
          makePill('quick-save', 'SAVE', 'quickSave', 294, 362, 76, 24, { optional: true }),
          makePill('l', 'L', 'l', 18, 404, 102, 34),
          makePill('r', 'R', 'r', 270, 404, 102, 34),
          makeStick('stick-l', 'Stick 3D', 'left', 40, 464, 96, 'n64'),
          makeDpad('dpad', 32, 608, 108, 12),
          makeFace('z', 'Z', 'z', 296, 456, 48),
          makeFace('b', 'B', 'b', 238, 488, 54),
          makeFace('a', 'A', 'a', 302, 524, 58),
          makeFace('c-up', 'C▲', 'cUp', 272, 610, 40),
          makeFace('c-left', 'C◄', 'cLeft', 230, 648, 40),
          makeFace('c-right', 'C►', 'cRight', 314, 648, 40),
          makeFace('c-down', 'C▼', 'cDown', 272, 686, 40),
          makePill('start', 'START', 'start', 152, 766, 86, 30, { accent: true }),
        ],
        decos: [],
      };
    }

    if (consoleId === 'ds') {
      return {
        mappingWidth: W,
        mappingHeight: H,
        screens: [
          {
            id: 'top',
            label: 'Écran Haut',
            frame: { x: 47, y: 42, width: 296, height: 222 },
            inputFrame: { x: 0, y: 0, width: 256, height: 192 },
          },
          {
            id: 'bottom',
            label: 'Écran Tactile',
            frame: { x: 47, y: 274, width: 296, height: 222 },
            inputFrame: { x: 0, y: 192, width: 256, height: 192 },
          },
        ],
        items: [
          makePill('l', 'L', 'l', 18, 520, 88, 34),
          makePill('menu', 'MENU', 'menu', 155, 524, 80, 26, {
            accent: true,
            required: true,
            menuIcon: 'text',
          }),
          makePill('r', 'R', 'r', 284, 520, 88, 34),
          makeDpad('dpad', 24, 584, 124, 12),
          makeFace('x', 'X', 'x', 268, 578, 50),
          makeFace('a', 'A', 'a', 318, 622, 50),
          makeFace('b', 'B', 'b', 268, 666, 50),
          makeFace('y', 'Y', 'y', 218, 622, 50),
          makePill('quick-load', 'LOAD', 'quickLoad', 20, 762, 64, 26, { optional: true }),
          makePill('select', 'SELECT', 'select', 96, 762, 68, 26),
          makePill('start', 'START', 'start', 176, 762, 68, 26),
          makePill('ff', 'x2', 'toggleFastForward', 256, 762, 46, 26, { optional: true }),
          makePill('quick-save', 'SAVE', 'quickSave', 310, 762, 62, 26, { optional: true }),
        ],
        decos: [],
      };
    }

    if (consoleId === 'snes') {
      return {
        mappingWidth: W,
        mappingHeight: H,
        screens: [
          { id: 'main', label: 'Écran 4:3', frame: { x: 15, y: 74, width: 360, height: 270 } },
        ],
        items: [
          makePill('quick-load', 'LOAD', 'quickLoad', 20, 376, 78, 26, { optional: true }),
          makePill('menu', 'MENU', 'menu', 110, 376, 80, 26, {
            accent: true,
            required: true,
            menuIcon: 'text',
          }),
          makePill('ff', 'x2', 'toggleFastForward', 200, 376, 80, 26, { optional: true }),
          makePill('quick-save', 'SAVE', 'quickSave', 292, 376, 78, 26, { optional: true }),
          makePill('l', 'L', 'l', 18, 424, 106, 38),
          makePill('r', 'R', 'r', 266, 424, 106, 38),
          makeDpad('dpad', 24, 514, 134, 14),
          makeFace('x', 'X', 'x', 266, 502, 54),
          makeFace('a', 'A', 'a', 318, 550, 54),
          makeFace('b', 'B', 'b', 266, 598, 54),
          makeFace('y', 'Y', 'y', 214, 550, 54),
          makePill('select', 'SELECT', 'select', 106, 744, 80, 30),
          makePill('start', 'START', 'start', 204, 744, 80, 30),
        ],
        decos: [],
      };
    }

    if (consoleId === 'md') {
      return {
        mappingWidth: W,
        mappingHeight: H,
        screens: [
          { id: 'main', label: 'Écran 4:3', frame: { x: 15, y: 74, width: 360, height: 270 } },
        ],
        items: [
          makePill('quick-load', 'LOAD', 'quickLoad', 20, 376, 78, 26, { optional: true }),
          makePill('menu', 'MENU', 'menu', 110, 376, 80, 26, {
            accent: true,
            required: true,
            menuIcon: 'text',
          }),
          makePill('ff', 'x2', 'toggleFastForward', 200, 376, 80, 26, { optional: true }),
          makePill('quick-save', 'SAVE', 'quickSave', 292, 376, 78, 26, { optional: true }),
          makeDpad('dpad', 22, 496, 136, 14),
          makeFace('x', 'X', 'x', 204, 488, 48),
          makeFace('y', 'Y', 'y', 260, 474, 48),
          makeFace('z', 'Z', 'z', 316, 462, 48),
          makeFace('a', 'A', 'a', 204, 556, 52),
          makeFace('b', 'B', 'b', 262, 542, 52),
          makeFace('c', 'C', 'c', 320, 528, 52),
          makePill('mode', 'MODE', 'mode', 106, 738, 80, 30, { optional: true }),
          makePill('start', 'START', 'start', 204, 738, 80, 30),
        ],
        decos: [],
      };
    }

    if (consoleId === 'gba') {
      return {
        mappingWidth: W,
        mappingHeight: H,
        screens: [
          { id: 'main', label: 'Écran 3:2', frame: { x: 15, y: 84, width: 360, height: 240 } },
        ],
        items: [
          makePill('quick-load', 'LOAD', 'quickLoad', 20, 360, 78, 26, { optional: true }),
          makePill('menu', 'MENU', 'menu', 110, 360, 80, 26, {
            accent: true,
            required: true,
            menuIcon: 'text',
          }),
          makePill('ff', 'x2', 'toggleFastForward', 200, 360, 80, 26, { optional: true }),
          makePill('quick-save', 'SAVE', 'quickSave', 292, 360, 78, 26, { optional: true }),
          makePill('l', 'L', 'l', 18, 412, 110, 40),
          makePill('r', 'R', 'r', 262, 412, 110, 40),
          makeDpad('dpad', 26, 514, 138, 14),
          makeFace('b', 'B', 'b', 222, 566, 64),
          makeFace('a', 'A', 'a', 300, 522, 64),
          makePill('select', 'SELECT', 'select', 106, 742, 80, 30),
          makePill('start', 'START', 'start', 204, 742, 80, 30),
        ],
        decos: [],
      };
    }

    // GB / GBC / NES / GG
    const isGbLike = consoleId === 'gb' || consoleId === 'gbc';
    const screenH = isGbLike ? 324 : 270;
    const btn1 =
      consoleId === 'gg'
        ? { id: 'b1', label: '1', input: '1' }
        : { id: 'b', label: 'B', input: 'b' };
    const btn2 =
      consoleId === 'gg'
        ? { id: 'b2', label: '2', input: '2' }
        : { id: 'a', label: 'A', input: 'a' };
    const items: StudioControlItem[] = [
      makePill('quick-load', 'LOAD', 'quickLoad', 20, 78 + screenH + 34, 78, 26, { optional: true }),
      makePill('menu', 'MENU', 'menu', 110, 78 + screenH + 34, 80, 26, {
        accent: true,
        required: true,
        menuIcon: 'text',
      }),
      makePill('ff', 'x2', 'toggleFastForward', 200, 78 + screenH + 34, 80, 26, { optional: true }),
      makePill('quick-save', 'SAVE', 'quickSave', 292, 78 + screenH + 34, 78, 26, { optional: true }),
      makeDpad('dpad', 28, 520, 138, 14),
      makeFace(btn1.id, btn1.label, btn1.input, 220, 572, 66),
      makeFace(btn2.id, btn2.label, btn2.input, 298, 526, 66),
    ];
    if (consoleId !== 'gg') {
      items.push(makePill('select', 'SELECT', 'select', 106, 748, 80, 30));
      items.push(makePill('start', 'START', 'start', 204, 748, 80, 30));
    } else {
      items.push(makePill('start', 'START', 'start', 150, 748, 90, 30));
    }

    return {
      mappingWidth: W,
      mappingHeight: H,
      screens: [
        {
          id: 'main',
          label: isGbLike ? 'Écran 10:9' : 'Écran 4:3',
          frame: { x: 15, y: 74, width: 360, height: screenH },
        },
      ],
      items,
      decos: [],
    };
  }

  // ==================== PAYSAGE (844 × 390) ====================
  const W = LANDSCAPE_MAPPING.width;
  const H = LANDSCAPE_MAPPING.height;

  if (consoleId === 'psp') {
    return {
      mappingWidth: W,
      mappingHeight: H,
      screens: [
        { id: 'main', label: 'Écran 16:9', frame: { x: 172, y: 26, width: 500, height: 284 } },
      ],
      items: [
        makePill('l', 'L', 'l', 16, 18, 124, 38, { edgePadding: 12 }),
        makePill('r', 'R', 'r', 704, 18, 124, 38, { edgePadding: 12 }),
        makeDpad('dpad', 26, 84, 112, 12),
        makeStick('stick-l', 'Stick', 'left', 42, 240, 82, 'psp'),
        makeFace('tri', '△', 'triangle', 736, 112, 50, 'triangle'),
        makeFace('cir', '○', 'circle', 782, 158, 50, 'circle'),
        makeFace('cro', '×', 'cross', 736, 204, 50, 'cross'),
        makeFace('squ', '□', 'square', 690, 158, 50, 'square'),
        makePill('quick-load', 'LOAD', 'quickLoad', 186, 342, 62, 28, { optional: true }),
        makePill('select', 'SELECT', 'select', 262, 342, 68, 28),
        makePill('menu', 'MENU', 'menu', 344, 342, 72, 28, {
          accent: true,
          required: true,
          menuIcon: 'text',
        }),
        makePill('ff', 'x2', 'toggleFastForward', 428, 342, 58, 28, { optional: true }),
        makePill('start', 'START', 'start', 500, 342, 68, 28),
        makePill('quick-save', 'SAVE', 'quickSave', 582, 342, 62, 28, { optional: true }),
      ],
      decos: [],
    };
  }

  if (consoleId === 'ps1') {
    return {
      mappingWidth: W,
      mappingHeight: H,
      screens: [
        { id: 'main', label: 'Écran 4:3', frame: { x: 218, y: 16, width: 408, height: 306 } },
      ],
      items: [
        makePill('l1', 'L1', 'l1', 14, 16, 82, 34),
        makePill('l2', 'L2', 'l2', 104, 16, 74, 34),
        makePill('r2', 'R2', 'r2', 666, 16, 74, 34),
        makePill('r1', 'R1', 'r1', 748, 16, 82, 34),
        makeDpad('dpad', 36, 76, 112, 12),
        makeStick('stick-l', 'Stick G', 'left', 58, 236, 76, 'ps1'),
        makeFace('tri', '△', 'triangle', 716, 74, 48, 'triangle'),
        makeFace('cir', '○', 'circle', 764, 118, 48, 'circle'),
        makeFace('cro', '×', 'cross', 716, 162, 48, 'cross'),
        makeFace('squ', '□', 'square', 668, 118, 48, 'square'),
        makeStick('stick-r', 'Stick D', 'right', 708, 236, 76, 'ps1'),
        makePill('quick-load', 'LOAD', 'quickLoad', 206, 354, 56, 24, { optional: true }),
        makePill('select', 'SEL', 'select', 270, 354, 54, 24),
        makePill('analog', 'ANALOG', 'toggleAnalog', 332, 354, 68, 24, { optional: true }),
        makePill('menu', 'MENU', 'menu', 408, 354, 60, 24, {
          accent: true,
          required: true,
          menuIcon: 'text',
        }),
        makePill('ff', 'x2', 'toggleFastForward', 476, 354, 44, 24, { optional: true }),
        makePill('start', 'STA', 'start', 528, 354, 54, 24),
        makePill('quick-save', 'SAVE', 'quickSave', 590, 354, 56, 24, { optional: true }),
      ],
      decos: [],
    };
  }

  if (consoleId === 'n64') {
    return {
      mappingWidth: W,
      mappingHeight: H,
      screens: [
        { id: 'main', label: 'Écran 4:3', frame: { x: 218, y: 16, width: 408, height: 306 } },
      ],
      items: [
        makePill('l', 'L', 'l', 16, 16, 120, 34),
        makePill('r', 'R', 'r', 708, 16, 120, 34),
        makeStick('stick-l', 'Stick 3D', 'left', 48, 76, 86, 'n64'),
        makeDpad('dpad', 38, 206, 104, 12),
        makeFace('z', 'Z', 'z', 756, 72, 44),
        makeFace('b', 'B', 'b', 694, 96, 48),
        makeFace('a', 'A', 'a', 756, 128, 52),
        makeFace('c-up', 'C▲', 'cUp', 724, 208, 38),
        makeFace('c-left', 'C◄', 'cLeft', 684, 244, 38),
        makeFace('c-right', 'C►', 'cRight', 764, 244, 38),
        makeFace('c-down', 'C▼', 'cDown', 724, 280, 38),
        makePill('quick-load', 'LOAD', 'quickLoad', 236, 354, 62, 24, { optional: true }),
        makePill('menu', 'MENU', 'menu', 310, 354, 68, 24, {
          accent: true,
          required: true,
          menuIcon: 'text',
        }),
        makePill('start', 'START', 'start', 390, 354, 68, 24, { accent: true }),
        makePill('ff', 'x2', 'toggleFastForward', 470, 354, 52, 24, { optional: true }),
        makePill('quick-save', 'SAVE', 'quickSave', 534, 354, 62, 24, { optional: true }),
      ],
      decos: [],
    };
  }

  if (consoleId === 'ds') {
    return {
      mappingWidth: W,
      mappingHeight: H,
      screens: [
        {
          id: 'top',
          label: 'Écran Haut',
          frame: { x: 162, y: 20, width: 320, height: 240 },
          inputFrame: { x: 0, y: 0, width: 256, height: 192 },
        },
        {
          id: 'bottom',
          label: 'Écran Tactile',
          frame: { x: 494, y: 72, width: 192, height: 144 },
          inputFrame: { x: 0, y: 192, width: 256, height: 192 },
        },
      ],
      items: [
        makePill('l', 'L', 'l', 16, 18, 114, 34),
        makePill('r', 'R', 'r', 714, 18, 114, 34),
        makeDpad('dpad', 22, 134, 114, 12),
        makeFace('x', 'X', 'x', 744, 108, 46),
        makeFace('a', 'A', 'a', 788, 150, 46),
        makeFace('b', 'B', 'b', 744, 192, 46),
        makeFace('y', 'Y', 'y', 700, 150, 46),
        makePill('quick-load', 'LOAD', 'quickLoad', 186, 336, 62, 28, { optional: true }),
        makePill('select', 'SELECT', 'select', 262, 336, 68, 28),
        makePill('menu', 'MENU', 'menu', 344, 336, 72, 28, {
          accent: true,
          required: true,
          menuIcon: 'text',
        }),
        makePill('ff', 'x2', 'toggleFastForward', 428, 336, 58, 28, { optional: true }),
        makePill('start', 'START', 'start', 500, 336, 68, 28),
        makePill('quick-save', 'SAVE', 'quickSave', 582, 336, 62, 28, { optional: true }),
      ],
      decos: [],
    };
  }

  if (consoleId === 'snes') {
    return {
      mappingWidth: W,
      mappingHeight: H,
      screens: [
        { id: 'main', label: 'Écran 4:3', frame: { x: 218, y: 16, width: 408, height: 306 } },
      ],
      items: [
        makePill('l', 'L', 'l', 18, 20, 124, 38),
        makePill('r', 'R', 'r', 702, 20, 124, 38),
        makeDpad('dpad', 34, 132, 124, 14),
        makeFace('x', 'X', 'x', 724, 112, 50),
        makeFace('a', 'A', 'a', 772, 158, 50),
        makeFace('b', 'B', 'b', 724, 204, 50),
        makeFace('y', 'Y', 'y', 676, 158, 50),
        makePill('quick-load', 'LOAD', 'quickLoad', 210, 352, 62, 26, { optional: true }),
        makePill('select', 'SELECT', 'select', 284, 352, 68, 26),
        makePill('menu', 'MENU', 'menu', 364, 352, 70, 26, {
          accent: true,
          required: true,
          menuIcon: 'text',
        }),
        makePill('ff', 'x2', 'toggleFastForward', 446, 352, 50, 26, { optional: true }),
        makePill('start', 'START', 'start', 508, 352, 68, 26),
        makePill('quick-save', 'SAVE', 'quickSave', 588, 352, 62, 26, { optional: true }),
      ],
      decos: [],
    };
  }

  if (consoleId === 'md') {
    return {
      mappingWidth: W,
      mappingHeight: H,
      screens: [
        { id: 'main', label: 'Écran 4:3', frame: { x: 218, y: 16, width: 408, height: 306 } },
      ],
      items: [
        makeDpad('dpad', 32, 128, 126, 14),
        makeFace('x', 'X', 'x', 666, 116, 46),
        makeFace('y', 'Y', 'y', 718, 102, 46),
        makeFace('z', 'Z', 'z', 770, 90, 46),
        makeFace('a', 'A', 'a', 666, 182, 48),
        makeFace('b', 'B', 'b', 720, 168, 48),
        makeFace('c', 'C', 'c', 774, 154, 48),
        makePill('quick-load', 'LOAD', 'quickLoad', 214, 352, 60, 26, { optional: true }),
        makePill('mode', 'MODE', 'mode', 286, 352, 64, 26, { optional: true }),
        makePill('menu', 'MENU', 'menu', 362, 352, 70, 26, {
          accent: true,
          required: true,
          menuIcon: 'text',
        }),
        makePill('ff', 'x2', 'toggleFastForward', 444, 352, 52, 26, { optional: true }),
        makePill('start', 'START', 'start', 508, 352, 64, 26),
        makePill('quick-save', 'SAVE', 'quickSave', 584, 352, 60, 26, { optional: true }),
      ],
      decos: [],
    };
  }

  if (consoleId === 'gba') {
    return {
      mappingWidth: W,
      mappingHeight: H,
      screens: [
        { id: 'main', label: 'Écran 3:2', frame: { x: 194, y: 18, width: 456, height: 304 } },
      ],
      items: [
        makePill('l', 'L', 'l', 18, 20, 124, 38),
        makePill('r', 'R', 'r', 702, 20, 124, 38),
        makeDpad('dpad', 30, 132, 126, 14),
        makeFace('b', 'B', 'b', 682, 182, 60),
        makeFace('a', 'A', 'a', 756, 138, 60),
        makePill('quick-load', 'LOAD', 'quickLoad', 210, 352, 62, 26, { optional: true }),
        makePill('select', 'SELECT', 'select', 284, 352, 68, 26),
        makePill('menu', 'MENU', 'menu', 364, 352, 70, 26, {
          accent: true,
          required: true,
          menuIcon: 'text',
        }),
        makePill('ff', 'x2', 'toggleFastForward', 446, 352, 50, 26, { optional: true }),
        makePill('start', 'START', 'start', 508, 352, 68, 26),
        makePill('quick-save', 'SAVE', 'quickSave', 588, 352, 62, 26, { optional: true }),
      ],
      decos: [],
    };
  }

  // GB / GBC / NES / GG Paysage
  const isGbLike = consoleId === 'gb' || consoleId === 'gbc';
  const screenW = isGbLike ? 344 : 408;
  const screenX = Math.round((W - screenW) / 2);
  const btn1 =
    consoleId === 'gg'
      ? { id: 'b1', label: '1', input: '1' }
      : { id: 'b', label: 'B', input: 'b' };
  const btn2 =
    consoleId === 'gg'
      ? { id: 'b2', label: '2', input: '2' }
      : { id: 'a', label: 'A', input: 'a' };

  const items: StudioControlItem[] = [
    makeDpad('dpad', 42, 126, 130, 14),
    makeFace(btn1.id, btn1.label, btn1.input, 676, 180, 62),
    makeFace(btn2.id, btn2.label, btn2.input, 752, 134, 62),
    makePill('quick-load', 'LOAD', 'quickLoad', 210, 352, 62, 26, { optional: true }),
    makePill('menu', 'MENU', 'menu', 364, 352, 70, 26, {
      accent: true,
      required: true,
      menuIcon: 'text',
    }),
    makePill('ff', 'x2', 'toggleFastForward', 446, 352, 50, 26, { optional: true }),
    makePill('quick-save', 'SAVE', 'quickSave', 588, 352, 62, 26, { optional: true }),
  ];
  if (consoleId !== 'gg') {
    items.push(makePill('select', 'SELECT', 'select', 284, 352, 68, 26));
    items.push(makePill('start', 'START', 'start', 508, 352, 68, 26));
  } else {
    items.push(makePill('start', 'START', 'start', 284, 352, 72, 26));
  }

  return {
    mappingWidth: W,
    mappingHeight: H,
    screens: [
      {
        id: 'main',
        label: isGbLike ? 'Écran 10:9' : 'Écran 4:3',
        frame: { x: screenX, y: 16, width: screenW, height: 306 },
      },
    ],
    items,
    decos: [],
  };
}

/** Applique un preset complet (palette + texture + style boutons + cadre + teintes A/B si définies). */
export function applyPresetToConfig(
  prev: StudioSkinConfig,
  preset: StudioPreset
): StudioSkinConfig {
  const applyFaceColors = (items: StudioControlItem[]): StudioControlItem[] =>
    items.map((it) => {
      if (it.kind !== 'face') return it;
      if (preset.faceBtnBg) {
        return {
          ...it,
          styleOverride: {
            ...it.styleOverride,
            bgColor: preset.faceBtnBg,
            borderColor: preset.faceBtnBorder ?? preset.btnBorder,
            inkColor: preset.faceBtnInk ?? preset.ink,
          },
        };
      }
      // Retire uniquement les overrides de couleur hérités d'un autre preset
      if (it.styleOverride) {
        const nextOv = { ...it.styleOverride };
        delete nextOv.bgColor;
        delete nextOv.borderColor;
        delete nextOv.inkColor;
        return {
          ...it,
          styleOverride: Object.keys(nextOv).length > 0 ? nextOv : undefined,
        };
      }
      return it;
    });

  return {
    ...prev,
    palette: {
      id: preset.id,
      name: preset.name,
      bgTop: preset.bgTop,
      bgMid: preset.bgMid,
      bgBot: preset.bgBot,
      useMidColor: preset.useMidColor,
      gradientAngle: preset.gradientAngle,
      bezel: preset.bezel,
      accent: preset.accent,
      btnBg: preset.btnBg,
      btnHi: preset.btnHi,
      btnBorder: preset.btnBorder,
      ink: preset.ink,
      muted: preset.muted,
      surfaceAlt: preset.surfaceAlt,
    },
    texture: preset.texture,
    buttonStyle: preset.buttonStyle,
    bezelStyle: preset.bezelStyle,
    portrait: { ...prev.portrait, items: applyFaceColors(prev.portrait.items) },
    landscape: { ...prev.landscape, items: applyFaceColors(prev.landscape.items) },
  };
}

export function createDefaultStudioConfig(
  consoleId: ConsoleId = 'psp',
  presetIndex = 0
): StudioSkinConfig {
  const spec = CONSOLES[consoleId];
  const preset = STUDIO_PRESETS[presetIndex] ?? STUDIO_PRESETS[0];
  const base: StudioSkinConfig = {
    schemaVersion: 2,
    name: `Mon Skin ${spec.shortName}`,
    author: '',
    description: '',
    consoleId,
    includePortrait: true,
    includeLandscape: true,
    designMode: 'generator',
    palette: {
      id: preset.id,
      name: preset.name,
      bgTop: preset.bgTop,
      bgMid: preset.bgMid,
      bgBot: preset.bgBot,
      useMidColor: preset.useMidColor,
      gradientAngle: preset.gradientAngle,
      bezel: preset.bezel,
      accent: preset.accent,
      btnBg: preset.btnBg,
      btnHi: preset.btnHi,
      btnBorder: preset.btnBorder,
      ink: preset.ink,
      muted: preset.muted,
      surfaceAlt: preset.surfaceAlt,
    },
    texture: preset.texture,
    buttonStyle: preset.buttonStyle,
    bezelStyle: preset.bezelStyle,
    bezelCaption: `SEROM · ${spec.shortName}`,
    translucentLandscape: false,
    syncStylesAcrossOrientations: true,
    cutoutCustomBg: true,
    drawControlsOverCustomBg: false,
    customPortraitDataUrl: null,
    customLandscapeDataUrl: null,
    customThumbstickDataUrl: null,
    derivedFrom: null,
    portrait: buildDefaultOrientationLayout(consoleId, 'portrait'),
    landscape: buildDefaultOrientationLayout(consoleId, 'landscape'),
  };
  return applyPresetToConfig(base, preset);
}

/**
 * Reconstruit une configuration Studio éditable à partir d'un `studio.json` extrait
 * d'un `.seromskin` (toujours en mode copie locale Remix avec traçabilité `derivedFrom`).
 */
export function hydrateStudioConfigFromRemix(
  rawStudio: Record<string, unknown> | null,
  fallbackMeta: {
    skinId: string;
    name: string;
    author: string;
    consoleId: ConsoleId;
    portraitDataUrl?: string | null;
    landscapeDataUrl?: string | null;
  }
): StudioSkinConfig {
  const base = createDefaultStudioConfig(fallbackMeta.consoleId);
  const derived: StudioDerivedFrom = {
    skinId: fallbackMeta.skinId,
    name: fallbackMeta.name,
    author: fallbackMeta.author || 'Communauté SéROM',
  };

  if (rawStudio && rawStudio.schemaVersion === 2 && rawStudio.consoleId === fallbackMeta.consoleId) {
    const merged: StudioSkinConfig = {
      ...base,
      ...(rawStudio as Partial<StudioSkinConfig>),
      schemaVersion: 2,
      consoleId: fallbackMeta.consoleId,
      name: `${String(rawStudio.name || fallbackMeta.name).replace(/\s*\(Remix\)$/i, '')} (Remix)`,
      author: '',
      derivedFrom: derived,
      palette: {
        ...base.palette,
        ...((rawStudio.palette ?? {}) as Partial<StudioPalette>),
      },
      portrait: {
        ...base.portrait,
        ...((rawStudio.portrait ?? {}) as Partial<StudioOrientationLayout>),
        decos: Array.isArray((rawStudio.portrait as StudioOrientationLayout | undefined)?.decos)
          ? (rawStudio.portrait as StudioOrientationLayout).decos
          : [],
      },
      landscape: {
        ...base.landscape,
        ...((rawStudio.landscape ?? {}) as Partial<StudioOrientationLayout>),
        decos: Array.isArray((rawStudio.landscape as StudioOrientationLayout | undefined)?.decos)
          ? (rawStudio.landscape as StudioOrientationLayout).decos
          : [],
      },
    };
    // Garantit que MENU reste toujours obligatoire et actif
    for (const ori of ['portrait', 'landscape'] as const) {
      merged[ori].items = merged[ori].items.map((it) =>
        it.id === 'menu' ? { ...it, enabled: true, required: true, optional: false } : it
      );
    }
    return merged;
  }

  // Fallback pour un skin tiers sans studio.json : ouvre ses visuels en mode Image perso éditable
  return {
    ...base,
    name: `${fallbackMeta.name.replace(/\s*\(Remix\)$/i, '')} (Remix)`,
    author: '',
    designMode: fallbackMeta.portraitDataUrl || fallbackMeta.landscapeDataUrl ? 'custom-image' : 'generator',
    customPortraitDataUrl: fallbackMeta.portraitDataUrl ?? null,
    customLandscapeDataUrl: fallbackMeta.landscapeDataUrl ?? null,
    derivedFrom: derived,
  };
}

// ============================================================================
// Rendu HTML5 Canvas haute précision (@2x) — Matériaux luxueux & découpe alpha
// ============================================================================

function hexToRgb(hex: string): [number, number, number] {
  const clean = (hex || '#18202c').replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  return [
    Number.parseInt(full.slice(0, 2), 16) || 0,
    Number.parseInt(full.slice(2, 4), 16) || 0,
    Number.parseInt(full.slice(4, 6), 16) || 0,
  ];
}

function hexToRgba(hex: string, alpha: number): string {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function mixHex(hexA: string, hexB: string, ratio: number): string {
  const [r1, g1, b1] = hexToRgb(hexA);
  const [r2, g2, b2] = hexToRgb(hexB);
  const r = Math.round(r1 + (r2 - r1) * ratio);
  const g = Math.round(g1 + (g2 - g1) * ratio);
  const b = Math.round(b1 + (b2 - b1) * ratio);
  return `rgb(${r}, ${g}, ${b})`;
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const rad = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

const IMAGE_CACHE = new Map<string, HTMLImageElement>();

function loadImage(src: string): Promise<HTMLImageElement> {
  const cached = IMAGE_CACHE.get(src);
  if (cached && cached.complete && cached.naturalWidth > 0) {
    return Promise.resolve(cached);
  }
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      if (IMAGE_CACHE.size > 40) IMAGE_CACHE.clear();
      IMAGE_CACHE.set(src, img);
      resolve(img);
    };
    img.onerror = () => reject(new Error('Image illisible'));
    img.src = src;
  });
}

function createAngledGradient(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  angleDeg: number
): CanvasGradient {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  const cx = w / 2;
  const cy = h / 2;
  const halfLen = Math.abs(Math.cos(rad)) * (w / 2) + Math.abs(Math.sin(rad)) * (h / 2);
  return ctx.createLinearGradient(
    cx - Math.cos(rad) * halfLen,
    cy - Math.sin(rad) * halfLen,
    cx + Math.cos(rad) * halfLen,
    cy + Math.sin(rad) * halfLen
  );
}

function drawSpeakerMatrix(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  cols: number,
  rows: number,
  spacing: number,
  dotR: number,
  color: string,
  circular = false
): void {
  ctx.fillStyle = color;
  const halfW = ((cols - 1) * spacing) / 2;
  const halfH = ((rows - 1) * spacing) / 2;
  const maxR = Math.max(halfW, halfH) + dotR;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const dx = c * spacing - halfW;
      const dy = r * spacing - halfH;
      if (circular && Math.hypot(dx, dy) > maxR * 0.92) continue;
      ctx.beginPath();
      ctx.arc(cx + dx, cy + dy, dotR, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawShellMaterial(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  scale: number,
  pal: StudioPalette,
  texture: StudioTexture,
  layout: StudioOrientationLayout,
  translucent: boolean
): void {
  const alpha = translucent ? 0.78 : 1;
  const grad = createAngledGradient(ctx, w, h, pal.gradientAngle ?? 145);
  grad.addColorStop(0, hexToRgba(pal.bgTop, alpha));
  if (pal.useMidColor && pal.bgMid) {
    grad.addColorStop(0.52, hexToRgba(pal.bgMid, alpha));
  }
  grad.addColorStop(1, hexToRgba(pal.bgBot, alpha));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  if (texture === 'crystal-ice') {
    // Polycarbonate glacé translucide : pistes géométriques argent/cuivre + réfraction prismatique cyan/violet
    const prism = ctx.createLinearGradient(0, 0, w, h);
    prism.addColorStop(0, hexToRgba('#ffffff', 0.28));
    prism.addColorStop(0.35, hexToRgba(pal.accent, 0.14));
    prism.addColorStop(0.7, hexToRgba(pal.surfaceAlt || '#c9b3ff', 0.18));
    prism.addColorStop(1, hexToRgba('#ffffff', 0.16));
    ctx.fillStyle = prism;
    ctx.fillRect(0, 0, w, h);

    // Pistes internes stylisées (géométriques 45°)
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const step = 30 * scale;
    for (let i = 0; i < 14; i++) {
      const sx = ((i * 73) % Math.max(1, Math.floor(w / step))) * step + 14 * scale;
      const sy = ((i * 47) % Math.max(1, Math.floor(h / step))) * step + 14 * scale;
      const len = (50 + (i % 4) * 32) * scale;
      const diag = (i % 2 === 0 ? 1 : -1) * 22 * scale;
      ctx.strokeStyle =
        i % 3 === 0 ? 'rgba(186, 134, 96, 0.26)' : 'rgba(255, 255, 255, 0.34)';
      ctx.lineWidth = (i % 3 === 0 ? 1.8 : 1.2) * scale;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx, sy + len * 0.55);
      ctx.lineTo(sx + diag, sy + len * 0.55 + Math.abs(diag));
      ctx.lineTo(sx + diag, sy + len);
      ctx.stroke();

      // Micro-vias métalliques
      ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
      ctx.beginPath();
      ctx.arc(sx, sy, 2.3 * scale, 0, Math.PI * 2);
      ctx.arc(sx + diag, sy + len, 2.3 * scale, 0, Math.PI * 2);
      ctx.fill();
    }

    // Nervures structurelles givrées + 4 micro-vis d'angle
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.lineWidth = 2.5 * scale;
    roundRectPath(ctx, 11 * scale, 11 * scale, w - 22 * scale, h - 22 * scale, 22 * scale);
    ctx.stroke();

    const corners = [
      [18 * scale, 18 * scale],
      [w - 18 * scale, 18 * scale],
      [18 * scale, h - 18 * scale],
      [w - 18 * scale, h - 18 * scale],
    ];
    for (const [cx, cy] of corners) {
      ctx.fillStyle = 'rgba(120, 140, 165, 0.45)';
      ctx.beginPath();
      ctx.arc(cx, cy, 4.5 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
      ctx.lineWidth = 1 * scale;
      ctx.stroke();
    }
    ctx.restore();
  } else if (texture === 'smoked-cyber') {
    // Verre fumé profond : panneaux internes sombres + fibres optiques cyan reliant l'écran aux contrôles
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.045)';
    ctx.lineWidth = 1.2 * scale;
    const tile = 68 * scale;
    for (let y = 10 * scale; y < h; y += tile) {
      for (let x = 10 * scale; x < w; x += tile) {
        roundRectPath(ctx, x, y, tile - 8 * scale, tile - 8 * scale, 10 * scale);
        ctx.stroke();
      }
    }

    // Fibres lumineuses subtiles reliant les sticks & côtés vers la bordure d'écran
    const mainScreen = layout.screens[0];
    if (mainScreen) {
      const sLeft = mainScreen.frame.x * scale;
      const sRight = (mainScreen.frame.x + mainScreen.frame.width) * scale;
      const sBottom = (mainScreen.frame.y + mainScreen.frame.height) * scale;
      const sMidY = (mainScreen.frame.y + mainScreen.frame.height * 0.52) * scale;
      const isLand = w > h;

      ctx.strokeStyle = hexToRgba(pal.accent, 0.34);
      ctx.shadowColor = hexToRgba(pal.accent, 0.65);
      ctx.shadowBlur = 7 * scale;
      ctx.lineWidth = 1.45 * scale;

      for (const it of layout.items) {
        if (!it.enabled || it.kind !== 'stick') continue;
        const ix = (it.frame.x + it.frame.width / 2) * scale;
        const iy = (it.frame.y + it.frame.height / 2) * scale;
        const isLeft = ix < w / 2;
        ctx.beginPath();
        ctx.moveTo(ix, iy);
        if (isLand) {
          const targetX = isLeft ? sLeft : sRight;
          const elbowX = isLeft ? Math.min(sLeft - 14 * scale, ix + 52 * scale) : Math.max(sRight + 14 * scale, ix - 52 * scale);
          ctx.lineTo(elbowX, iy);
          ctx.lineTo(targetX, sMidY + 34 * scale);
        } else {
          const innerX = isLeft ? w * 0.42 : w * 0.58;
          ctx.lineTo(innerX, iy - 42 * scale);
          ctx.lineTo(innerX, sBottom + 6 * scale);
        }
        ctx.stroke();
      }
      ctx.shadowBlur = 0;
    }

    // Reflet verre fumé diagonal subtil
    const sheen = ctx.createLinearGradient(0, 0, w * 0.65, h * 0.55);
    sheen.addColorStop(0, 'rgba(255, 255, 255, 0.08)');
    sheen.addColorStop(0.5, 'rgba(255, 255, 255, 0.01)');
    sheen.addColorStop(1, 'rgba(0, 0, 0, 0.16)');
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  } else if (texture === 'walnut-wood') {
    // Noyer satiné multi-couches (veines organiques fluides + cadre bronze anodisé + haut-parleurs laiton)
    ctx.save();
    const isLand = w > h;
    const strands = 95;
    for (let i = 0; i < strands; i++) {
      const t = i / strands;
      const basePos = (isLand ? h : w) * t;
      ctx.strokeStyle =
        i % 4 === 0
          ? 'rgba(18, 9, 4, 0.28)'
          : i % 3 === 0
            ? 'rgba(138, 92, 54, 0.16)'
            : 'rgba(32, 17, 9, 0.18)';
      ctx.lineWidth = (1.2 + (i % 3) * 1.1) * scale;
      ctx.beginPath();
      const segs = 18;
      for (let s = 0; s <= segs; s++) {
        const u = s / segs;
        const wave =
          Math.sin(u * Math.PI * 2.4 + i * 0.45) * 6 * scale +
          Math.cos(u * Math.PI * 5.2 + i * 0.9) * 2.5 * scale;
        const px = isLand ? u * w : basePos + wave;
        const py = isLand ? basePos + wave : u * h;
        if (s === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }

    // Cadre périmétrique bronze foncé + filet laiton brossé
    ctx.strokeStyle = '#1b130e';
    ctx.lineWidth = 10 * scale;
    roundRectPath(ctx, 5 * scale, 5 * scale, w - 10 * scale, h - 10 * scale, 22 * scale);
    ctx.stroke();
    ctx.strokeStyle = hexToRgba(pal.accent, 0.55);
    ctx.lineWidth = 1.6 * scale;
    roundRectPath(ctx, 10 * scale, 10 * scale, w - 20 * scale, h - 20 * scale, 18 * scale);
    ctx.stroke();

    // Perçages haut-parleurs circulaires laiton
    if (isLand) {
      drawSpeakerMatrix(ctx, 92 * scale, 84 * scale, 6, 6, 5.2 * scale, 1.4 * scale, 'rgba(12, 7, 4, 0.72)', true);
      drawSpeakerMatrix(ctx, w - 92 * scale, 84 * scale, 6, 6, 5.2 * scale, 1.4 * scale, 'rgba(12, 7, 4, 0.72)', true);
    } else {
      drawSpeakerMatrix(ctx, 74 * scale, 40 * scale, 5, 5, 4.8 * scale, 1.3 * scale, 'rgba(12, 7, 4, 0.72)', true);
      drawSpeakerMatrix(ctx, w - 74 * scale, 40 * scale, 5, 5, 4.8 * scale, 1.3 * scale, 'rgba(12, 7, 4, 0.72)', true);
    }
    ctx.restore();
  } else if (texture === 'ceramic-dual') {
    // Céramique scandinave bi-ton soyeuse : îlots crème doux autour des contrôles + points haut-parleurs
    ctx.save();
    const cream = pal.surfaceAlt || '#f6f1e4';
    const isLand = w > h;
    ctx.fillStyle = hexToRgba(cream, 0.94);
    ctx.shadowColor = 'rgba(20, 48, 42, 0.14)';
    ctx.shadowBlur = 12 * scale;

    if (isLand) {
      // Ailes gauche & droite galbées crème (englobent parfaitement D-pad & boutons A/B)
      roundRectPath(ctx, 12 * scale, 52 * scale, 194 * scale, h - 104 * scale, 38 * scale);
      ctx.fill();
      roundRectPath(ctx, w - 206 * scale, 52 * scale, 194 * scale, h - 104 * scale, 38 * scale);
      ctx.fill();
    } else {
      // Plastron bas crème élégant sous la barre d'actions
      const panelTop = Math.round(h * 0.56);
      roundRectPath(ctx, 14 * scale, panelTop, w - 28 * scale, h - panelTop - 16 * scale, 34 * scale);
      ctx.fill();
    }
    ctx.shadowBlur = 0;

    // Liseré subtil + micro-perforations haut-parleurs (hors zones de boutons)
    const spColor = 'rgba(32, 54, 48, 0.36)';
    if (isLand) {
      drawSpeakerMatrix(ctx, 108 * scale, 28 * scale, 6, 3, 5.2 * scale, 1.4 * scale, spColor);
      drawSpeakerMatrix(ctx, w - 108 * scale, 28 * scale, 6, 3, 5.2 * scale, 1.4 * scale, spColor);
    } else {
      drawSpeakerMatrix(ctx, 84 * scale, 34 * scale, 6, 3, 5.2 * scale, 1.4 * scale, spColor);
      drawSpeakerMatrix(ctx, w - 84 * scale, 34 * scale, 6, 3, 5.2 * scale, 1.4 * scale, spColor);
    }

    // Doux éclat céramique en haut
    const softTop = ctx.createLinearGradient(0, 0, 0, h * 0.25);
    softTop.addColorStop(0, 'rgba(255, 255, 255, 0.25)');
    softTop.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = softTop;
    ctx.fillRect(0, 0, w, h * 0.25);
    ctx.restore();
  } else if (texture === 'carbon') {
    // Fibre de carbone diagonale tressée
    ctx.save();
    const cell = 10 * scale;
    for (let y = 0; y < h; y += cell) {
      for (let x = 0; x < w; x += cell) {
        const alt = ((Math.floor(x / cell) + Math.floor(y / cell)) & 1) === 0;
        ctx.fillStyle = alt ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.16)';
        ctx.fillRect(x, y, cell, cell * 0.5);
        ctx.fillStyle = alt ? 'rgba(0,0,0,0.14)' : 'rgba(255,255,255,0.025)';
        ctx.fillRect(x, y + cell * 0.5, cell, cell * 0.5);
      }
    }
    ctx.restore();
  } else if (texture === 'brushed-metal') {
    // Métal brossé horizontal haute finesse
    ctx.save();
    for (let y = 0; y < h; y += 2.2 * scale) {
      const lum = (Math.sin(y * 0.37) + Math.cos(y * 0.89)) * 0.5;
      ctx.fillStyle =
        lum > 0
          ? `rgba(255, 255, 255, ${(0.015 + lum * 0.03).toFixed(3)})`
          : `rgba(0, 0, 0, ${(0.015 - lum * 0.035).toFixed(3)})`;
      ctx.fillRect(0, y, w, 1.4 * scale);
    }
    const metalSheen = ctx.createLinearGradient(0, 0, w, h * 0.8);
    metalSheen.addColorStop(0, 'rgba(255, 255, 255, 0.09)');
    metalSheen.addColorStop(0.45, 'rgba(255, 255, 255, 0)');
    metalSheen.addColorStop(0.55, 'rgba(255, 255, 255, 0.07)');
    metalSheen.addColorStop(1, 'rgba(0, 0, 0, 0.14)');
    ctx.fillStyle = metalSheen;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  } else if (texture === 'grid') {
    ctx.save();
    ctx.strokeStyle = hexToRgba(pal.accent, 0.1);
    ctx.lineWidth = Math.max(1, 0.65 * scale);
    const step = 18 * scale;
    ctx.beginPath();
    for (let x = step; x < w; x += step) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
    }
    for (let y = step; y < h; y += step) {
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
    }
    ctx.stroke();
    ctx.restore();
  }

  // Liseré interne satiné discret (sauf noyer qui a déjà son propre cadre bronze/laiton)
  if (texture !== 'walnut-wood') {
    roundRectPath(ctx, 4 * scale, 4 * scale, w - 8 * scale, h - 8 * scale, 22 * scale);
    ctx.strokeStyle = hexToRgba(pal.accent, texture === 'smoked-cyber' ? 0.45 : 0.24);
    ctx.lineWidth = 1.6 * scale;
    ctx.stroke();
  }
}

function drawScreenBezel(
  ctx: CanvasRenderingContext2D,
  sc: StudioScreenSlot,
  scale: number,
  pal: StudioPalette,
  bezelStyle: StudioBezelStyle,
  caption: string
): void {
  const sx = sc.frame.x * scale;
  const sy = sc.frame.y * scale;
  const sw = sc.frame.width * scale;
  const sh = sc.frame.height * scale;

  if (bezelStyle === 'borderless') {
    roundRectPath(ctx, sx - 2 * scale, sy - 2 * scale, sw + 4 * scale, sh + 4 * scale, 7 * scale);
    ctx.strokeStyle = hexToRgba(pal.accent, 0.5);
    ctx.lineWidth = 1.4 * scale;
    ctx.stroke();
    return;
  }

  const pad = (bezelStyle === 'metallic' ? 11 : 10) * scale;
  const capSpace = caption ? 13 * scale : 0;
  const bx = sx - pad;
  const by = sy - pad;
  const bw = sw + pad * 2;
  const bh = sh + pad * 2 + capSpace;

  ctx.save();
  roundRectPath(ctx, bx, by, bw, bh, 15 * scale);
  ctx.fillStyle = hexToRgba(pal.bezel, 0.96);
  ctx.fill();

  if (bezelStyle === 'neon') {
    ctx.shadowColor = hexToRgba(pal.accent, 0.85);
    ctx.shadowBlur = 12 * scale;
    ctx.strokeStyle = pal.accent;
    ctx.lineWidth = 2.2 * scale;
    ctx.stroke();
    ctx.shadowBlur = 0;
  } else if (bezelStyle === 'metallic') {
    const metalGrad = ctx.createLinearGradient(bx, by, bx + bw, by + bh);
    metalGrad.addColorStop(0, mixHex(pal.accent, '#ffffff', 0.42));
    metalGrad.addColorStop(0.45, pal.accent);
    metalGrad.addColorStop(0.75, mixHex(pal.accent, '#000000', 0.35));
    metalGrad.addColorStop(1, mixHex(pal.accent, '#ffffff', 0.25));
    ctx.strokeStyle = metalGrad;
    ctx.lineWidth = 3.2 * scale;
    ctx.stroke();
  } else {
    ctx.strokeStyle = hexToRgba(pal.accent, 0.42);
    ctx.lineWidth = 1.8 * scale;
    ctx.stroke();
  }

  if (caption) {
    ctx.fillStyle = hexToRgba(pal.muted, 0.86);
    ctx.font = `700 ${7.5 * scale}px "Space Grotesk", "Segoe UI", system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(caption.toUpperCase(), sx + sw / 2, sy + sh + 11.5 * scale);
  }
  ctx.restore();
}

function drawMenuVectorIcon(
  ctx: CanvasRenderingContext2D,
  icon: StudioMenuIcon,
  cx: number,
  cy: number,
  h: number,
  color: string,
  scale: number
): void {
  const s = Math.min(h * 0.3, 9.5 * scale);
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(1.6, 1.9 * scale);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (icon === 'burger') {
    const w = s * 1.15;
    for (const dy of [-s * 0.62, 0, s * 0.62]) {
      ctx.beginPath();
      ctx.moveTo(cx - w, cy + dy);
      ctx.lineTo(cx + w, cy + dy);
      ctx.stroke();
    }
  } else if (icon === 'pause') {
    const barW = s * 0.42;
    const barH = s * 1.3;
    ctx.fillRect(cx - s * 0.62, cy - barH / 2, barW, barH);
    ctx.fillRect(cx + s * 0.2, cy - barH / 2, barW, barH);
  } else if (icon === 'home') {
    ctx.beginPath();
    ctx.moveTo(cx, cy - s * 0.85);
    ctx.lineTo(cx + s * 0.95, cy - s * 0.05);
    ctx.lineTo(cx + s * 0.68, cy - s * 0.05);
    ctx.lineTo(cx + s * 0.68, cy + s * 0.78);
    ctx.lineTo(cx - s * 0.68, cy + s * 0.78);
    ctx.lineTo(cx - s * 0.68, cy - s * 0.05);
    ctx.lineTo(cx - s * 0.95, cy - s * 0.05);
    ctx.closePath();
    ctx.stroke();
  } else if (icon === 'gear') {
    ctx.beginPath();
    ctx.arc(cx, cy, s * 0.45, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * s * 0.58, cy + Math.sin(a) * s * 0.58);
      ctx.lineTo(cx + Math.cos(a) * s * 0.92, cy + Math.sin(a) * s * 0.92);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawControlItem(
  ctx: CanvasRenderingContext2D,
  item: StudioControlItem,
  scale: number,
  pal: StudioPalette,
  buttonStyle: StudioButtonStyle,
  drawStickKnob: boolean,
  customStickImg: HTMLImageElement | null,
  customBtnImg: HTMLImageElement | null
): void {
  const x = item.frame.x * scale;
  const y = item.frame.y * scale;
  const w = item.frame.width * scale;
  const h = item.frame.height * scale;

  const ov = item.styleOverride;
  const opacity = ov?.opacity !== undefined ? Math.max(0.08, Math.min(1, ov.opacity)) : 1;
  const bg = ov?.bgColor || pal.btnBg;
  const hi = ov?.bgColor ? mixHex(ov.bgColor, '#ffffff', 0.24) : pal.btnHi;
  const border = ov?.borderColor || (item.accent ? pal.accent : pal.btnBorder);
  const ink = ov?.inkColor || (item.accent ? pal.accent : pal.ink);

  ctx.save();
  ctx.globalAlpha = opacity;

  // Image personnalisée remplaçant ce bouton (hors stick dont le chapeau est séparé à l'export)
  if (customBtnImg && item.kind !== 'stick') {
    ctx.drawImage(customBtnImg, x, y, w, h);
    ctx.restore();
    return;
  }

  if (item.kind === 'dpad') {
    // Puits circulaire sculpté
    ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
    ctx.beginPath();
    ctx.ellipse(x + w / 2, y + h / 2, w / 2 + 5 * scale, h / 2 + 5 * scale, 0, 0, Math.PI * 2);
    ctx.fill();

    const armW = w * 0.34;
    const armH = h * 0.34;
    const offX = (w - armW) / 2;
    const offY = (h - armH) / 2;

    if (buttonStyle === 'tactile-3d') {
      ctx.shadowColor = 'rgba(0, 0, 0, 0.38)';
      ctx.shadowBlur = 7 * scale;
      ctx.shadowOffsetY = 2.5 * scale;
    } else if (buttonStyle === 'neon') {
      ctx.shadowColor = hexToRgba(border, 0.75);
      ctx.shadowBlur = 10 * scale;
    }

    const dGrad = ctx.createLinearGradient(x, y, x + w, y + h);
    if (buttonStyle === 'glass') {
      dGrad.addColorStop(0, hexToRgba(hi, 0.56));
      dGrad.addColorStop(1, hexToRgba(bg, 0.36));
    } else if (buttonStyle === 'neon') {
      dGrad.addColorStop(0, hexToRgba(bg, 0.45));
      dGrad.addColorStop(1, hexToRgba(bg, 0.65));
    } else if (buttonStyle === 'flat') {
      dGrad.addColorStop(0, bg);
      dGrad.addColorStop(1, bg);
    } else {
      dGrad.addColorStop(0, hi);
      dGrad.addColorStop(1, bg);
    }
    ctx.fillStyle = dGrad;
    ctx.strokeStyle = hexToRgba(border, buttonStyle === 'glass' ? 0.75 : 0.9);
    ctx.lineWidth = (buttonStyle === 'neon' ? 2 : 1.5) * scale;

    roundRectPath(ctx, x + offX, y, armW, h, 8 * scale);
    ctx.fill();
    ctx.stroke();
    roundRectPath(ctx, x, y + offY, w, armH, 8 * scale);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;

    // Centre creusé
    ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
    ctx.beginPath();
    ctx.arc(x + w / 2, y + h / 2, Math.min(w, h) * 0.11, 0, Math.PI * 2);
    ctx.fill();

    // 4 flèches directionnelles
    const cx = x + w / 2;
    const cy = y + h / 2;
    const d = Math.min(w, h) * 0.34;
    const ts = 4.6 * scale;
    ctx.fillStyle = hexToRgba(ink, 0.72);
    const drawTri = (pts: [number, number][]) => {
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      ctx.lineTo(pts[1][0], pts[1][1]);
      ctx.lineTo(pts[2][0], pts[2][1]);
      ctx.closePath();
      ctx.fill();
    };
    drawTri([[cx, cy - d - ts], [cx - ts, cy - d + ts], [cx + ts, cy - d + ts]]);
    drawTri([[cx, cy + d + ts], [cx - ts, cy + d - ts], [cx + ts, cy + d - ts]]);
    drawTri([[cx - d - ts, cy], [cx - d + ts, cy - ts], [cx - d + ts, cy + ts]]);
    drawTri([[cx + d + ts, cy], [cx + d - ts, cy - ts], [cx + d - ts, cy + ts]]);
    ctx.restore();
    return;
  }

  if (item.kind === 'stick') {
    const pad = 7 * scale;
    ctx.fillStyle =
      buttonStyle === 'glass' ? 'rgba(255, 255, 255, 0.14)' : 'rgba(5, 8, 12, 0.56)';
    ctx.beginPath();
    ctx.ellipse(x + w / 2, y + h / 2, w / 2 + pad, h / 2 + pad, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.shadowColor = hexToRgba(pal.accent, 0.7);
    ctx.shadowBlur = buttonStyle === 'neon' || buttonStyle === 'glass' ? 10 * scale : 0;
    ctx.strokeStyle = hexToRgba(ov?.borderColor || pal.accent, 0.78);
    ctx.lineWidth = 2.2 * scale;
    ctx.stroke();
    ctx.shadowBlur = 0;

    if (drawStickKnob) {
      const stickImg = customBtnImg || customStickImg;
      if (stickImg) {
        ctx.drawImage(stickImg, x, y, w, h);
      } else {
        const g = ctx.createLinearGradient(x, y, x + w, y + h);
        g.addColorStop(0, buttonStyle === 'glass' ? hexToRgba(hi, 0.72) : hi);
        g.addColorStop(1, buttonStyle === 'glass' ? hexToRgba(bg, 0.5) : bg);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(x + w / 2, y + h / 2, w * 0.44, h * 0.44, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = hexToRgba(ov?.borderColor || pal.accent, 0.85);
        ctx.lineWidth = 1.9 * scale;
        ctx.stroke();

        ctx.strokeStyle = hexToRgba(ink, 0.34);
        ctx.lineWidth = 1.2 * scale;
        ctx.beginPath();
        ctx.ellipse(x + w / 2, y + h / 2, w * 0.25, h * 0.25, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.restore();
    return;
  }

  if (item.kind === 'face') {
    const shape = ov?.shape ?? 'auto';
    const traceShape = () => {
      if (shape === 'squircle') {
        roundRectPath(ctx, x, y, w, h, Math.min(w, h) * 0.28);
      } else {
        ctx.beginPath();
        ctx.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
      }
    };

    if (buttonStyle === 'tactile-3d') {
      ctx.shadowColor = 'rgba(0, 0, 0, 0.42)';
      ctx.shadowBlur = 8 * scale;
      ctx.shadowOffsetY = 3 * scale;
    } else if (buttonStyle === 'neon') {
      ctx.shadowColor = hexToRgba(border, 0.8);
      ctx.shadowBlur = 11 * scale;
    }

    const grad = ctx.createLinearGradient(x, y, x + w, y + h);
    if (buttonStyle === 'glass') {
      grad.addColorStop(0, hexToRgba(hi, 0.58));
      grad.addColorStop(1, hexToRgba(bg, 0.3));
    } else if (buttonStyle === 'neon') {
      grad.addColorStop(0, hexToRgba(bg, 0.42));
      grad.addColorStop(1, hexToRgba(bg, 0.68));
    } else if (buttonStyle === 'flat') {
      grad.addColorStop(0, bg);
      grad.addColorStop(1, bg);
    } else {
      grad.addColorStop(0, hi);
      grad.addColorStop(1, bg);
    }
    traceShape();
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;

    // Reflet spéculaire supérieur sur Tactile 3D & Verre
    if (buttonStyle === 'tactile-3d' || buttonStyle === 'glass') {
      ctx.save();
      traceShape();
      ctx.clip();
      const gloss = ctx.createLinearGradient(x, y, x, y + h * 0.55);
      gloss.addColorStop(0, buttonStyle === 'glass' ? 'rgba(255,255,255,0.45)' : 'rgba(255,255,255,0.22)');
      gloss.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = gloss;
      ctx.fillRect(x, y, w, h * 0.55);
      ctx.restore();
    }

    traceShape();
    ctx.strokeStyle = hexToRgba(border, buttonStyle === 'neon' ? 0.96 : 0.85);
    ctx.lineWidth = (buttonStyle === 'neon' ? 2.1 : 1.7) * scale;
    ctx.stroke();

    const cx = x + w / 2;
    const cy = y + h / 2;
    const r = Math.min(w, h) * 0.24;

    if (item.glyph) {
      ctx.strokeStyle = hexToRgba(ink, 0.95);
      ctx.lineWidth = 2.2 * scale;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      if (item.glyph === 'triangle') {
        ctx.beginPath();
        ctx.moveTo(cx, cy - r);
        ctx.lineTo(cx + r * 0.95, cy + r * 0.8);
        ctx.lineTo(cx - r * 0.95, cy + r * 0.8);
        ctx.closePath();
        ctx.stroke();
      } else if (item.glyph === 'circle') {
        ctx.beginPath();
        ctx.arc(cx, cy, r * 0.88, 0, Math.PI * 2);
        ctx.stroke();
      } else if (item.glyph === 'cross') {
        const k = r * 0.78;
        ctx.beginPath();
        ctx.moveTo(cx - k, cy - k);
        ctx.lineTo(cx + k, cy + k);
        ctx.moveTo(cx + k, cy - k);
        ctx.lineTo(cx - k, cy + k);
        ctx.stroke();
      } else if (item.glyph === 'square') {
        const k = r * 0.78;
        ctx.strokeRect(cx - k, cy - k, k * 2, k * 2);
      }
    } else {
      const fontSize = Math.max(10 * scale, Math.min(w, h) * 0.42);
      ctx.fillStyle = ink;
      ctx.font = `700 ${fontSize}px "Space Grotesk", "Segoe UI", system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(item.label, cx, cy + 0.5 * scale);
    }
    ctx.restore();
    return;
  }

  // Boutons pilules / gâchettes / MENU / START / SELECT
  const shape = ov?.shape ?? 'auto';
  const rad =
    shape === 'squircle'
      ? 7 * scale
      : shape === 'round'
        ? Math.min(w, h) / 2
        : Math.min(h / 2, 12 * scale);

  if (buttonStyle === 'tactile-3d') {
    ctx.shadowColor = 'rgba(0, 0, 0, 0.34)';
    ctx.shadowBlur = 5 * scale;
    ctx.shadowOffsetY = 2 * scale;
  } else if (buttonStyle === 'neon') {
    ctx.shadowColor = hexToRgba(border, 0.75);
    ctx.shadowBlur = 8 * scale;
  }

  roundRectPath(ctx, x, y, w, h, rad);
  if (buttonStyle === 'glass') {
    const g = ctx.createLinearGradient(x, y, x, y + h);
    g.addColorStop(0, hexToRgba(hi, 0.5));
    g.addColorStop(1, hexToRgba(bg, 0.28));
    ctx.fillStyle = g;
  } else if (buttonStyle === 'neon') {
    ctx.fillStyle = hexToRgba(bg, 0.52);
  } else if (item.accent && !ov?.bgColor) {
    ctx.fillStyle = hexToRgba(pal.accent, 0.18);
  } else {
    const g = ctx.createLinearGradient(x, y, x, y + h);
    g.addColorStop(0, buttonStyle === 'flat' ? bg : hi);
    g.addColorStop(1, bg);
    ctx.fillStyle = g;
  }
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;

  ctx.strokeStyle = hexToRgba(border, buttonStyle === 'neon' ? 0.94 : 0.82);
  ctx.lineWidth = (buttonStyle === 'neon' ? 1.8 : 1.45) * scale;
  ctx.stroke();

  if (item.id === 'menu' && item.menuIcon && item.menuIcon !== 'text') {
    drawMenuVectorIcon(ctx, item.menuIcon, x + w / 2, y + h / 2, h, ink, scale);
  } else {
    const fontSize = Math.max(8 * scale, Math.min(12.5 * scale, h * 0.44));
    ctx.fillStyle = ink;
    ctx.font = `700 ${fontSize}px "Space Grotesk", "Segoe UI", system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(item.label, x + w / 2, y + h / 2 + 0.5 * scale);
  }
  ctx.restore();
}

/**
 * Dessine un skin sur un `<canvas>` :
 * - `forExport = true` : laisse les zones écran 100 % transparentes (alpha = 0)
 *   et ne dessine pas les chapeaux de sticks (exportés dans `thumbstick.png`).
 * - `forExport = false` : aperçu Studio / `preview.png` avec simulation d'écran rétro.
 */
export async function renderSkinLayoutToCanvas(
  canvas: HTMLCanvasElement,
  config: StudioSkinConfig,
  orientation: OrientationMode,
  options: { scale: number; forExport: boolean; hideScreenLabel?: boolean }
): Promise<void> {
  const layout = orientation === 'portrait' ? config.portrait : config.landscape;
  const s = options.scale;
  const W = Math.round(layout.mappingWidth * s);
  const H = Math.round(layout.mappingHeight * s);
  if (canvas.width !== W) canvas.width = W;
  if (canvas.height !== H) canvas.height = H;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.clearRect(0, 0, W, H);

  const pal = config.palette;
  const customBgUrl =
    orientation === 'portrait'
      ? config.customPortraitDataUrl
      : config.customLandscapeDataUrl;
  const useCustomBg = config.designMode === 'custom-image' && Boolean(customBgUrl);

  let customBgImg: HTMLImageElement | null = null;
  if (useCustomBg && customBgUrl) {
    try {
      customBgImg = await loadImage(customBgUrl);
    } catch {
      customBgImg = null;
    }
  }

  let customStickImg: HTMLImageElement | null = null;
  if (!options.forExport && config.customThumbstickDataUrl) {
    try {
      customStickImg = await loadImage(config.customThumbstickDataUrl);
    } catch {
      customStickImg = null;
    }
  }

  // Préchargement des images personnalisées de boutons & stickers
  const customItemImgs = new Map<string, HTMLImageElement>();
  const decoImgs = new Map<string, HTMLImageElement>();
  await Promise.all([
    ...layout.items.map(async (it) => {
      if (it.enabled && it.customImageDataUrl) {
        try {
          customItemImgs.set(it.id, await loadImage(it.customImageDataUrl));
        } catch {
          // Ignorer
        }
      }
    }),
    ...(layout.decos ?? []).map(async (deco) => {
      if (deco.kind === 'sticker' && deco.imageDataUrl) {
        try {
          decoImgs.set(deco.id, await loadImage(deco.imageDataUrl));
        } catch {
          // Ignorer
        }
      }
    }),
  ]);

  // 1. Fond de coque (image perso ou matériau procédural de luxe)
  if (customBgImg) {
    const imgRatio = customBgImg.width / Math.max(1, customBgImg.height);
    const boxRatio = W / Math.max(1, H);
    let drawW = W;
    let drawH = H;
    let drawX = 0;
    let drawY = 0;
    if (imgRatio > boxRatio) {
      drawH = H;
      drawW = H * imgRatio;
      drawX = (W - drawW) / 2;
    } else {
      drawW = W;
      drawH = W / imgRatio;
      drawY = (H - drawH) / 2;
    }
    ctx.drawImage(customBgImg, drawX, drawY, drawW, drawH);
  } else {
    drawShellMaterial(
      ctx,
      W,
      H,
      s,
      pal,
      config.texture,
      layout,
      orientation === 'landscape' && config.translucentLandscape
    );
  }

  // 2. Calques décoratifs libres (textes & stickers) placés sous les boutons mais sur la coque
  for (const deco of layout.decos ?? []) {
    const dx = deco.frame.x * s;
    const dy = deco.frame.y * s;
    const dw = deco.frame.width * s;
    const dh = deco.frame.height * s;
    ctx.save();
    ctx.globalAlpha = deco.opacity ?? 0.92;
    if (deco.kind === 'sticker') {
      const img = decoImgs.get(deco.id);
      if (img) ctx.drawImage(img, dx, dy, dw, dh);
    } else if (deco.text) {
      const fs = Math.max(9 * s, (deco.fontSize ?? 14) * s);
      ctx.fillStyle = deco.color || pal.accent;
      ctx.font = `700 ${fs}px "Space Grotesk", "Segoe UI", system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(deco.text, dx + dw / 2, dy + dh / 2);
    }
    ctx.restore();
  }

  // 3. Cadres d'écran (en mode générateur)
  if (!customBgImg) {
    for (let i = 0; i < layout.screens.length; i++) {
      const sc = layout.screens[i];
      const cap = i === layout.screens.length - 1 ? config.bezelCaption.trim() : '';
      drawScreenBezel(ctx, sc, s, pal, config.bezelStyle, cap);
    }
  }

  // 4. Découpe alpha transparente exacte (ou écran rétro simulé en aperçu Studio)
  const shouldCutout = !customBgImg || config.cutoutCustomBg;
  if (shouldCutout) {
    for (const sc of layout.screens) {
      const sx = sc.frame.x * s;
      const sy = sc.frame.y * s;
      const sw = sc.frame.width * s;
      const sh = sc.frame.height * s;
      if (options.forExport) {
        ctx.save();
        ctx.globalCompositeOperation = 'destination-out';
        roundRectPath(ctx, sx, sy, sw, sh, 5 * s);
        ctx.fillStyle = '#000';
        ctx.fill();
        ctx.restore();
      } else {
        ctx.save();
        roundRectPath(ctx, sx, sy, sw, sh, 5 * s);
        ctx.clip();
        const sg = ctx.createLinearGradient(sx, sy, sx, sy + sh);
        sg.addColorStop(0, '#0d192b');
        sg.addColorStop(1, '#070e19');
        ctx.fillStyle = sg;
        ctx.fillRect(sx, sy, sw, sh);

        // Reflet vitre subtil + grille horizon minimaliste
        const glassSheen = ctx.createLinearGradient(sx, sy, sx + sw * 0.7, sy + sh * 0.65);
        glassSheen.addColorStop(0, 'rgba(255, 255, 255, 0.08)');
        glassSheen.addColorStop(0.45, 'rgba(255, 255, 255, 0.01)');
        glassSheen.addColorStop(0.46, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = glassSheen;
        ctx.fillRect(sx, sy, sw, sh);

        ctx.strokeStyle = hexToRgba(pal.accent, 0.22);
        ctx.lineWidth = Math.max(1, 0.8 * s);
        const hy = sy + sh * 0.64;
        ctx.beginPath();
        ctx.moveTo(sx, hy);
        ctx.lineTo(sx + sw, hy);
        ctx.moveTo(sx, sy + sh * 0.8);
        ctx.lineTo(sx + sw, sy + sh * 0.8);
        ctx.moveTo(sx + sw * 0.5, hy);
        ctx.lineTo(sx + sw * 0.12, sy + sh);
        ctx.moveTo(sx + sw * 0.5, hy);
        ctx.lineTo(sx + sw * 0.88, sy + sh);
        ctx.stroke();

        if (!options.hideScreenLabel) {
          ctx.fillStyle = hexToRgba(pal.accent, 0.72);
          ctx.font = `700 ${8.5 * s}px "Space Grotesk", "Segoe UI", system-ui, sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(sc.label.toUpperCase(), sx + sw / 2, sy + sh * 0.36);
        }
        ctx.restore();
      }
    }
  }

  // 5. Boutons & sticks (toujours dessinés en mode générateur, optionnels sur image perso)
  const shouldDrawControls = !customBgImg || config.drawControlsOverCustomBg;
  if (shouldDrawControls) {
    for (const item of layout.items) {
      if (!item.enabled) continue;
      drawControlItem(
        ctx,
        item,
        s,
        pal,
        config.buttonStyle,
        !options.forExport,
        customStickImg,
        customItemImgs.get(item.id) ?? null
      );
    }
  }
}

async function canvasToPngUint8(canvas: HTMLCanvasElement): Promise<Uint8Array> {
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('Export PNG impossible'))),
      'image/png'
    );
  });
  return new Uint8Array(await blob.arrayBuffer());
}

async function renderThumbstickPngBytes(
  config: StudioSkinConfig
): Promise<Uint8Array> {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D indisponible');

  const customUrl =
    config.customThumbstickDataUrl ||
    config.portrait.items.find((i) => i.kind === 'stick' && i.customImageDataUrl)
      ?.customImageDataUrl ||
    null;

  if (customUrl) {
    const img = await loadImage(customUrl);
    ctx.drawImage(img, 0, 0, 256, 256);
    return canvasToPngUint8(canvas);
  }

  const pal = config.palette;
  const isGlass = config.buttonStyle === 'glass';
  const grad = ctx.createLinearGradient(12, 12, 244, 244);
  grad.addColorStop(0, isGlass ? hexToRgba(pal.btnHi, 0.72) : pal.btnHi);
  grad.addColorStop(1, isGlass ? hexToRgba(pal.btnBg, 0.45) : pal.btnBg);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(128, 128, 114, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = hexToRgba(pal.accent, 0.84);
  ctx.lineWidth = 6;
  ctx.stroke();

  ctx.fillStyle = isGlass ? 'rgba(255, 255, 255, 0.16)' : 'rgba(0, 0, 0, 0.3)';
  ctx.beginPath();
  ctx.arc(128, 128, 76, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = hexToRgba(pal.ink, 0.34);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(128, 128, 76, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(128, 128, 44, 0, Math.PI * 2);
  ctx.stroke();

  return canvasToPngUint8(canvas);
}

async function buildPreviewShowcasePng(config: StudioSkinConfig): Promise<Blob> {
  const W = 1200;
  const H = 675;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D indisponible');

  const pal = config.palette;
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#0a0f18');
  bg.addColorStop(1, '#151f2e');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Halo ambiant doux dans la teinte du skin
  const glow = ctx.createRadialGradient(W * 0.65, H * 0.3, 20, W * 0.65, H * 0.3, 520);
  glow.addColorStop(0, hexToRgba(pal.accent, 0.14));
  glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  const spec = CONSOLES[config.consoleId];
  const oriText =
    config.includePortrait && config.includeLandscape
      ? 'Portrait & Landscape'
      : config.includePortrait
        ? 'Portrait'
        : 'Landscape';

  if (config.includePortrait && config.includeLandscape) {
    const pCan = document.createElement('canvas');
    await renderSkinLayoutToCanvas(pCan, config, 'portrait', {
      scale: 1.6,
      forExport: false,
      hideScreenLabel: true,
    });
    const lCan = document.createElement('canvas');
    await renderSkinLayoutToCanvas(lCan, config, 'landscape', {
      scale: 1.6,
      forExport: false,
      hideScreenLabel: true,
    });

    const pH = 540;
    const pW = Math.round(pH * (pCan.width / pCan.height));
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
    ctx.shadowBlur = 28;
    ctx.shadowOffsetY = 12;
    roundRectPath(ctx, 68, 94, pW, pH, 26);
    ctx.fillStyle = '#090d14';
    ctx.fill();
    ctx.restore();

    ctx.save();
    roundRectPath(ctx, 68, 94, pW, pH, 26);
    ctx.clip();
    ctx.drawImage(pCan, 68, 94, pW, pH);
    ctx.restore();
    roundRectPath(ctx, 68, 94, pW, pH, 26);
    ctx.strokeStyle = hexToRgba(pal.accent, 0.62);
    ctx.lineWidth = 2.5;
    ctx.stroke();

    const lW = 755;
    const lH = Math.round(lW * (lCan.height / lCan.width));
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
    ctx.shadowBlur = 28;
    ctx.shadowOffsetY = 12;
    roundRectPath(ctx, 382, 215, lW, lH, 24);
    ctx.fillStyle = '#090d14';
    ctx.fill();
    ctx.restore();

    ctx.save();
    roundRectPath(ctx, 382, 215, lW, lH, 24);
    ctx.clip();
    ctx.drawImage(lCan, 382, 215, lW, lH);
    ctx.restore();
    roundRectPath(ctx, 382, 215, lW, lH, 24);
    ctx.strokeStyle = hexToRgba(pal.accent, 0.62);
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.fillStyle = '#f4f8ff';
    ctx.font = '700 36px "Space Grotesk", "Segoe UI", system-ui, sans-serif';
    ctx.fillText(config.name.trim() || `Skin ${spec.shortName}`, 384, 120);
    ctx.fillStyle = pal.accent;
    ctx.font = '600 18px "Space Grotesk", "Segoe UI", system-ui, sans-serif';
    ctx.fillText(
      `${spec.shortName} · ${oriText}${config.author.trim() ? ` · ${config.author.trim()}` : ''}`,
      386,
      154
    );
  } else if (config.includePortrait) {
    const pCan = document.createElement('canvas');
    await renderSkinLayoutToCanvas(pCan, config, 'portrait', {
      scale: 1.6,
      forExport: false,
      hideScreenLabel: true,
    });
    const pH = 580;
    const pW = Math.round(pH * (pCan.width / pCan.height));
    const px = 140;
    const py = 48;
    ctx.save();
    roundRectPath(ctx, px, py, pW, pH, 28);
    ctx.clip();
    ctx.drawImage(pCan, px, py, pW, pH);
    ctx.restore();
    roundRectPath(ctx, px, py, pW, pH, 28);
    ctx.strokeStyle = hexToRgba(pal.accent, 0.6);
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.fillStyle = '#f4f8ff';
    ctx.font = '700 40px "Space Grotesk", "Segoe UI", system-ui, sans-serif';
    ctx.fillText(config.name.trim() || `Skin ${spec.shortName}`, 470, 290);
    ctx.fillStyle = pal.accent;
    ctx.font = '600 20px "Space Grotesk", "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`${spec.shortName} · ${oriText}`, 472, 332);
  } else {
    const lCan = document.createElement('canvas');
    await renderSkinLayoutToCanvas(lCan, config, 'landscape', {
      scale: 1.6,
      forExport: false,
      hideScreenLabel: true,
    });
    const lW = 920;
    const lH = Math.round(lW * (lCan.height / lCan.width));
    const lx = Math.round((W - lW) / 2);
    const ly = 190;
    ctx.save();
    roundRectPath(ctx, lx, ly, lW, lH, 28);
    ctx.clip();
    ctx.drawImage(lCan, lx, ly, lW, lH);
    ctx.restore();
    roundRectPath(ctx, lx, ly, lW, lH, 28);
    ctx.strokeStyle = hexToRgba(pal.accent, 0.6);
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.fillStyle = '#f4f8ff';
    ctx.font = '700 36px "Space Grotesk", "Segoe UI", system-ui, sans-serif';
    ctx.fillText(config.name.trim() || `Skin ${spec.shortName}`, lx, 96);
    ctx.fillStyle = pal.accent;
    ctx.font = '600 18px "Space Grotesk", "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`${spec.shortName} · ${oriText}`, lx, 132);
  }

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('Preview PNG impossible'))),
      'image/png'
    );
  });
}

function serializeRepresentation(
  layout: StudioOrientationLayout,
  assetName: string,
  consoleId: ConsoleId,
  translucent: boolean
): Record<string, unknown> {
  const items: Record<string, unknown>[] = [];

  for (const it of layout.items) {
    if (!it.enabled && !it.required) continue;
    const pad = Math.max(0, Math.round(it.edgePadding));
    const obj: Record<string, unknown> = {
      inputs: it.inputs,
      frame: {
        x: Math.round(it.frame.x),
        y: Math.round(it.frame.y),
        width: Math.round(it.frame.width),
        height: Math.round(it.frame.height),
      },
      extendedEdges: { top: pad, bottom: pad, left: pad, right: pad },
    };
    if (it.kind === 'stick') {
      obj.thumbstick = {
        name: 'thumbstick.png',
        width: Math.round(it.frame.width * 0.94),
        height: Math.round(it.frame.height * 0.94),
      };
    }
    items.push(obj);
  }

  if (consoleId === 'ds') {
    const bottomScreen =
      layout.screens.find((s) => s.id === 'bottom') ?? layout.screens[1];
    if (bottomScreen) {
      items.push({
        inputs: { x: 'touchScreenX', y: 'touchScreenY' },
        frame: {
          x: Math.round(bottomScreen.frame.x),
          y: Math.round(bottomScreen.frame.y),
          width: Math.round(bottomScreen.frame.width),
          height: Math.round(bottomScreen.frame.height),
        },
        extendedEdges: { top: 0, bottom: 0, left: 0, right: 0 },
      });
    }
  }

  const screens = layout.screens.map((sc) => {
    const entry: Record<string, unknown> = {
      outputFrame: {
        x: Math.round(sc.frame.x),
        y: Math.round(sc.frame.y),
        width: Math.round(sc.frame.width),
        height: Math.round(sc.frame.height),
      },
    };
    if (sc.inputFrame) {
      entry.inputFrame = { ...sc.inputFrame };
    }
    return entry;
  });

  return {
    assets: {
      small: assetName,
      medium: assetName,
      large: assetName,
    },
    screens,
    items,
    mappingSize: {
      width: layout.mappingWidth,
      height: layout.mappingHeight,
    },
    extendedEdges: { top: 6, bottom: 6, left: 6, right: 6 },
    translucent,
  };
}

/**
 * Assemble un paquet `.seromskin` complet (ZIP standard + `info.json` + `studio.json`
 * pour ré-édition/Remix + PNG `@2x` avec découpe alpha + `thumbstick.png`) et `preview.png`.
 */
export async function buildSeromSkinPackage(
  config: StudioSkinConfig
): Promise<BuiltSeromSkinResult> {
  if (!config.includePortrait && !config.includeLandscape) {
    throw new Error('Activez au moins une orientation (Portrait ou Paysage).');
  }

  const slug = slugifySkinName(config.name);
  const fileName = `${slug}.seromskin`;
  const edgeToEdge: Record<string, unknown> = {};
  const zipEntries: ZipInputEntry[] = [];
  let needsThumbstick = false;

  if (config.includePortrait) {
    const pCanvas = document.createElement('canvas');
    await renderSkinLayoutToCanvas(pCanvas, config, 'portrait', {
      scale: 2,
      forExport: true,
    });
    const pngBytes = await canvasToPngUint8(pCanvas);
    zipEntries.push({ name: 'portrait.png', data: pngBytes });
    edgeToEdge.portrait = serializeRepresentation(
      config.portrait,
      'portrait.png',
      config.consoleId,
      false
    );
    if (config.portrait.items.some((i) => i.enabled && i.kind === 'stick')) {
      needsThumbstick = true;
    }
  }

  if (config.includeLandscape) {
    const lCanvas = document.createElement('canvas');
    await renderSkinLayoutToCanvas(lCanvas, config, 'landscape', {
      scale: 2,
      forExport: true,
    });
    const pngBytes = await canvasToPngUint8(lCanvas);
    zipEntries.push({ name: 'landscape.png', data: pngBytes });
    edgeToEdge.landscape = serializeRepresentation(
      config.landscape,
      'landscape.png',
      config.consoleId,
      config.translucentLandscape
    );
    if (config.landscape.items.some((i) => i.enabled && i.kind === 'stick')) {
      needsThumbstick = true;
    }
  }

  if (needsThumbstick) {
    const stickBytes = await renderThumbstickPngBytes(config);
    zipEntries.push({ name: 'thumbstick.png', data: stickBytes });
  }

  const infoObj: Record<string, unknown> = {
    name: config.name.trim() || `SéROM ${CONSOLES[config.consoleId].shortName}`,
    identifier: `com.serom.skin.${config.consoleId}.${slug}`,
    gameTypeIdentifier: `com.serom.game.${config.consoleId}`,
    console: config.consoleId,
    author: config.author.trim() || 'Communauté SéROM',
    debug: false,
    representations: {
      iphone: {
        edgeToEdge,
      },
    },
  };
  if (config.derivedFrom) {
    infoObj.derivedFrom = config.derivedFrom;
  }

  // `studio.json` léger (sans ré-embarquer des images brutes trop lourdes) pour le Remix
  const studioPayload: StudioSkinConfig = {
    ...config,
    customPortraitDataUrl: null,
    customLandscapeDataUrl: null,
    customThumbstickDataUrl: null,
  };

  const encoder = new TextEncoder();
  zipEntries.unshift({
    name: 'studio.json',
    data: encoder.encode(`${JSON.stringify(studioPayload, null, 2)}\n`),
  });
  zipEntries.unshift({
    name: 'info.json',
    data: encoder.encode(`${JSON.stringify(infoObj, null, 2)}\n`),
  });

  const zipBytes = createZipArchive(zipEntries);
  const archiveBuffer = new ArrayBuffer(zipBytes.byteLength);
  new Uint8Array(archiveBuffer).set(zipBytes);
  const archiveBlob = new Blob([archiveBuffer], {
    type: 'application/octet-stream',
  });
  const previewBlob = await buildPreviewShowcasePng(config);

  return {
    archiveBlob,
    archiveBytes: zipBytes,
    previewBlob,
    fileName,
    slug,
    sizeBytes: zipBytes.byteLength,
  };
}

/** Génère l'URL GitHub pré-remplie (avec traçabilité `derived_from` si Remix). */
export function buildCommunitySubmitUrl(config: StudioSkinConfig): string {
  const url = new URL(SKINS_SUBMIT_ISSUE_URL);
  const titleName = config.name.trim() || `Skin ${CONSOLES[config.consoleId].shortName}`;
  url.searchParams.set(
    'title',
    `[Skin] ${titleName} (${CONSOLES[config.consoleId].shortName})`
  );
  url.searchParams.set('skin_name', titleName);
  url.searchParams.set('console', config.consoleId);
  if (config.author.trim()) {
    url.searchParams.set('author', config.author.trim());
  }
  const ori =
    config.includePortrait && config.includeLandscape
      ? 'Portrait & Paysage'
      : config.includePortrait
        ? 'Portrait uniquement'
        : 'Paysage uniquement';
  url.searchParams.set('orientations', ori);
  if (config.derivedFrom) {
    url.searchParams.set(
      'derived_from',
      `${config.derivedFrom.skinId} (${config.derivedFrom.author})`
    );
  }
  if (config.description.trim()) {
    url.searchParams.set('description', config.description.trim());
  }
  return url.toString();
}
