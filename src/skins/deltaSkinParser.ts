/**
 * @author Thomas Perrot <thomas.perrot35@gmail.com>
 * @copyright Copyright (c) 2026 Thomas Perrot.
 * @license GPL-3.0-or-later
 */

import type {
  ConsoleId,
  InstalledCommunitySkin,
  NativeDsLayoutMode,
  OrientationMode,
  RetroButton,
} from '../types/serom';

export interface SkinRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface SkinEdges {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

export interface SkinScreenSpec {
  outputFrame: SkinRect;
  inputFrame?: SkinRect;
}

export type SkinSpecialAction =
  | 'menu'
  | 'fastForward'
  | 'toggleFastForward'
  | 'quickSave'
  | 'quickLoad'
  | 'toggleAnalog';

export type SkinN64CButton = 'cUp' | 'cDown' | 'cLeft' | 'cRight';

export interface SkinDpadItem {
  kind: 'dpad';
  id: string;
  target: 'dpad' | 'n64-c';
  frame: SkinRect;
  hitRect: SkinRect;
  assetUrl: string | null;
}

export interface SkinThumbstickItem {
  kind: 'thumbstick';
  id: string;
  target: 'left' | 'right' | 'n64-cstick';
  frame: SkinRect;
  hitRect: SkinRect;
  thumbstickImageUrl: string | null;
  thumbstickWidth: number;
  thumbstickHeight: number;
  backgroundImageUrl: string | null;
  backgroundWidth?: number;
  backgroundHeight?: number;
}

export interface SkinButtonItem {
  kind: 'button';
  id: string;
  frame: SkinRect;
  hitRect: SkinRect;
  gameButtons: RetroButton[];
  n64CButtons: SkinN64CButton[];
  specialAction: SkinSpecialAction | null;
  assetUrl: string | null;
  label: string;
}

export interface SkinTouchScreenItem {
  kind: 'touchscreen';
  id: string;
  frame: SkinRect;
  hitRect: SkinRect;
}

export type ParsedSkinItem =
  | SkinDpadItem
  | SkinThumbstickItem
  | SkinButtonItem
  | SkinTouchScreenItem;

export interface ParsedSkinRepresentation {
  orientation: OrientationMode;
  mappingWidth: number;
  mappingHeight: number;
  bgImageUrl: string | null;
  translucent: boolean;
  /** Portrait « demi-coque » sans bloc screens[] (ex. skins N64 ancrés en bas) */
  isHalfScreenDocked: boolean;
  screens: SkinScreenSpec[];
  /** Disposition DS déduite automatiquement des écrans du skin */
  dsLayoutMode: NativeDsLayoutMode;
  items: ParsedSkinItem[];
  hasMenuButton: boolean;
}

export interface ParsedCommunitySkin {
  meta: InstalledCommunitySkin;
  portrait: ParsedSkinRepresentation | null;
  landscape: ParsedSkinRepresentation | null;
}

export interface SkinProjection {
  scale: number;
  offsetX: number;
  offsetY: number;
  skinW: number;
  skinH: number;
  holeRect: { left: number; top: number; width: number; height: number };
  /**
   * Sous-écrans OpenGL indépendants (8 floats par écran : dstLeft, dstTop, dstW, dstH, srcU0, srcV0, srcU1, srcV1)
   * utilisés pour placer au pixel près les 2 écrans DS de n'importe quel skin (ex. FSLS, charnières, asymétriques).
   */
  subScreenRects: number[];
  dsTouchRect: { left: number; top: number; width: number; height: number } | null;
}

interface RawRect {
  x?: unknown;
  y?: unknown;
  width?: unknown;
  height?: unknown;
}

interface RawEdges {
  top?: unknown;
  bottom?: unknown;
  left?: unknown;
  right?: unknown;
}

function toNum(v: unknown, fallback = 0): number {
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function parseRect(raw: RawRect | undefined | null): SkinRect | null {
  if (!raw || typeof raw !== 'object') return null;
  const width = toNum(raw.width, 0);
  const height = toNum(raw.height, 0);
  if (width <= 0 || height <= 0) return null;
  return {
    x: toNum(raw.x, 0),
    y: toNum(raw.y, 0),
    width,
    height,
  };
}

function parseEdges(raw: RawEdges | undefined | null, fallback: SkinEdges): SkinEdges {
  if (!raw || typeof raw !== 'object') return { ...fallback };
  return {
    top: raw.top !== undefined ? toNum(raw.top, fallback.top) : fallback.top,
    bottom: raw.bottom !== undefined ? toNum(raw.bottom, fallback.bottom) : fallback.bottom,
    left: raw.left !== undefined ? toNum(raw.left, fallback.left) : fallback.left,
    right: raw.right !== undefined ? toNum(raw.right, fallback.right) : fallback.right,
  };
}

function expandRect(frame: SkinRect, edges: SkinEdges): SkinRect {
  const left = frame.x - Math.max(0, edges.left);
  const top = frame.y - Math.max(0, edges.top);
  const right = frame.x + frame.width + Math.max(0, edges.right);
  const bottom = frame.y + frame.height + Math.max(0, edges.bottom);
  return {
    x: left,
    y: top,
    width: Math.max(1, right - left),
    height: Math.max(1, bottom - top),
  };
}

function appendCacheBust(url: string, cacheKey: string): string {
  if (!url || !cacheKey || url.startsWith('data:') || url.startsWith('blob:')) {
    return url;
  }
  const sep = url.includes('?') ? '&' : '?';
  return `${url}${sep}v=${encodeURIComponent(cacheKey)}`;
}

function lookupAssetPath(
  assetFiles: Record<string, string>,
  rawName: string | undefined | null,
  resolveUrl: (absPath: string) => string,
  cacheKey: string
): string | null {
  if (!rawName || typeof rawName !== 'string') return null;
  const trimmed = rawName.trim();
  if (!trimmed) return null;
  const direct = assetFiles[trimmed];
  if (direct) return appendCacheBust(resolveUrl(direct), cacheKey);

  const lower = trimmed.toLowerCase();
  const baseLower = lower.split('/').pop() ?? lower;
  for (const [k, v] of Object.entries(assetFiles)) {
    const kl = k.toLowerCase();
    if (kl === lower || kl.split('/').pop() === baseLower) {
      return appendCacheBust(resolveUrl(v), cacheKey);
    }
  }
  return null;
}

function mapSingleInput(
  rawInput: string,
  consoleId: ConsoleId
): {
  button?: RetroButton;
  n64C?: SkinN64CButton;
  special?: SkinSpecialAction;
} {
  const clean = rawInput.trim();
  const low = clean.toLowerCase();

  // Actions spéciales Delta / Manic / Gamma / SéROM
  if (low === 'menu' || low === 'pause') return { special: 'menu' };
  if (low === 'fastforward') return { special: 'fastForward' };
  if (low === 'togglefastforward') return { special: 'toggleFastForward' };
  if (low === 'quicksave') return { special: 'quickSave' };
  if (low === 'quickload') return { special: 'quickLoad' };
  if (low === 'toggleanalog' || low === 'analog') return { special: 'toggleAnalog' };

  // Directions universelles
  if (low === 'up' || low === 'dpadup') return { button: 'up' };
  if (low === 'down' || low === 'dpaddown') return { button: 'down' };
  if (low === 'left' || low === 'dpadleft') return { button: 'left' };
  if (low === 'right' || low === 'dpadright') return { button: 'right' };

  // Boutons C de la N64 (mappés sur le stick analogique droit de Mupen64Plus-Next)
  if (low === 'cup') return { n64C: 'cUp' };
  if (low === 'cdown') return { n64C: 'cDown' };
  if (low === 'cleft') return { n64C: 'cLeft' };
  if (low === 'cright') return { n64C: 'cRight' };

  // N64 (correspondance exacte avec ActionButtons.tsx / Mupen64Plus-Next)
  if (consoleId === 'n64') {
    if (low === 'a') return { button: 'b' };
    if (low === 'b') return { button: 'y' };
    if (low === 'z') return { button: 'l2' };
    if (low === 'l' || low === 'l1') return { button: 'l' };
    if (low === 'r' || low === 'r1') return { button: 'r' };
    if (low === 'start') return { button: 'start' };
    if (low === 'select') return { button: 'select' };
    return {};
  }

  // Mega Drive (correspondance exacte avec ActionButtons.tsx / BlastEm)
  if (consoleId === 'md') {
    if (low === 'a') return { button: 'y' };
    if (low === 'b') return { button: 'b' };
    if (low === 'c') return { button: 'a' };
    if (low === 'x') return { button: 'l' };
    if (low === 'y') return { button: 'x' };
    if (low === 'z') return { button: 'r' };
    if (low === 'mode' || low === 'select') return { button: 'select' };
    if (low === 'start') return { button: 'start' };
    return {};
  }

  // Game Gear
  if (consoleId === 'gg') {
    if (low === '1' || low === 'b') return { button: 'b' };
    if (low === '2' || low === 'a') return { button: 'a' };
    if (low === 'start') return { button: 'start' };
    return {};
  }

  // PS1 / PSP (noms Delta/Manic/Gamma `x/a/b/y` ET noms explicites `triangle/circle/cross/square`)
  if (consoleId === 'ps1' || consoleId === 'psp') {
    if (low === 'triangle' || low === 'x') return { button: 'x' };
    if (low === 'circle' || low === 'a') return { button: 'a' };
    if (low === 'cross' || low === 'b') return { button: 'b' };
    if (low === 'square' || low === 'y') return { button: 'y' };
    if (low === 'l' || low === 'l1') return { button: 'l' };
    if (low === 'r' || low === 'r1') return { button: 'r' };
    if (low === 'l2') return { button: 'l2' };
    if (low === 'r2') return { button: 'r2' };
    if (low === 'l3') return { button: 'l3' };
    if (low === 'r3') return { button: 'r3' };
    if (low === 'start') return { button: 'start' };
    if (low === 'select') return { button: 'select' };
    return {};
  }

  // GB / GBC / GBA / DS / NES / SNES
  if (low === 'a') return { button: 'a' };
  if (low === 'b') return { button: 'b' };
  if (low === 'x') return { button: 'x' };
  if (low === 'y') return { button: 'y' };
  if (low === 'l' || low === 'l1') return { button: 'l' };
  if (low === 'r' || low === 'r1') return { button: 'r' };
  if (low === 'l2') return { button: 'l2' };
  if (low === 'r2') return { button: 'r2' };
  if (low === 'start') return { button: 'start' };
  if (low === 'select') return { button: 'select' };

  return {};
}

function detectDsLayoutMode(
  consoleId: ConsoleId,
  _orientation: OrientationMode,
  screens: SkinScreenSpec[]
): NativeDsLayoutMode {
  if (consoleId !== 'ds') return 'both';
  if (screens.length === 1) {
    const inf = screens[0].inputFrame;
    if (inf && inf.height <= 200) {
      return inf.y >= 160 ? 'bottom' : 'top';
    }
    return 'both';
  }
  if (screens.length >= 2) {
    // Rendu 2 quads OpenGL indépendants : fonctionne sur 100 % des skins DS (FSLS, charnières, asymétriques, portrait ou paysage)
    return 'custom-split';
  }
  return 'both';
}

function parseRepresentation(
  rawRep: Record<string, unknown>,
  orientation: OrientationMode,
  consoleId: ConsoleId,
  assetFiles: Record<string, string>,
  resolveUrl: (absPath: string) => string,
  cacheKey: string
): ParsedSkinRepresentation | null {
  const rawMap = rawRep.mappingSize as RawRect | undefined;
  const mappingWidth = toNum(rawMap?.width, orientation === 'portrait' ? 375 : 812);
  const mappingHeight = toNum(rawMap?.height, orientation === 'portrait' ? 812 : 375);
  if (mappingWidth <= 0 || mappingHeight <= 0) return null;

  const assetsObj = (rawRep.assets ?? {}) as Record<string, unknown>;
  const bgName =
    (typeof assetsObj.resizable === 'string' && assetsObj.resizable) ||
    (typeof assetsObj.large === 'string' && assetsObj.large) ||
    (typeof assetsObj.medium === 'string' && assetsObj.medium) ||
    (typeof assetsObj.small === 'string' && assetsObj.small) ||
    null;
  const bgImageUrl = lookupAssetPath(assetFiles, bgName, resolveUrl, cacheKey);

  const translucent = Boolean(rawRep.translucent);

  const defaultEdges = parseEdges(rawRep.extendedEdges as RawEdges | undefined, {
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
  });

  // Parse des écrans (`screens[]` ou `gameScreenFrame` legacy)
  const screens: SkinScreenSpec[] = [];
  if (Array.isArray(rawRep.screens)) {
    for (const s of rawRep.screens) {
      if (!s || typeof s !== 'object') continue;
      const obj = s as Record<string, unknown>;
      const out = parseRect(obj.outputFrame as RawRect | undefined);
      if (!out) continue;
      const inp = parseRect(obj.inputFrame as RawRect | undefined) ?? undefined;
      screens.push({ outputFrame: out, inputFrame: inp });
    }
  } else if (rawRep.gameScreenFrame && typeof rawRep.gameScreenFrame === 'object') {
    const legacy = parseRect(rawRep.gameScreenFrame as RawRect);
    if (legacy) {
      screens.push({ outputFrame: legacy });
    }
  }

  // En portrait sans screens[], les skins Delta « demi-coque » (ex. 414x480) s'ancrent en bas
  const isHalfScreenDocked =
    orientation === 'portrait' &&
    screens.length === 0 &&
    mappingHeight < mappingWidth * 1.45;

  const dsLayoutMode = detectDsLayoutMode(consoleId, orientation, screens);

  const items: ParsedSkinItem[] = [];
  let hasMenuButton = false;
  const rawItems = Array.isArray(rawRep.items) ? rawRep.items : [];

  for (let i = 0; i < rawItems.length; i++) {
    const rawItem = rawItems[i];
    if (!rawItem || typeof rawItem !== 'object') continue;
    const item = rawItem as Record<string, unknown>;
    const frame = parseRect(item.frame as RawRect | undefined);
    if (!frame) continue;

    const edges = parseEdges(item.extendedEdges as RawEdges | undefined, defaultEdges);
    const hitRect = expandRect(frame, edges);

    const itemAssetObj = item.asset as Record<string, unknown> | undefined;
    const assetUrl = lookupAssetPath(
      assetFiles,
      typeof itemAssetObj?.normal === 'string' ? itemAssetObj.normal : null,
      resolveUrl,
      cacheKey
    );

    const rawInputs = item.inputs;
    const rawThumb = item.thumbstick as Record<string, unknown> | undefined;

    // 1) Stick analogique (Delta N64, Manic PS1, Gamma PS1, C-Stick N64)
    if (rawThumb && typeof rawThumb === 'object') {
      const thumbImg = lookupAssetPath(
        assetFiles,
        typeof rawThumb.name === 'string' ? rawThumb.name : null,
        resolveUrl,
        cacheKey
      );
      const rawBg = item.background as Record<string, unknown> | undefined;
      const bgImg = lookupAssetPath(
        assetFiles,
        typeof rawBg?.name === 'string' ? rawBg.name : null,
        resolveUrl,
        cacheKey
      );

      let target: 'left' | 'right' | 'n64-cstick' = 'left';
      if (rawInputs && typeof rawInputs === 'object' && !Array.isArray(rawInputs)) {
        const vals = Object.values(rawInputs as Record<string, unknown>)
          .map((v) => String(v).toLowerCase());
        if (vals.some((v) => v.includes('rightthumbstick') || v.includes('rightstick'))) {
          target = 'right';
        } else if (vals.some((v) => v === 'cup' || v === 'cdown' || v === 'cleft' || v === 'cright')) {
          target = 'n64-cstick';
        } else if (vals.some((v) => v.includes('leftthumbstick') || v.includes('analogstick'))) {
          target = 'left';
        } else {
          // Cas Gamma PS1 (R3BEL) : les deux sticks ont up/down/left/right -> différenciation par côté
          const centerX = frame.x + frame.width / 2;
          target = centerX >= mappingWidth * 0.5 ? 'right' : 'left';
        }
      }

      items.push({
        kind: 'thumbstick',
        id: `stick-${i}`,
        target,
        frame,
        hitRect,
        thumbstickImageUrl: thumbImg,
        thumbstickWidth: toNum(rawThumb.width, frame.width),
        thumbstickHeight: toNum(rawThumb.height, frame.height),
        backgroundImageUrl: bgImg,
        backgroundWidth: rawBg ? toNum(rawBg.width, frame.width) : undefined,
        backgroundHeight: rawBg ? toNum(rawBg.height, frame.height) : undefined,
      });
      continue;
    }

    // 2) Entrée directionnelle objet : D-Pad, N64 C-Buttons en croix, ou écran tactile DS
    if (rawInputs && typeof rawInputs === 'object' && !Array.isArray(rawInputs)) {
      const inpObj = rawInputs as Record<string, unknown>;
      const vals = Object.values(inpObj).map((v) => String(v).toLowerCase());
      if (vals.some((v) => v.includes('touchscreen'))) {
        items.push({
          kind: 'touchscreen',
          id: `touch-${i}`,
          frame,
          hitRect: frame,
        });
        continue;
      }
      const isN64C = vals.some(
        (v) => v === 'cup' || v === 'cdown' || v === 'cleft' || v === 'cright'
      );
      items.push({
        kind: 'dpad',
        id: `dpad-${i}`,
        target: isN64C ? 'n64-c' : 'dpad',
        frame,
        hitRect,
        assetUrl,
      });
      continue;
    }

    // 3) Bouton simple, combo multi-boutons (ex. ["a", "b"]) ou action spéciale
    if (Array.isArray(rawInputs) && rawInputs.length > 0) {
      const gameButtons: RetroButton[] = [];
      const n64CButtons: SkinN64CButton[] = [];
      let specialAction: SkinSpecialAction | null = null;
      const labels: string[] = [];

      for (const entry of rawInputs) {
        const str = String(entry ?? '').trim();
        if (!str) continue;
        labels.push(str);
        const mapped = mapSingleInput(str, consoleId);
        if (mapped.special) {
          specialAction = mapped.special;
          if (mapped.special === 'menu') hasMenuButton = true;
        } else if (mapped.n64C && !n64CButtons.includes(mapped.n64C)) {
          n64CButtons.push(mapped.n64C);
        } else if (mapped.button && !gameButtons.includes(mapped.button)) {
          gameButtons.push(mapped.button);
        }
      }

      if (gameButtons.length > 0 || n64CButtons.length > 0 || specialAction) {
        items.push({
          kind: 'button',
          id: `btn-${i}`,
          frame,
          hitRect,
          gameButtons,
          n64CButtons,
          specialAction,
          assetUrl,
          label: labels.join('+'),
        });
      }
    }
  }

  return {
    orientation,
    mappingWidth,
    mappingHeight,
    bgImageUrl,
    translucent,
    isHalfScreenDocked,
    screens,
    dsLayoutMode,
    items,
    hasMenuButton,
  };
}

/**
 * Parse un skin communautaire installé (.deltaskin, .manicskin, .gammaskin, .seromskin)
 * en représentations Portrait et Paysage prêtes pour le rendu tactile.
 */
export function parseCommunitySkin(
  meta: InstalledCommunitySkin,
  resolveUrl: (absPath: string) => string
): ParsedCommunitySkin | null {
  try {
    const parsed = JSON.parse(meta.infoJson) as Record<string, unknown>;
    const reps = (parsed.representations ?? {}) as Record<string, unknown>;
    const iphone = (reps.iphone ?? {}) as Record<string, unknown>;
    const ipad = (reps.ipad ?? {}) as Record<string, unknown>;
    const edgeToEdge = (iphone.edgeToEdge ?? {}) as Record<string, unknown>;
    const standard = (iphone.standard ?? {}) as Record<string, unknown>;
    const ipadStandard = (ipad.standard ?? {}) as Record<string, unknown>;

    const pickRaw = (ori: OrientationMode): Record<string, unknown> | null => {
      const candidates = [edgeToEdge[ori], standard[ori], ipadStandard[ori]];
      for (const c of candidates) {
        if (c && typeof c === 'object') return c as Record<string, unknown>;
      }
      return null;
    };

    const rawPortrait = pickRaw('portrait');
    const rawLandscape = pickRaw('landscape');

    const cacheKey = meta.id || String(meta.importedAt || Date.now());
    const portrait = rawPortrait
      ? parseRepresentation(rawPortrait, 'portrait', meta.consoleId, meta.assetFiles, resolveUrl, cacheKey)
      : null;
    const landscape = rawLandscape
      ? parseRepresentation(rawLandscape, 'landscape', meta.consoleId, meta.assetFiles, resolveUrl, cacheKey)
      : null;

    if (!portrait && !landscape) return null;

    return { meta, portrait, landscape };
  } catch {
    return null;
  }
}

function fitAspectCentered(
  boxLeft: number,
  boxTop: number,
  boxW: number,
  boxH: number,
  aspect: number
): { left: number; top: number; width: number; height: number } {
  const safeW = Math.max(32, boxW);
  const safeH = Math.max(32, boxH);
  const safeAspect = aspect > 0.1 ? aspect : 4 / 3;
  let w = safeW;
  let h = w / safeAspect;
  if (h > safeH) {
    h = safeH;
    w = h * safeAspect;
  }
  return {
    left: boxLeft + (safeW - w) / 2,
    top: boxTop + (safeH - h) / 2,
    width: w,
    height: h,
  };
}

/**
 * Calcule la projection homothétique fidèle (zéro déformation) d'une représentation de skin
 * dans la fenêtre Android réelle, ainsi que les rectangles exacts du trou OpenGL et du tactile DS.
 */
export function computeSkinProjection(
  rep: ParsedSkinRepresentation,
  containerW: number,
  containerH: number,
  consoleAspectRatio: number
): SkinProjection {
  const cw = Math.max(120, containerW);
  const ch = Math.max(120, containerH);

  let scale: number;
  let offsetX: number;
  let offsetY: number;

  if (rep.isHalfScreenDocked) {
    // Portrait demi-coque ancrée en bas : laisse toujours au moins 36 % en haut pour l'écran de jeu
    const maxSkinH = ch * 0.64;
    scale = Math.min(cw / rep.mappingWidth, maxSkinH / rep.mappingHeight);
    const skinW = rep.mappingWidth * scale;
    const skinH = rep.mappingHeight * scale;
    offsetX = (cw - skinW) / 2;
    offsetY = ch - skinH;
  } else {
    // Adaptation homothétique centrée : préserve les boutons ronds et l'alignement écran/coque sur tous ratios
    scale = Math.min(cw / rep.mappingWidth, ch / rep.mappingHeight);
    const skinW = rep.mappingWidth * scale;
    const skinH = rep.mappingHeight * scale;
    offsetX = (cw - skinW) / 2;
    offsetY = (ch - skinH) / 2;
  }

  const skinW = rep.mappingWidth * scale;
  const skinH = rep.mappingHeight * scale;

  let holeRect: { left: number; top: number; width: number; height: number };
  if (rep.screens.length > 0) {
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const sc of rep.screens) {
      minX = Math.min(minX, sc.outputFrame.x);
      minY = Math.min(minY, sc.outputFrame.y);
      maxX = Math.max(maxX, sc.outputFrame.x + sc.outputFrame.width);
      maxY = Math.max(maxY, sc.outputFrame.y + sc.outputFrame.height);
    }
    holeRect = {
      left: offsetX + minX * scale,
      top: offsetY + minY * scale,
      width: Math.max(32, (maxX - minX) * scale),
      height: Math.max(32, (maxY - minY) * scale),
    };
  } else if (rep.isHalfScreenDocked) {
    // Espace au-dessus de la demi-coque ancrée en bas (légère marge de sécurité haute)
    const topSafe = Math.min(28, ch * 0.035);
    const availH = Math.max(64, offsetY - topSafe - 6);
    holeRect = fitAspectCentered(0, topSafe, cw, availH, consoleAspectRatio);
  } else {
    // Paysage translucide sans screens[] : écran plein cadre au ratio natif derrière la coque
    holeRect = fitAspectCentered(0, 0, cw, ch, consoleAspectRatio);
  }

  // Calcul des 2 sous-écrans OpenGL indépendants pour les skins DS multi-écrans (ex. FSLS, charnières)
  const subScreenRects: number[] = [];
  if (rep.dsLayoutMode === 'custom-split' && rep.screens.length >= 2) {
    const hw = Math.max(1, holeRect.width);
    const hh = Math.max(1, holeRect.height);
    for (let idx = 0; idx < rep.screens.length; idx++) {
      const sc = rep.screens[idx];
      const dstLeft = (offsetX + sc.outputFrame.x * scale - holeRect.left) / hw;
      const dstTop = (offsetY + sc.outputFrame.y * scale - holeRect.top) / hh;
      const dstWidth = (sc.outputFrame.width * scale) / hw;
      const dstHeight = (sc.outputFrame.height * scale) / hh;
      const isBottomScreen = sc.inputFrame ? sc.inputFrame.y >= 160 : idx === 1;
      const srcU0 = 0;
      const srcU1 = 1;
      const srcV0 = isBottomScreen ? 0.5 : 0;
      const srcV1 = isBottomScreen ? 1 : 0.5;
      subScreenRects.push(dstLeft, dstTop, dstWidth, dstHeight, srcU0, srcV0, srcU1, srcV1);
    }
  }

  // Zone tactile DS : prioritairement l'item touchScreenX/Y explicite, sinon l'écran du bas
  let dsTouchRect: { left: number; top: number; width: number; height: number } | null = null;
  const touchItem = rep.items.find((it) => it.kind === 'touchscreen');
  if (touchItem) {
    dsTouchRect = {
      left: offsetX + touchItem.frame.x * scale,
      top: offsetY + touchItem.frame.y * scale,
      width: touchItem.frame.width * scale,
      height: touchItem.frame.height * scale,
    };
  } else if (rep.screens.length >= 2) {
    const bottomScreen =
      rep.screens.find((s) => s.inputFrame && s.inputFrame.y >= 160) ?? rep.screens[1];
    const s1 = bottomScreen.outputFrame;
    dsTouchRect = {
      left: offsetX + s1.x * scale,
      top: offsetY + s1.y * scale,
      width: s1.width * scale,
      height: s1.height * scale,
    };
  }

  return {
    scale,
    offsetX,
    offsetY,
    skinW,
    skinH,
    holeRect,
    subScreenRects,
    dsTouchRect,
  };
}
