import { isNativeAndroid } from '../platform/nativeBridge';
import type { ConsoleId } from '../types/serom';

export interface ParsedRomFile {
  title: string;
  fileName: string;
  consoleId: ConsoleId;
  romData: ArrayBuffer;
  accentHue: number;
}

/** Erreur dédiée lorsqu'une cartouche exclusive Android (ex. N64) est importée sur le Web. */
export class AndroidOnlyConsoleError extends Error {
  readonly consoleId: ConsoleId;

  constructor(consoleId: ConsoleId, message: string) {
    super(message);
    this.name = 'AndroidOnlyConsoleError';
    this.consoleId = consoleId;
  }
}

const SUPPORTED_EXTENSIONS: Record<string, ConsoleId> = {
  '.gb': 'gb',
  '.gbc': 'gbc',
  '.gba': 'gba',
  '.nds': 'ds',
  '.nes': 'nes',
  '.sfc': 'snes',
  '.smc': 'snes',
  '.md': 'md',
  '.gen': 'md',
  '.smd': 'md',
  '.gg': 'gg',
  '.z64': 'n64',
  '.n64': 'n64',
  '.v64': 'n64',
  '.chd': 'ps1',
  '.pbp': 'ps1',
  '.cue': 'ps1',
  '.m3u': 'ps1',
  '.iso': 'psp',
  '.cso': 'psp',
};

/** Plafonds de sécurité anti-bombe d'archive par console */
export const MAX_ROM_BYTES_BY_CONSOLE: Record<ConsoleId, number> = {
  gb: 16 * 1024 * 1024, // 16 Mo
  gbc: 16 * 1024 * 1024, // 16 Mo
  gba: 64 * 1024 * 1024, // 64 Mo
  ds: 512 * 1024 * 1024, // 512 Mo
  nes: 8 * 1024 * 1024, // 8 Mo
  snes: 16 * 1024 * 1024, // 16 Mo
  md: 16 * 1024 * 1024, // 16 Mo
  gg: 8 * 1024 * 1024, // 8 Mo
  n64: 128 * 1024 * 1024, // 128 Mo
  ps1: 4 * 1024 * 1024 * 1024, // 4 Go (PBP / CHD multi-disques)
  psp: 4 * 1024 * 1024 * 1024, // 4 Go (ISO / CSO / CHD / PBP)
};

const MAX_IMPORT_ARCHIVE_BYTES = 512 * 1024 * 1024;

/** Signatures binaires connues de fichiers qui ne sont jamais des cartouches */
function detectForbiddenFileSignature(bytes: Uint8Array): string | null {
  if (bytes.length < 4) return 'fichier trop court';

  // Exécutable Windows (.exe / .dll) : "MZ"
  if (bytes[0] === 0x4d && bytes[1] === 0x5a) return 'exécutable Windows';
  // Binaire ELF (Linux / Android)
  if (
    bytes[0] === 0x7f &&
    bytes[1] === 0x45 &&
    bytes[2] === 0x4c &&
    bytes[3] === 0x46
  ) {
    return 'binaire exécutable ELF';
  }
  // Binaire macOS Mach-O
  if (
    (bytes[0] === 0xcf || bytes[0] === 0xce) &&
    bytes[1] === 0xfa &&
    bytes[2] === 0xed &&
    bytes[3] === 0xfe
  ) {
    return 'binaire exécutable';
  }
  // PDF : "%PDF"
  if (
    bytes[0] === 0x25 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x44 &&
    bytes[3] === 0x46
  ) {
    return 'document PDF';
  }
  // PNG / JPEG / GIF
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47
  ) {
    return 'image PNG';
  }
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'image JPEG';
  }
  if (
    bytes[0] === 0x47 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x38
  ) {
    return 'image GIF';
  }
  // Archives renommées (ZIP / 7z / RAR)
  if (
    bytes[0] === 0x50 &&
    bytes[1] === 0x4b &&
    bytes[2] === 0x03 &&
    bytes[3] === 0x04
  ) {
    return 'archive ZIP renommée';
  }
  if (
    bytes.length >= 6 &&
    bytes[0] === 0x37 &&
    bytes[1] === 0x7a &&
    bytes[2] === 0xbc &&
    bytes[3] === 0xaf &&
    bytes[4] === 0x27 &&
    bytes[5] === 0x1c
  ) {
    return 'archive 7z renommée';
  }
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x61 &&
    bytes[2] === 0x72 &&
    bytes[3] === 0x21
  ) {
    return 'archive RAR';
  }
  // Android DEX
  if (
    bytes[0] === 0x64 &&
    bytes[1] === 0x65 &&
    bytes[2] === 0x78 &&
    bytes[3] === 0x0a
  ) {
    return 'code Android DEX';
  }
  // Script shell (#!) ou document HTML/XML
  if (bytes[0] === 0x23 && bytes[1] === 0x21) return 'script texte';
  const headText = new TextDecoder('ascii')
    .decode(bytes.subarray(0, Math.min(32, bytes.length)))
    .trimStart()
    .toLowerCase();
  if (
    headText.startsWith('<!doctype') ||
    headText.startsWith('<html') ||
    headText.startsWith('<script') ||
    headText.startsWith('<?xml')
  ) {
    return 'document web';
  }

  return null;
}

