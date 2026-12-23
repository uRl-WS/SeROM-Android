/**
 * @author Thomas Perrot <thomas.perrot35@gmail.com>
 * @copyright Copyright (c) 2026 Thomas Perrot.
 * @license GPL-3.0-or-later
 */

/**
 * Couche de sécurité « zéro risque » pour l'import et la lecture de skins
 * communautaires côté navigateur (`serom.app/skins` et `serom.app/play`).
 *
 * Verrous appliqués sur chaque archive non fiable :
 * 1. Limites strictes anti-bombe ZIP (≤ 15 Mo compressé, ≤ 32 Mo décompressé, ≤ 64 fichiers).
 * 2. Liste blanche stricte d'extensions (`.json`, `.png`, `.jpg`, `.jpeg`, `.webp`) :
 *    rejet absolu de `.svg`, `.html`, `.js`, `.css`, `.xml`, scripts ou exécutables.
 * 3. Validation des magic bytes binaires de chaque image.
 * 4. Décodage bitmap pur + ré-encodage systématique en PNG neuf via `<canvas>` hors écran
 *    (supprime physiquement tout script, chunk caché, métadonnée ou payload polyglotte).
 * 5. Anti-pollution de prototype JSON (`__proto__`, `constructor`, `prototype`).
 * 6. Liste blanche stricte d'origine distante (`raw.githubusercontent.com/uRl-WS/SeROM-Android-Skins/main/`).
 *
 * Strictement exclu du bundle Android (`VITE_TARGET=android`).
 */

import type { ConsoleId, InstalledCommunitySkin } from '../types/serom';
import { readZipArchive } from '../utils/zipArchive';

export const MAX_SKIN_ARCHIVE_BYTES = 15 * 1024 * 1024;
export const MAX_SKIN_UNCOMPRESSED_BYTES = 32 * 1024 * 1024;
export const MAX_SKIN_ENTRIES = 64;
export const MAX_SKIN_IMAGE_DIM = 2400;

export const ALLOWED_REMOTE_SKINS_PREFIX =
  'https://raw.githubusercontent.com/uRl-WS/SeROM-Android-Skins/main/';

const ALLOWED_ARCHIVE_INNER_EXTS = new Set([
  '.json',
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
]);

const FORBIDDEN_JSON_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

const VALID_CONSOLES = new Set<ConsoleId>([
  'gb',
  'gbc',
  'gba',
  'ds',
  'nes',
  'snes',
  'md',
  'gg',
  'n64',
  'ps1',
  'psp',
]);

export function isAllowedRemoteSkinUrl(url: string): boolean {
  if (typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed.startsWith(ALLOWED_REMOTE_SKINS_PREFIX)) return false;
  if (trimmed.includes('..') || trimmed.includes('\\') || /[\r\n\0]/.test(trimmed)) {
    return false;
  }
  return true;
}

export function assertSafeJsonObject(value: unknown, depth = 0): void {
  if (depth > 24) {
    throw new Error('Structure JSON trop profonde (sécurité).');
  }
  if (!value || typeof value !== 'object') return;
  if (Array.isArray(value)) {
    for (const item of value) assertSafeJsonObject(item, depth + 1);
    return;
  }
  for (const key of Object.keys(value as Record<string, unknown>)) {
    if (FORBIDDEN_JSON_KEYS.has(key)) {
      throw new Error(`Clé JSON non autorisée détectée (${key}).`);
    }
    assertSafeJsonObject((value as Record<string, unknown>)[key], depth + 1);
  }
}

export function parseSafeJsonText(rawText: string): Record<string, unknown> {
  if (rawText.length > 2 * 1024 * 1024) {
    throw new Error('Fichier JSON trop volumineux (> 2 Mo).');
  }
  const parsed: unknown = JSON.parse(rawText);
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Objet JSON invalide.');
  }
  assertSafeJsonObject(parsed);
  return parsed as Record<string, unknown>;
}

export function detectRasterMimeFromMagicBytes(
  bytes: Uint8Array
): 'image/png' | 'image/jpeg' | 'image/webp' | null {
  if (
    bytes.length >= 24 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return 'image/png';
  }
  if (
    bytes.length >= 4 &&
    bytes[0] === 0xff &&
    bytes[1] === 0xd8 &&
    bytes[2] === 0xff
  ) {
    return 'image/jpeg';
  }
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return 'image/webp';
  }
  return null;
}

