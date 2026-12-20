/**
 * @author Thomas Perrot <thomas.perrot35@gmail.com>
 * @copyright Copyright (c) 2026 Thomas Perrot. All rights reserved.
 * @license GPL-3.0-or-later
 */

import type { CheatFormat } from '../types/serom';

export interface ParsedCheatItem {
  title: string;
  code: string;
  format: CheatFormat;
  enabled: boolean;
}

/** Normalise un code multi-lignes en chaîne propre compatible Libretro (`+` entre lignes) */
export function normalizeCheatCode(raw: string): string {
  const lines = raw
    .split(/\r?\n/)
    .map((line) => line.trim().replace(/\s+/g, ' '))
    .filter(Boolean);
  return lines.join('+').toUpperCase();
}

/** Détecte automatiquement le format d'un code de triche saisi à la main */
export function detectCheatFormat(rawCode: string): CheatFormat {
  const cleaned = rawCode.trim().toUpperCase();
  if (/^[A-Z0-9]{3,4}-[A-Z0-9]{3,4}(-[A-Z0-9]{3,4})?/.test(cleaned)) {
    return 'game-genie';
  }
  if (/^[0-9A-F]{8}[\s:+][0-9A-F]{8}/.test(cleaned)) {
    return 'action-replay';
  }
  if (/^[0-9A-F]{8}[\s:+][0-9A-F]{4}/.test(cleaned)) {
    return 'gameshark';
  }
  if (/^[0-9A-F]{6,8}/.test(cleaned)) {
    return 'gameshark';
  }
  return 'raw';
}

/** Libellé court d'affichage pour un badge de format de code */
export function formatCheatBadge(format: CheatFormat): string {
  switch (format) {
    case 'action-replay':
      return 'Action Replay';
    case 'gameshark':
      return 'GameShark';
    case 'game-genie':
      return 'Game Genie';
    case 'cht':
      return '.cht';
    default:
      return 'Code';
  }
}

function unquoteIniValue(raw: string): string {
  const trimmed = raw.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1).replace(/\\"/g, '"');
  }
  return trimmed;
}

/**
 * Parse un fichier `.cht` au format RetroArch / libretro-database :
 *   cheats = N
 *   cheat0_desc = "Vies infinies"
 *   cheat0_code = "82024042 0063"
 *   cheat0_enable = false
 */
export function parseChtFile(text: string): ParsedCheatItem[] {
  const byIndex = new Map<
    number,
    { desc?: string; code?: string; enable?: boolean }
  >();

  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#') || line.startsWith(';')) continue;
    const match = /^cheat(\d+)_(desc|code|enable)\s*=\s*(.+)$/i.exec(line);
    if (!match) continue;
    const idx = Number.parseInt(match[1], 10);
    const field = match[2].toLowerCase();
    const val = unquoteIniValue(match[3]);
    const current = byIndex.get(idx) ?? {};
    if (field === 'desc') {
      current.desc = val;
    } else if (field === 'code') {
      current.code = val;
    } else if (field === 'enable') {
      current.enable = val.toLowerCase() === 'true' || val === '1';
    }
    byIndex.set(idx, current);
  }

  const orderedIndices = Array.from(byIndex.keys()).sort((a, b) => a - b);
  const results: ParsedCheatItem[] = [];

  for (const idx of orderedIndices) {
    const item = byIndex.get(idx);
    if (!item?.code) continue;
    const normalized = normalizeCheatCode(item.code);
    if (!normalized) continue;
    results.push({
      title: (item.desc || `Code #${idx + 1}`).trim(),
      code: normalized,
      format: 'cht',
      // Toujours désactivés à l'import pour éviter un freeze involontaire au lancement
      enabled: false,
    });
  }

  return results;
}
