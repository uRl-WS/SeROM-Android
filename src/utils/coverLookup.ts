/**
 * @author Thomas Perrot <thomas.perrot35@gmail.com>
 * @copyright Copyright (c) 2026 Thomas Perrot.
 * @license GPL-3.0-or-later
 */

import { getCachedBoxartIndex, saveCachedBoxartIndex } from '../storage/db';
import type { ConsoleId } from '../types/serom';

const LIBRETRO_REPO_BY_CONSOLE: Record<ConsoleId, string> = {
  gb: 'Nintendo_-_Game_Boy',
  gbc: 'Nintendo_-_Game_Boy_Color',
  gba: 'Nintendo_-_Game_Boy_Advance',
  ds: 'Nintendo_-_Nintendo_DS',
  nes: 'Nintendo_-_Nintendo_Entertainment_System',
  snes: 'Nintendo_-_Super_Nintendo_Entertainment_System',
  md: 'Sega_-_Mega_Drive_-_Genesis',
  gg: 'Sega_-_Game_Gear',
  n64: 'Nintendo_-_Nintendo_64',
  ps1: 'Sony_-_PlayStation',
  psp: 'Sony_-_PlayStation_Portable',
};

const inFlightIndexFetches = new Map<ConsoleId, Promise<string[]>>();

/** Remplace les caractères interdits par la convention libretro-thumbnails */
function sanitizeLibretroName(name: string): string {
  return name.replace(/[&*/:`<>?\\|"]/g, '_').trim();
}

function rawBoxartUrl(consoleId: ConsoleId, fileNamePng: string): string {
  const repo = LIBRETRO_REPO_BY_CONSOLE[consoleId];
  return `https://raw.githubusercontent.com/libretro-thumbnails/${repo}/master/Named_Boxarts/${encodeURIComponent(
    fileNamePng
  )}`;
}

/** Normalise une chaîne pour le matching flou (sans accents ni ponctuation) */
function normalizeForMatch(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\.(gb|gbc|gba|nds|nes|sfc|smc|md|gen|smd|gg|z64|n64|v64|chd|pbp|cue|m3u|iso|cso|png|zip|7z)$/i, '')
    .replace(/\([^)]*\)/g, ' ')
    .replace(/\[[^\]]*\]/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/** Extrait des mots-clés pertinents */
function tokenize(normalized: string): string[] {
  return normalized.split(/\s+/).filter((t) => t.length > 0);
}

/** Score de préférence de région (France / Europe en priorité, éditions standard avant variantes) */
function regionBonus(fullFileName: string): number {
  const lower = fullFileName.toLowerCase();
  let bonus = 0.03;
  if (lower.includes('(france')) bonus = 0.12;
  else if (lower.includes('(europe') || lower.includes('europe)')) bonus = 0.1;
  else if (lower.includes('(usa, europe)') || lower.includes('(world)')) bonus = 0.09;
  else if (lower.includes('(usa')) bonus = 0.06;
  else if (lower.includes('(japan')) bonus = 0.01;

  if (
    lower.includes('(alternate') ||
    lower.includes('(beta') ||
    lower.includes('(demo') ||
    lower.includes('(proto') ||
    lower.includes('(debug') ||
    lower.includes('(sample') ||
    lower.includes('(kiosk')
  ) {
    bonus -= 0.025;
  }
  if (
    lower.includes('(gamecube') ||
    lower.includes('(virtual console') ||
    lower.includes('(switch online') ||
    lower.includes('(wii') ||
    lower.includes('(3ds') ||
    lower.includes('(collection') ||
    lower.includes('(collector')
  ) {
    bonus -= 0.018;
  }
  if (lower.includes('(rev ') || /\(v\d+\.\d+/i.test(lower)) {
    bonus -= 0.005;
  }
  return bonus;
}

/** Charge l'index des jaquettes du dépôt libretro-thumbnails (mis en cache 30 j en local) */
async function loadBoxartIndex(consoleId: ConsoleId): Promise<string[]> {
  const cached = await getCachedBoxartIndex(consoleId);
  if (cached && cached.length > 0) return cached;

  const existing = inFlightIndexFetches.get(consoleId);
  if (existing) return existing;

  const promise = (async () => {
    const repo = LIBRETRO_REPO_BY_CONSOLE[consoleId];
    const rootRes = await fetch(
      `https://api.github.com/repos/libretro-thumbnails/${repo}/git/trees/master`
    );
    if (!rootRes.ok) {
      throw new Error(`Index indisponible (${rootRes.status})`);
    }
    const rootJson = (await rootRes.json()) as {
      tree?: { path: string; url: string }[];
    };
    const boxDir = rootJson.tree?.find((e) => e.path === 'Named_Boxarts');
    if (!boxDir?.url) return [];

    const subRes = await fetch(boxDir.url);
    if (!subRes.ok) {
      throw new Error(`Liste jaquettes indisponible (${subRes.status})`);
    }
    const subJson = (await subRes.json()) as {
      tree?: { path: string }[];
    };
    const names = (subJson.tree ?? [])
      .map((e) => e.path)
      .filter((p) => p.toLowerCase().endsWith('.png'));

    if (names.length > 0) {
      await saveCachedBoxartIndex(consoleId, names);
    }
    return names;
  })();

  inFlightIndexFetches.set(consoleId, promise);
  try {
    return await promise;
  } finally {
    inFlightIndexFetches.delete(consoleId);
  }
}

