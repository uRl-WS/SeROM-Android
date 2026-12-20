/**
 * @author Thomas Perrot <thomas.perrot35@gmail.com>
 * @copyright Copyright (c) 2026 Thomas Perrot. All rights reserved.
 * @license GPL-3.0-or-later
 */

import type { ConsoleId } from '../types/serom';

export interface ExtractedArchiveRom {
  fileName: string;
  consoleId: ConsoleId;
  romData: ArrayBuffer;
}

/**
 * Stub utilisé uniquement pour le build Capacitor Android (`VITE_TARGET=android`).
 * Sur Android, l'extraction des archives `.zip` et `.7z` est intégralement assurée
 * côté natif Kotlin par `SeromStoragePlugin` (ZipInputStream + Apache Commons Compress),
 * ce qui évite d'embarquer `7z-wasm` (LGPL + restriction unRAR incompatible GPLv3) dans l'APK/AAB.
 */
export async function extractRomFrom7z(
  _buffer: ArrayBuffer,
  _detectConsole: (fileName: string) => ConsoleId | null,
  _maxBytesByConsole: Record<ConsoleId, number>
): Promise<ExtractedArchiveRom | null> {
  return null;
}