/**
 * Décode des octets image validés (PNG/JPEG/WebP) et les ré-encode en PNG bitmap pur
 * via `<canvas>` hors écran : supprime 100 % des métadonnées et payloads polyglottes.
 */
export async function reencodeRasterBytesToSafePngDataUrl(
  bytes: Uint8Array,
  maxDim = MAX_SKIN_IMAGE_DIM
): Promise<string> {
  const mime = detectRasterMimeFromMagicBytes(bytes);
  if (!mime) {
    throw new Error('Format image non autorisé (PNG, JPEG ou WebP uniquement).');
  }
  const safeBuf = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(safeBuf).set(bytes);
  const blob = new Blob([safeBuf], { type: mime });
  return reencodeImageBlobToSafePngDataUrl(blob, maxDim);
}

/**
 * Convertit un fichier image utilisateur (upload Studio : PNG, JPEG, WebP) en PNG
 * bitmap neuf pur via `createImageBitmap` + `<canvas>`, sans jamais injecter de SVG
 * ou de script dans le DOM.
 */
export async function sanitizeUploadedImageFileToPngDataUrl(
  file: File,
  maxDim = MAX_SKIN_IMAGE_DIM
): Promise<string> {
  if (file.size <= 0 || file.size > 10 * 1024 * 1024) {
    throw new Error('Image trop volumineuse (maximum 10 Mo).');
  }
  const bytes = new Uint8Array(await file.arrayBuffer());
  const mime = detectRasterMimeFromMagicBytes(bytes);
  if (!mime) {
    throw new Error(
      'Par sécurité, seules les images bitmap PNG, JPEG ou WebP sont acceptées (SVG bloqué).'
    );
  }
  return reencodeRasterBytesToSafePngDataUrl(bytes, maxDim);
}