/** Détecte les jetons numériques / chiffres romains d'épisode (ex. 2, 3, 64, ii, vii, viii, ix) */
const SEQUEL_TOKEN_REGEX =
  /^(?:\d+|i|ii|iii|iv|v|vi|vii|viii|ix|x|xi|xii|xiii|xiv|xv)$/;

function isSequelToken(token: string): boolean {
  return SEQUEL_TOKEN_REGEX.test(token);
}

/** Retourne les meilleurs noms de fichiers .png dans l'index libretro pour un titre donné */
function findTopMatchesInIndex(
  queries: string[],
  index: string[],
  maxResults = 3
): string[] {
  const normalizedQueries = queries
    .map(normalizeForMatch)
    .filter((q) => q.length >= 2);
  if (normalizedQueries.length === 0) return [];

  const scored: Array<{ name: string; score: number }> = [];

  for (const candidate of index) {
    const normCand = normalizeForMatch(candidate);
    if (!normCand) continue;
    const candTokens = tokenize(normCand);
    const candSet = new Set(candTokens);

    let bestForCandidate = 0;

    for (const q of normalizedQueries) {
      let score = 0;

      if (normCand === q) {
        // Une correspondance exacte domine toujours toute correspondance partielle
        score = 1.25;
      } else {
        const qTokens = tokenize(q);
        if (qTokens.length === 0) continue;

        let matched = 0;
        let sequelMismatch = false;
        for (const qt of qTokens) {
          if (candSet.has(qt)) {
            matched += 1;
          } else if (isSequelToken(qt)) {
            // Un numéro d'épisode (ex. VIII vs VII, 2 vs 3) ne doit jamais matcher par préfixe
            sequelMismatch = true;
          } else if (
            qt.length >= 4 &&
            candTokens.some(
              (ct) => !isSequelToken(ct) && (ct.startsWith(qt) || qt.startsWith(ct))
            )
          ) {
            matched += 0.7;
          }
        }

        if (matched === 0) continue;

        const recall = matched / qTokens.length;
        const precision = matched / Math.max(candTokens.length, 1);
        score = recall * 0.68 + precision * 0.32;

        // Bonus préfixe uniquement sur frontière de mot entière (jamais "vii" dans "viii")
        if (
          normCand.startsWith(`${q} `) ||
          q.startsWith(`${normCand} `)
        ) {
          score += 0.1;
        }

        if (sequelMismatch) {
          score -= 0.45;
        }

        // Un match flou reste toujours strictement inférieur à un match exact (1.25)
        score = Math.min(score, 0.95);
      }

      const total = score + regionBonus(candidate);
      if (total > bestForCandidate) {
        bestForCandidate = total;
      }
    }

    // Seuil de confiance minimum pour éviter les jaquettes hors-sujet
    if (bestForCandidate >= 0.72) {
      scored.push({ name: candidate, score: bestForCandidate });
    }
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, maxResults).map((item) => item.name);
}

