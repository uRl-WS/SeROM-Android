/**
 * @author Thomas Perrot <thomas.perrot35@gmail.com>
 * @copyright Copyright (c) 2026 Thomas Perrot.
 * @license GPL-3.0-or-later
 */

import type { ConsoleId } from '../types/serom';

export interface WebDemoGame {
  id: 'tobu-tobu-girl-dx' | 'glacia-dungeon';
  title: string;
  consoleId: ConsoleId;
  fileName: string;
  url: string;
  accentHue: number;
  licenseLabel: string;
  repoUrl: string;
}

/**
 * Jeux indépendants libres (homebrew) réservés UNIQUEMENT à la démo Web `serom.app/play`.
 * Ce module et `public/demos/` sont totalement exclus du build Android (`VITE_TARGET=android`).
 */
export const WEB_DEMO_GAMES: readonly WebDemoGame[] = [
  {
    id: 'tobu-tobu-girl-dx',
    title: 'Tobu Tobu Girl Deluxe',
    consoleId: 'gbc',
    fileName: 'tobu-tobu-girl-dx.gbc',
    url: '/demos/tobu-tobu-girl-dx.gbc',
    accentHue: 325,
    licenseLabel: 'MIT / CC BY 4.0',
    repoUrl: 'https://github.com/SimonLarsen/tobutobugirl-dx',
  },
  {
    id: 'glacia-dungeon',
    title: 'Glacia Dungeon',
    consoleId: 'gba',
    fileName: 'glacia-dungeon.gba',
    url: '/demos/glacia-dungeon.gba',
    accentHue: 198,
    licenseLabel: 'GPLv3',
    repoUrl: 'https://github.com/NotImplementedLife/GlaciaDungeon',
  },
];