function crc16Modbus(bytes: Uint8Array, start: number, length: number): number {
  let crc = 0xffff;
  const end = start + length;
  for (let i = start; i < end; i += 1) {
    crc ^= bytes[i];
    for (let bit = 0; bit < 8; bit += 1) {
      if ((crc & 1) !== 0) {
        crc = (crc >>> 1) ^ 0xa001;
      } else {
        crc >>>= 1;
      }
    }
  }
  return crc & 0xffff;
}

/**
 * Vérifie que les octets correspondent réellement à une cartouche valide
 * (rejet des exécutables/documents renommés + contrôle des en-têtes matériels).
 */
export function validateRomBinary(
  consoleId: ConsoleId,
  buffer: ArrayBuffer,
  fileName: string
): void {
  const bytes = new Uint8Array(buffer);
  const forbidden = detectForbiddenFileSignature(bytes);
  if (forbidden) {
    throw new Error(
      `Fichier refusé (« ${fileName} ») : détecté comme ${forbidden}, pas comme cartouche ${consoleId.toUpperCase()}.`
    );
  }

  if (consoleId === 'gb' || consoleId === 'gbc') {
    if (bytes.byteLength < 0x8000) {
      throw new Error(
        `Cartouche ${consoleId.toUpperCase()} invalide (« ${fileName} ») : fichier trop petit.`
      );
    }
    let headerChecksum = 0;
    for (let i = 0x0134; i <= 0x014c; i += 1) {
      headerChecksum = (headerChecksum - bytes[i] - 1) & 0xff;
    }
    const romSizeCode = bytes[0x0148];
    const validRomSize =
      romSizeCode <= 0x08 || (romSizeCode >= 0x52 && romSizeCode <= 0x54);
    let nonZeroLogoBytes = 0;
    for (let i = 0x0104; i <= 0x0133; i += 1) {
      if (bytes[i] !== 0x00 && bytes[i] !== 0xff) nonZeroLogoBytes += 1;
    }
    if (headerChecksum !== bytes[0x014d] || !validRomSize || nonZeroLogoBytes < 4) {
      throw new Error(
        `Cartouche ${consoleId.toUpperCase()} invalide (« ${fileName} ») : en-tête matériel non reconnu.`
      );
    }
    return;
  }

  if (consoleId === 'gba') {
    if (bytes.byteLength < 0xc0) {
      throw new Error(
        `Cartouche GBA invalide (« ${fileName} ») : fichier trop petit.`
      );
    }
    const fixedByte = bytes[0x00b2];
    let complement = 0;
    for (let i = 0x00a0; i <= 0x00bc; i += 1) {
      complement = (complement - bytes[i]) & 0xff;
    }
    complement = (complement - 0x19) & 0xff;
    if (fixedByte !== 0x96 || complement !== bytes[0x00bd]) {
      throw new Error(
        `Cartouche GBA invalide (« ${fileName} ») : en-tête matériel non reconnu.`
      );
    }
    return;
  }

  if (consoleId === 'ds') {
    if (bytes.byteLength < 0x200) {
      throw new Error(
        `Cartouche DS invalide (« ${fileName} ») : fichier trop petit.`
      );
    }
    const view = new DataView(buffer);
    const arm9Offset = view.getUint32(0x20, true);
    const arm9Size = view.getUint32(0x2c, true);
    const arm7Offset = view.getUint32(0x30, true);
    const arm7Size = view.getUint32(0x3c, true);
    const expectedCrc = view.getUint16(0x15e, true);
    const computedCrc = crc16Modbus(bytes, 0, 0x15e);

    const offsetsValid =
      arm9Offset >= 0x200 &&
      arm9Size > 0 &&
      arm9Offset + arm9Size <= bytes.byteLength &&
      arm7Offset >= 0x200 &&
      arm7Size > 0 &&
      arm7Offset + arm7Size <= bytes.byteLength;

    if (!offsetsValid || computedCrc !== expectedCrc) {
      throw new Error(
        `Cartouche DS invalide (« ${fileName} ») : en-tête matériel non reconnu.`
      );
    }
    return;
  }

  if (consoleId === 'nes') {
    const isINes =
      bytes.byteLength >= 16 &&
      bytes[0] === 0x4e &&
      bytes[1] === 0x45 &&
      bytes[2] === 0x53 &&
      bytes[3] === 0x1a;
    const isUnif =
      bytes.byteLength >= 32 &&
      bytes[0] === 0x55 &&
      bytes[1] === 0x4e &&
      bytes[2] === 0x49 &&
      bytes[3] === 0x46;
    if (!isINes && !isUnif) {
      throw new Error(
        `Cartouche NES invalide (« ${fileName} ») : en-tête iNES/UNIF manquant.`
      );
    }
    return;
  }

  if (consoleId === 'snes') {
    const copierHeader = bytes.byteLength % 1024 === 512 ? 512 : 0;
    const romLen = bytes.byteLength - copierHeader;
    if (romLen < 0x8000) {
      throw new Error(
        `Cartouche SNES invalide (« ${fileName} ») : fichier trop petit.`
      );
    }
    const view = new DataView(buffer);
    const candidateBases = [0x7fc0, 0xffc0, 0x40ffc0];
    let hasValidHeader = false;
    for (const base of candidateBases) {
      const offset = copierHeader + base;
      if (offset + 0x20 > bytes.byteLength) continue;
      const complement = view.getUint16(offset + 0x1c, true);
      const checksum = view.getUint16(offset + 0x1e, true);
      if ((complement ^ checksum) === 0xffff) {
        hasValidHeader = true;
        break;
      }
    }
    if (!hasValidHeader) {
      throw new Error(
        `Cartouche SNES invalide (« ${fileName} ») : en-tête matériel LoROM/HiROM non reconnu.`
      );
    }
    return;
  }

  if (consoleId === 'md') {
    if (bytes.byteLength < 0x4000) {
      throw new Error(
        `Cartouche Mega Drive invalide (« ${fileName} ») : fichier trop petit.`
      );
    }
    const headerSlice = new TextDecoder('ascii').decode(
      bytes.subarray(0x100, Math.min(0x110, bytes.byteLength))
    );
    const isStandardMd = headerSlice.includes('SEGA');
    const isSmd =
      bytes.byteLength > 512 &&
      (bytes.byteLength - 512) % 16384 === 0 &&
      bytes[8] === 0xaa &&
      bytes[9] === 0xbb;
    if (!isStandardMd && !isSmd) {
      throw new Error(
        `Cartouche Mega Drive invalide (« ${fileName} ») : signature matérielle non reconnue.`
      );
    }
    return;
  }

  if (consoleId === 'gg') {
    if (bytes.byteLength < 0x2000) {
      throw new Error(
        `Cartouche Game Gear invalide (« ${fileName} ») : fichier trop petit.`
      );
    }
    const checkTmrAt = (off: number) =>
      off + 8 <= bytes.byteLength &&
      new TextDecoder('ascii').decode(bytes.subarray(off, off + 8)) === 'TMR SEGA';
    const hasTmr =
      checkTmrAt(0x7ff0) || checkTmrAt(0x3ff0) || checkTmrAt(0x1ff0);

    if (!hasTmr) {
      // Certains homebrews GG n'incluent pas "TMR SEGA" : on bloque tout fichier texte pur
      let nonPrintable = 0;
      const sampleLen = Math.min(512, bytes.byteLength);
      for (let i = 0; i < sampleLen; i += 1) {
        const b = bytes[i];
        if (b === 0 || b > 126 || (b < 32 && b !== 9 && b !== 10 && b !== 13)) {
          nonPrintable += 1;
        }
      }
      if (nonPrintable < 16) {
        throw new Error(
          `Cartouche Game Gear invalide (« ${fileName} ») : données binaires non reconnues.`
        );
      }
    }
    return;
  }

  if (consoleId === 'n64') {
    if (bytes.byteLength < 0x100000) {
      throw new Error(
        `Cartouche N64 invalide (« ${fileName} ») : fichier trop petit.`
      );
    }
    const isZ64 =
      bytes[0] === 0x80 &&
      bytes[1] === 0x37 &&
      bytes[2] === 0x12 &&
      bytes[3] === 0x40;
    const isV64 =
      bytes[0] === 0x37 &&
      bytes[1] === 0x80 &&
      bytes[2] === 0x40 &&
      bytes[3] === 0x12;
    const isN64 =
      bytes[0] === 0x40 &&
      bytes[1] === 0x12 &&
      bytes[2] === 0x37 &&
      bytes[3] === 0x80;
    if (!isZ64 && !isV64 && !isN64) {
      throw new Error(
        `Cartouche N64 invalide (« ${fileName} ») : en-tête .z64/.v64/.n64 non reconnu.`
      );
    }
  }
}