function hasImageSignature(bytes: Uint8Array): boolean {
  if (bytes.byteLength < 8) return false;
  // PNG
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47
  ) {
    return true;
  }
  // JPEG
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return true;
  }
  // GIF
  if (
    bytes[0] === 0x47 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x38
  ) {
    return true;
  }
  // WebP ("RIFF....WEBP")
  if (
    bytes.byteLength >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return true;
  }
  return false;
}

/**
 * Détecte un lien symbolique Git dans les dépôts libretro-thumbnails :
 * GitHub renvoie un texte brut (< 512 o) contenant le nom du vrai .png cible
 * (ex. toutes les variantes "(Rev 1)", "(Rev 2)", etc.).
 */
async function resolveLibretroSymlinkTarget(blob: Blob): Promise<string | null> {
  if (blob.size === 0 || blob.size > 512) return null;
  const bytes = new Uint8Array(await blob.arrayBuffer());
  if (hasImageSignature(bytes)) return null;

  const rawText = new TextDecoder('utf-8').decode(bytes).trim();
  if (!rawText || rawText.includes('\n') || rawText.includes('\r')) return null;
  if (rawText.includes('..') || /^https?:\/\//i.test(rawText)) return null;

  const cleaned = rawText
    .replace(/^\.\//, '')
    .replace(/^Named_Boxarts\//i, '')
    .trim();
  if (!/\.(png|jpe?g|webp)$/i.test(cleaned) || cleaned.includes('/')) {
    return null;
  }
  return cleaned;
}

/** Télécharge une image distante (en suivant les liens symboliques Git) et la compresse en WebP local */
async function fetchImageAsCoverDataUrl(
  consoleId: ConsoleId,
  fileNamePng: string,
  depth = 0
): Promise<string | null> {
  if (depth > 3) return null;
  const res = await fetch(rawBoxartUrl(consoleId, fileNamePng), { mode: 'cors' });
  if (!res.ok) return null;
  const blob = await res.blob();
  if (!blob || blob.size === 0) return null;

  const symlinkTarget = await resolveLibretroSymlinkTarget(blob);
  if (symlinkTarget && symlinkTarget !== fileNamePng) {
    return fetchImageAsCoverDataUrl(consoleId, symlinkTarget, depth + 1);
  }

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(blob);
  } catch {
    return null;
  }

  const maxDim = 560;
  const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    bitmap.close();
    return null;
  }
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  return canvas.toDataURL('image/webp', 0.85);
}

/**
 * Recherche automatiquement la jaquette officielle d'une ROM via libretro-thumbnails
 * (100 % côté client, sans clé API) et la retourne en Data URL prête à être enregistrée en local.
 */
export async function lookupRomCover(params: {
  consoleId: ConsoleId;
  title: string;
  fileName: string;
}): Promise<string | null> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return null;
  }

  const { consoleId, title, fileName } = params;

  // 1) Essai direct ultra-rapide si le nom de fichier suit déjà la nomenclature No-Intro
  const rawBase = sanitizeLibretroName(
    fileName.replace(
      /\.(gb|gbc|gba|nds|nes|sfc|smc|md|gen|smd|gg|z64|n64|v64|chd|pbp|cue|m3u|zip|7z)$/i,
      ''
    )
  );
  if (rawBase && rawBase.includes('(')) {
    try {
      const direct = await fetchImageAsCoverDataUrl(consoleId, `${rawBase}.png`);
      if (direct) return direct;
    } catch {
      // Poursuivre vers la recherche sur l'index
    }
  }

  // 2) Recherche intelligente dans l'index libretro du système (mis en cache 30 jours)
  try {
    const index = await loadBoxartIndex(consoleId);
    if (index.length === 0) return null;

    const topMatches = findTopMatchesInIndex([title, rawBase], index, 3);
    for (const match of topMatches) {
      try {
        const cover = await fetchImageAsCoverDataUrl(consoleId, match);
        if (cover) return cover;
      } catch {
        // Essayer le candidat suivant
      }
    }
    return null;
  } catch {
    return null;
  }
}