async function reencodeImageBlobToSafePngDataUrl(
  blob: Blob,
  maxDim: number
): Promise<string> {
  let width = 0;
  let height = 0;
  let drawSource: CanvasImageSource;
  let cleanup: () => void = () => undefined;

  if (typeof createImageBitmap === 'function') {
    const bitmap = await createImageBitmap(blob);
    width = bitmap.width;
    height = bitmap.height;
    drawSource = bitmap;
    cleanup = () => bitmap.close();
  } else {
    const url = URL.createObjectURL(blob);
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error('Image illisible ou corrompue.'));
        el.src = url;
      });
      width = img.naturalWidth;
      height = img.naturalHeight;
      drawSource = img;
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  try {
    if (width <= 0 || height <= 0 || width > 8192 || height > 8192) {
      throw new Error('Dimensions d’image hors limites de sécurité.');
    }
    const scale = Math.min(1, maxDim / Math.max(width, height));
    const outW = Math.max(1, Math.round(width * scale));
    const outH = Math.max(1, Math.round(height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Contexte graphique 2D indisponible.');
    ctx.clearRect(0, 0, outW, outH);
    ctx.drawImage(drawSource, 0, 0, outW, outH);
    return canvas.toDataURL('image/png');
  } finally {
    cleanup();
  }
}

function detectConsoleFromInfo(info: Record<string, unknown>): ConsoleId | null {
  const direct = String(info.console ?? '').trim().toLowerCase();
  if (VALID_CONSOLES.has(direct as ConsoleId)) return direct as ConsoleId;

  const gti = String(info.gameTypeIdentifier ?? '').trim().toLowerCase();
  const map: [string, ConsoleId][] = [
    ['.psp', 'psp'],
    ['.ps1', 'ps1'],
    ['.psx', 'ps1'],
    ['.n64', 'n64'],
    ['.nds', 'ds'],
    ['.ds', 'ds'],
    ['.gba', 'gba'],
    ['.gbc', 'gbc'],
    ['.gb', 'gb'],
    ['.snes', 'snes'],
    ['.nes', 'nes'],
    ['.genesis', 'md'],
    ['.md', 'md'],
    ['.gg', 'gg'],
  ];
  for (const [suffix, cid] of map) {
    if (gti.endsWith(suffix)) return cid;
  }
  return null;
}

export interface SanitizedWebSkinArchive {
  skin: InstalledCommunitySkin;
  studioJson: Record<string, unknown> | null;
}

/**
 * Inspecte, valide et assainit intégralement une archive `.seromskin` / `.deltaskin`
 * côté navigateur avant tout rendu ou stockage local.
 */
export async function parseAndSanitizeWebSkinArchive(
  buffer: ArrayBuffer,
  fileName: string
): Promise<SanitizedWebSkinArchive> {
  if (buffer.byteLength <= 0 || buffer.byteLength > MAX_SKIN_ARCHIVE_BYTES) {
    throw new Error('Archive skin trop volumineuse (maximum 15 Mo).');
  }

  const entries = await readZipArchive(buffer, {
    maxTotalBytes: MAX_SKIN_UNCOMPRESSED_BYTES,
  });
  if (entries.length === 0 || entries.length > MAX_SKIN_ENTRIES) {
    throw new Error(
      `Nombre de fichiers dans l’archive hors limites (max ${MAX_SKIN_ENTRIES}).`
    );
  }

  const decoder = new TextDecoder('utf-8');
  let infoObj: Record<string, unknown> | null = null;
  let studioObj: Record<string, unknown> | null = null;
  const assetFiles: Record<string, string> = {};

  for (const entry of entries) {
    const clean = entry.name.replace(/\\/g, '/').replace(/^\/+/, '');
    if (
      !clean ||
      clean.startsWith('__MACOSX/') ||
      clean.includes('..') ||
      clean.split('/').some((seg) => seg.startsWith('.'))
    ) {
      continue;
    }

    const dotIdx = clean.lastIndexOf('.');
    const ext = dotIdx >= 0 ? clean.slice(dotIdx).toLowerCase() : '';
    if (!ALLOWED_ARCHIVE_INNER_EXTS.has(ext)) {
      if (ext === '.pdf') {
        throw new Error(
          'Ce skin contient des fichiers vectoriels PDF (pris en charge sur Android natif, non supportés sur le lecteur Web).'
        );
      }
      throw new Error(
        `Fichier non autorisé dans l’archive par sécurité (${clean}).`
      );
    }

    if (ext === '.json') {
      const lower = clean.toLowerCase();
      if (lower === 'info.json' || lower.endsWith('/info.json')) {
        infoObj = parseSafeJsonText(decoder.decode(entry.data));
      } else if (lower === 'studio.json' || lower.endsWith('/studio.json')) {
        studioObj = parseSafeJsonText(decoder.decode(entry.data));
      }
      continue;
    }

    // Ré-encodage bitmap PNG pur (détruit tout script ou payload caché)
    const safeDataUrl = await reencodeRasterBytesToSafePngDataUrl(entry.data);
    const baseName = clean.split('/').pop() ?? clean;
    assetFiles[clean] = safeDataUrl;
    if (!assetFiles[baseName]) {
      assetFiles[baseName] = safeDataUrl;
    }
  }

  if (!infoObj) {
    throw new Error('Fichier info.json introuvable dans cette archive skin.');
  }

  const consoleId = detectConsoleFromInfo(infoObj);
  if (!consoleId) {
    throw new Error('Console non reconnue dans info.json.');
  }

  const reps = (infoObj.representations ?? {}) as Record<string, unknown>;
  const iphone = (reps.iphone ?? {}) as Record<string, unknown>;
  const ipad = (reps.ipad ?? {}) as Record<string, unknown>;
  const edge = (iphone.edgeToEdge ?? {}) as Record<string, unknown>;
  const std = (iphone.standard ?? {}) as Record<string, unknown>;
  const ipadStd = (ipad.standard ?? {}) as Record<string, unknown>;

  const hasPortrait = Boolean(edge.portrait || std.portrait || ipadStd.portrait);
  const hasLandscape = Boolean(
    edge.landscape || std.landscape || ipadStd.landscape
  );
  if (!hasPortrait && !hasLandscape) {
    throw new Error('Aucune disposition Portrait ou Paysage trouvée dans ce skin.');
  }

  const rawName = String(infoObj.name ?? '').trim();
  const safeName =
    rawName.slice(0, 80) ||
    fileName.replace(/\.(seromskin|deltaskin|manicskin|gammaskin|zip)$/i, '');

  const skin: InstalledCommunitySkin = {
    id: `web-skin-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
    name: safeName,
    identifier: String(infoObj.identifier ?? `com.serom.web.${consoleId}`).slice(
      0,
      120
    ),
    consoleId,
    sourceFileName: fileName.slice(0, 120),
    importedAt: Date.now(),
    sizeBytes: buffer.byteLength,
    hasPortrait,
    hasLandscape,
    infoJson: JSON.stringify(infoObj),
    assetFiles,
  };

  return { skin, studioJson: studioObj };
}