export function detectConsoleFromFileName(fileName: string): ConsoleId | null {
  const lower = fileName.toLowerCase();
  for (const [ext, consoleId] of Object.entries(SUPPORTED_EXTENSIONS)) {
    if (lower.endsWith(ext)) {
      return consoleId;
    }
  }
  return null;
}

/** Nettoie un nom de fichier ROM (retire l'extension et les balises de région/version entre crochets) */
export function cleanRomTitle(fileName: string): string {
  const withoutExt = fileName.replace(
    /\.(gb|gbc|gba|nds|nes|sfc|smc|md|gen|smd|gg|z64|n64|v64|chd|pbp|cue|m3u|iso|cso|zip|7z)$/i,
    ''
  );
  const cleaned = withoutExt
    .replace(/\s*\([^)]*\)/g, '')
    .replace(/\s*\[[^\]]*\]/g, '')
    .replace(/[_]+/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim();
  return cleaned || withoutExt || 'Cartouche sans titre';
}

/** Teinte reproductible à partir du titre pour les cartouches générées */
export function computeTitleHue(seed: string): number {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) % 360;
  }
  return Math.abs(hash);
}

const FINGERPRINT_HEAD_BYTES = 256 * 1024;
const FINGERPRINT_TAIL_BYTES = 64 * 1024;

