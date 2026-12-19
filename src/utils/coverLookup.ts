/**
 * @author Thomas Perrot <thomas.perrot35@gmail.com>
 * @copyright Copyright (c) 2026 Thomas Perrot. All rights reserved.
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
    .replace(/\.(gb|gbc|gba|nds|nes|sfc|smc|md|gen|smd|gg|z64|n64|v64|png|zip|7z)$/i, '')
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
    lower.includes('(proto')
  ) {
    bonus -= 0.025;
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

/** Trouve le meilleur nom de fichier .png dans l'index libretro pour un titre donné */
function findBestMatchInIndex(
  queries: string[],
  index: string[]
): string | null {
  const normalizedQueries = queries
    .map(normalizeForMatch)
    .filter((q) => q.length >= 2);
  if (normalizedQueries.length === 0) return null;

  let bestName: string | null = null;
  let bestScore = 0;

  for (const candidate of index) {
    const normCand = normalizeForMatch(candidate);
    if (!normCand) continue;
    const candTokens = tokenize(normCand);
    const candSet = new Set(candTokens);

    for (const q of normalizedQueries) {
      let score = 0;

      if (normCand === q) {
        score = 1.0;
      } else {
        const qTokens = tokenize(q);
        if (qTokens.length === 0) continue;

        let matched = 0;
        for (const qt of qTokens) {
          if (candSet.has(qt)) {
            matched += 1;
          } else if (
            qt.length >= 4 &&
            candTokens.some((ct) => ct.startsWith(qt) || qt.startsWith(ct))
          ) {
            matched += 0.7;
          }
        }

        if (matched === 0) continue;

        const recall = matched / qTokens.length;
        const precision = matched / Math.max(candTokens.length, 1);
        score = recall * 0.68 + precision * 0.32;

        if (normCand.startsWith(q) || q.startsWith(normCand)) {
          score += 0.14;
        }
      }

      const total = score + regionBonus(candidate);
      if (total > bestScore) {
        bestScore = total;
        bestName = candidate;
      }
    }
  }

  // Seuil de confiance minimum pour éviter les jaquettes hors-sujet
  return bestScore >= 0.72 ? bestName : null;
}

/** Télécharge une image distante et la compresse en Data URL WebP légère pour stockage local */
async function fetchImageAsCoverDataUrl(url: string): Promise<string | null> {
  const res = await fetch(url, { mode: 'cors' });
  if (!res.ok) return null;
  const blob = await res.blob();
  if (!blob || blob.size === 0) return null;

  const bitmap = await createImageBitmap(blob);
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
    fileName.replace(/\.(gb|gbc|gba|nds|nes|sfc|smc|md|gen|smd|gg|z64|n64|v64|zip|7z)$/i, '')
  );
  if (rawBase && rawBase.includes('(')) {
    try {
      const direct = await fetchImageAsCoverDataUrl(
        rawBoxartUrl(consoleId, `${rawBase}.png`)
      );
      if (direct) return direct;
    } catch {
      // Poursuivre vers la recherche sur l'index
    }
  }

  // 2) Recherche intelligente dans l'index libretro du système (mis en cache 30 jours)
  try {
    const index = await loadBoxartIndex(consoleId);
    if (index.length === 0) return null;

    const bestMatch = findBestMatchInIndex([title, rawBase], index);
    if (!bestMatch) return null;

    return await fetchImageAsCoverDataUrl(rawBoxartUrl(consoleId, bestMatch));
  } catch {
    return null;
  }
}