const SHA256_K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1,
  0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3,
  0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786,
  0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147,
  0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13,
  0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b,
  0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a,
  0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208,
  0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

/** Repli SHA-256 pur TypeScript (identique à SubtleCrypto / JVM MessageDigest) */
function sha256Fallback(data: Uint8Array): Uint8Array {
  const len = data.length;
  const paddedLen = Math.ceil((len + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLen);
  padded.set(data);
  padded[len] = 0x80;
  const view = new DataView(padded.buffer);
  const bitLenHi = Math.floor((len * 8) / 0x100000000);
  const bitLenLo = (len * 8) >>> 0;
  view.setUint32(paddedLen - 8, bitLenHi, false);
  view.setUint32(paddedLen - 4, bitLenLo, false);

  let h0 = 0x6a09e667;
  let h1 = 0xbb67ae85;
  let h2 = 0x3c6ef372;
  let h3 = 0xa54ff53a;
  let h4 = 0x510e527f;
  let h5 = 0x9b05688c;
  let h6 = 0x1f83d9ab;
  let h7 = 0x5be0cd19;
  const w = new Uint32Array(64);

  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i += 1) {
      w[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i += 1) {
      const s0 =
        ((w[i - 15] >>> 7) | (w[i - 15] << 25)) ^
        ((w[i - 15] >>> 18) | (w[i - 15] << 14)) ^
        (w[i - 15] >>> 3);
      const s1 =
        ((w[i - 2] >>> 17) | (w[i - 2] << 15)) ^
        ((w[i - 2] >>> 19) | (w[i - 2] << 13)) ^
        (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }

    let a = h0;
    let b = h1;
    let c = h2;
    let d = h3;
    let e = h4;
    let f = h5;
    let g = h6;
    let h = h7;

    for (let i = 0; i < 64; i += 1) {
      const S1 =
        ((e >>> 6) | (e << 26)) ^
        ((e >>> 11) | (e << 21)) ^
        ((e >>> 25) | (e << 7));
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + SHA256_K[i] + w[i]) >>> 0;
      const S0 =
        ((a >>> 2) | (a << 30)) ^
        ((a >>> 13) | (a << 19)) ^
        ((a >>> 22) | (a << 10));
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    h0 = (h0 + a) >>> 0;
    h1 = (h1 + b) >>> 0;
    h2 = (h2 + c) >>> 0;
    h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0;
    h5 = (h5 + f) >>> 0;
    h6 = (h6 + g) >>> 0;
    h7 = (h7 + h) >>> 0;
  }

  const out = new Uint8Array(32);
  const outView = new DataView(out.buffer);
  outView.setUint32(0, h0, false);
  outView.setUint32(4, h1, false);
  outView.setUint32(8, h2, false);
  outView.setUint32(12, h3, false);
  outView.setUint32(16, h4, false);
  outView.setUint32(20, h5, false);
  outView.setUint32(24, h6, false);
  outView.setUint32(28, h7, false);
  return out;
}

/**
 * Calcule un identifiant déterministe stable pour une cartouche (identique Web & Android).
 * Permet de retrouver automatiquement les sauvegardes (.sav et instantanés)
 * même si la ROM est retirée, renommée puis réimportée plus tard.
 * Format : `fp_<consoleId>_<16hex>` à partir de SHA-256(préfixe + 256 Ko début + 64 Ko fin).
 */
export async function computeRomFingerprint(
  consoleId: ConsoleId,
  buffer: ArrayBuffer
): Promise<string> {
  const bytes = new Uint8Array(buffer);
  const size = bytes.byteLength;
  const prefix = new TextEncoder().encode(`serom-fp-v1:${consoleId}:${size}:`);
  const headLen = Math.min(size, FINGERPRINT_HEAD_BYTES);
  const tailStart =
    size > FINGERPRINT_HEAD_BYTES
      ? Math.max(FINGERPRINT_HEAD_BYTES, size - FINGERPRINT_TAIL_BYTES)
      : size;
  const tailLen = size - tailStart;

  const payload = new Uint8Array(prefix.byteLength + headLen + tailLen);
  payload.set(prefix, 0);
  payload.set(bytes.subarray(0, headLen), prefix.byteLength);
  if (tailLen > 0) {
    payload.set(bytes.subarray(tailStart, size), prefix.byteLength + headLen);
  }

  let digestBytes: Uint8Array;
  if (typeof crypto !== 'undefined' && crypto.subtle?.digest) {
    try {
      const digestBuf = await crypto.subtle.digest('SHA-256', payload);
      digestBytes = new Uint8Array(digestBuf);
    } catch {
      digestBytes = sha256Fallback(payload);
    }
  } else {
    digestBytes = sha256Fallback(payload);
  }

  let hex = '';
  for (let i = 0; i < 8; i += 1) {
    hex += digestBytes[i].toString(16).padStart(2, '0');
  }
  return `fp_${consoleId}_${hex}`;
}

/**
 * Lit un flux décompressé en plafonnant strictement le nombre d'octets lus
 * (protection hermétique contre les bombes ZIP à en-tête falsifié).
 */
async function readStreamWithLimit(
  stream: ReadableStream<Uint8Array>,
  maxBytes: number
): Promise<ArrayBuffer> {
  const reader = stream.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel();
        const maxMo = Math.round(maxBytes / (1024 * 1024));
        throw new Error(
          `Archive bloquée : la taille décompressée dépasse la limite de sécurité (${maxMo} Mo).`
        );
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  const out = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return out.buffer;
}

/**
 * Décompresse la première ROM GB/GBC/GBA/NDS trouvée dans un fichier .zip standard
 * grâce à DecompressionStream natif, avec contrôle anti-bombe avant et pendant la lecture.
 */
async function extractRomFromZip(
  buffer: ArrayBuffer
): Promise<{ fileName: string; consoleId: ConsoleId; romData: ArrayBuffer } | null> {
  const view = new DataView(buffer);
  const bytes = new Uint8Array(buffer);
  const decoder = new TextDecoder('utf-8');

  let eocdOffset = -1;
  const minOffset = Math.max(0, bytes.length - 65557);
  for (let i = bytes.length - 22; i >= minOffset; i -= 1) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset === -1) return null;

  const centralDirSize = view.getUint32(eocdOffset + 12, true);
  const centralDirOffset = view.getUint32(eocdOffset + 16, true);
  let cursor = centralDirOffset;
  const end = centralDirOffset + centralDirSize;

  while (cursor + 46 <= end) {
    if (view.getUint32(cursor, true) !== 0x02014b50) break;

    const compressionMethod = view.getUint16(cursor + 10, true);
    const compressedSize = view.getUint32(cursor + 20, true);
    const uncompressedSize = view.getUint32(cursor + 24, true);
    const fileNameLen = view.getUint16(cursor + 28, true);
    const extraLen = view.getUint16(cursor + 30, true);
    const commentLen = view.getUint16(cursor + 32, true);
    const localHeaderOffset = view.getUint32(cursor + 42, true);

    const entryName = decoder.decode(
      bytes.subarray(cursor + 46, cursor + 46 + fileNameLen)
    );
    const baseName = entryName.split(/[\\/]/).pop() ?? entryName;
    const consoleId = detectConsoleFromFileName(baseName);

    if (consoleId) {
      const maxBytes = MAX_ROM_BYTES_BY_CONSOLE[consoleId];
      if (uncompressedSize > maxBytes) {
        const maxMo = Math.round(maxBytes / (1024 * 1024));
        throw new Error(
          `Fichier trop volumineux dans l'archive (limite de sécurité : ${maxMo} Mo pour ${consoleId.toUpperCase()}).`
        );
      }

      const localNameLen = view.getUint16(localHeaderOffset + 26, true);
      const localExtraLen = view.getUint16(localHeaderOffset + 28, true);
      const dataStart = localHeaderOffset + 30 + localNameLen + localExtraLen;
      const compressedSlice = bytes.subarray(dataStart, dataStart + compressedSize);

      if (compressionMethod === 0) {
        if (compressedSlice.byteLength > maxBytes) {
          const maxMo = Math.round(maxBytes / (1024 * 1024));
          throw new Error(`Archive bloquée (limite de sécurité : ${maxMo} Mo).`);
        }
        const copy = new Uint8Array(compressedSlice.byteLength);
        copy.set(compressedSlice);
        return { fileName: baseName, consoleId, romData: copy.buffer };
      }

      if (compressionMethod === 8 && typeof DecompressionStream !== 'undefined') {
        const rawCopy = new Uint8Array(compressedSlice.byteLength);
        rawCopy.set(compressedSlice);
        const decompressedStream = new Blob([rawCopy])
          .stream()
          .pipeThrough(new DecompressionStream('deflate-raw'));
        const decompressed = await readStreamWithLimit(
          decompressedStream,
          maxBytes
        );
        return { fileName: baseName, consoleId, romData: decompressed };
      }
    }

    cursor += 46 + fileNameLen + extraLen + commentLen;
  }

  return null;
}

/** Parse un fichier importé (.gb, .gbc, .gba, .nds, .zip ou .7z) */
export async function parseImportedRomFile(file: File): Promise<ParsedRomFile> {
  const lower = file.name.toLowerCase();

  if (file.size > MAX_IMPORT_ARCHIVE_BYTES) {
    throw new Error(
      `Le fichier « ${file.name} » dépasse la taille maximale autorisée (512 Mo).`
    );
  }

  const buffer = await file.arrayBuffer();

  if (lower.endsWith('.zip')) {
    let extracted = await extractRomFromZip(buffer).catch(() => null);
    if (!extracted) {
      // Repli automatique sur 7z-wasm pour les archives ZIP64, Deflate64, LZMA, etc.
      const { extractRomFrom7z } = await import('./archive7z');
      extracted = await extractRomFrom7z(
        buffer,
        detectConsoleFromFileName,
        MAX_ROM_BYTES_BY_CONSOLE
      );
    }
    if (!extracted) {
      throw new Error(
        `Aucune cartouche compatible trouvée dans l'archive « ${file.name} ».`
      );
    }
    if (
      (extracted.consoleId === 'n64' ||
        extracted.consoleId === 'ps1' ||
        extracted.consoleId === 'psp') &&
      !isNativeAndroid()
    ) {
      throw new AndroidOnlyConsoleError(
        extracted.consoleId,
        extracted.consoleId === 'psp'
          ? "Les jeux PSP nécessitent le moteur natif OpenGL ES 3 de l'application Android SéROM."
          : extracted.consoleId === 'ps1'
            ? "Les jeux PlayStation 1 nécessitent le moteur natif ARM64 de l'application Android SéROM."
            : "Les cartouches Nintendo 64 nécessitent le moteur natif 60 ips de l'application Android SéROM."
      );
    }
    validateRomBinary(extracted.consoleId, extracted.romData, extracted.fileName);
    const title = cleanRomTitle(extracted.fileName);
    return {
      title,
      fileName: extracted.fileName,
      consoleId: extracted.consoleId,
      romData: extracted.romData,
      accentHue: computeTitleHue(title),
    };
  }

  if (lower.endsWith('.7z')) {
    const { extractRomFrom7z } = await import('./archive7z');
    const extracted = await extractRomFrom7z(
      buffer,
      detectConsoleFromFileName,
      MAX_ROM_BYTES_BY_CONSOLE
    );
    if (!extracted) {
      throw new Error(
        `Aucune cartouche compatible trouvée dans l'archive « ${file.name} ».`
      );
    }
    if (
      (extracted.consoleId === 'n64' ||
        extracted.consoleId === 'ps1' ||
        extracted.consoleId === 'psp') &&
      !isNativeAndroid()
    ) {
      throw new AndroidOnlyConsoleError(
        extracted.consoleId,
        extracted.consoleId === 'psp'
          ? "Les jeux PSP nécessitent le moteur natif OpenGL ES 3 de l'application Android SéROM."
          : extracted.consoleId === 'ps1'
            ? "Les jeux PlayStation 1 nécessitent le moteur natif ARM64 de l'application Android SéROM."
            : "Les cartouches Nintendo 64 nécessitent le moteur natif 60 ips de l'application Android SéROM."
      );
    }
    validateRomBinary(extracted.consoleId, extracted.romData, extracted.fileName);
    const title = cleanRomTitle(extracted.fileName);
    return {
      title,
      fileName: extracted.fileName,
      consoleId: extracted.consoleId,
      romData: extracted.romData,
      accentHue: computeTitleHue(title),
    };
  }

  const consoleId = detectConsoleFromFileName(file.name);
  if (!consoleId) {
    throw new Error(
      `Format non reconnu pour « ${file.name} ». Consultez Réglages → Consoles pour les formats acceptés.`
    );
  }
  if (
    (consoleId === 'n64' || consoleId === 'ps1' || consoleId === 'psp') &&
    !isNativeAndroid()
  ) {
    throw new AndroidOnlyConsoleError(
      consoleId,
      consoleId === 'psp'
        ? "Les jeux PSP (.iso / .cso / .chd / .pbp) nécessitent le moteur natif OpenGL ES 3 de l'application Android SéROM."
        : consoleId === 'ps1'
          ? "Les jeux PlayStation 1 (.chd / .pbp / .cue / .m3u) nécessitent le moteur natif ARM64 de l'application Android SéROM."
          : "Les cartouches Nintendo 64 (.z64 / .n64 / .v64) nécessitent le moteur natif 60 ips de l'application Android SéROM."
    );
  }

  const maxBytes = MAX_ROM_BYTES_BY_CONSOLE[consoleId];
  if (buffer.byteLength > maxBytes) {
    const maxMo = Math.round(maxBytes / (1024 * 1024));
    throw new Error(
      `Cartouche trop volumineuse (limite de sécurité : ${maxMo} Mo pour ${consoleId.toUpperCase()}).`
    );
  }

  validateRomBinary(consoleId, buffer, file.name);

  const title = cleanRomTitle(file.name);
  return {
    title,
    fileName: file.name,
    consoleId,
    romData: buffer,
    accentHue: computeTitleHue(title),
  };
}

/**
 * Normalise une sauvegarde importée (.sav, .srm ou .dsv DeSmuME/DraStic).
 * Pour les fichiers .dsv, retire proprement le pied de page DeSmuME afin
 * d'obtenir un fichier .sav brut compatible melonDS (Web & Android).
 */
export async function normalizeImportedSram(file: File): Promise<Blob> {
  if (!file.name.toLowerCase().endsWith('.dsv')) {
    return file;
  }
  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  const marker = '|<--Snip above here';
  const tailStart = Math.max(0, bytes.byteLength - 256);
  const tailText = new TextDecoder('ascii').decode(bytes.subarray(tailStart));
  const idx = tailText.indexOf(marker);
  if (idx > 0) {
    const rawEnd = tailStart + idx;
    return new Blob([bytes.subarray(0, rawEnd)], {
      type: 'application/octet-stream',
    });
  }
  return new Blob([buffer], { type: 'application/octet-stream' });
}

/** Redimensionne et compresse une jaquette importée en data URL légère */
export async function imageFileToCoverDataUrl(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const maxDim = 640;
  const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Impossible de traiter cette image.');
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  return canvas.toDataURL('image/webp', 0.86);
}
