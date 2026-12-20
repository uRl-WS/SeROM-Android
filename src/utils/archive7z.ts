/**
 * @author Thomas Perrot <thomas.perrot35@gmail.com>
 * @copyright Copyright (c) 2026 Thomas Perrot. All rights reserved.
 * @license GPL-3.0-or-later
 *
 * Décompression client Web uniquement via `7z-wasm` (7-Zip : GNU LGPL v2.1+ avec restriction unRAR).
 * Conformément à la licence unRAR d'Alexander Roshal : le code unRAR inclus dans 7z-wasm ne peut pas
 * être utilisé pour recréer l'algorithme de compression RAR ni développer un archiveur compatible RAR (WinRAR).
 * Ce module est automatiquement exclu du build Android (`VITE_TARGET=android`).
 */

import SevenZip from '7z-wasm';
import wasmUrl from '7z-wasm/7zz.wasm?url';
import type { ConsoleId } from '../types/serom';

export interface ExtractedArchiveRom {
  fileName: string;
  consoleId: ConsoleId;
  romData: ArrayBuffer;
}

interface ParsedEntry {
  path: string;
  size: number;
  isFolder: boolean;
}

/** Parse la sortie technique de `7zz l -slt` */
function parseSltEntries(lines: string[]): ParsedEntry[] {
  const entries: ParsedEntry[] = [];
  let inListing = false;
  let current: Partial<ParsedEntry> | null = null;

  const flush = () => {
    if (current?.path) {
      entries.push({
        path: current.path,
        size: current.size ?? 0,
        isFolder: Boolean(current.isFolder),
      });
    }
    current = null;
  };

  for (const rawLine of lines) {
    const line = rawLine.trimEnd();
    if (line === '----------') {
      inListing = true;
      continue;
    }
    if (!inListing) continue;

    if (line === '') {
      flush();
      continue;
    }

    if (line.startsWith('Path = ')) {
      current = { path: line.slice(7) };
    } else if (current && line.startsWith('Size = ')) {
      const parsed = Number.parseInt(line.slice(7).trim(), 10);
      if (Number.isFinite(parsed) && parsed >= 0) {
        current.size = parsed;
      }
    } else if (current && line.startsWith('Folder = ')) {
      current.isFolder = line.slice(9).trim() === '+';
    }
  }
  flush();

  return entries;
}

/**
 * Extrait de manière sécurisée la première ROM (.gb, .gbc, .gba, .nds)
 * contenue dans une archive .7z côté client, avec contrôle de taille
 * avant et après extraction (protection anti-bombe).
 */
export async function extractRomFrom7z(
  buffer: ArrayBuffer,
  detectConsole: (fileName: string) => ConsoleId | null,
  maxBytesByConsole: Record<ConsoleId, number>
): Promise<ExtractedArchiveRom | null> {
  const stdoutLines: string[] = [];

  const sevenZip = await SevenZip({
    locateFile: (path) => (path.endsWith('.wasm') ? wasmUrl : path),
    print: (line) => stdoutLines.push(line),
    printErr: () => {
      // Silencieux : les erreurs sont gérées par la logique métier
    },
  });

  const workDir = '/serom_7z';
  const outDir = `${workDir}/out`;
  const archivePath = `${workDir}/input.7z`;

  const cleanup = () => {
    try {
      const outFiles = sevenZip.FS.readdir(outDir);
      for (const name of outFiles) {
        if (name !== '.' && name !== '..') {
          try {
            sevenZip.FS.unlink(`${outDir}/${name}`);
          } catch {
            // Ignorer
          }
        }
      }
      sevenZip.FS.rmdir(outDir);
    } catch {
      // Ignorer
    }
    try {
      sevenZip.FS.unlink(archivePath);
    } catch {
      // Ignorer
    }
    try {
      sevenZip.FS.rmdir(workDir);
    } catch {
      // Ignorer
    }
  };

  try {
    sevenZip.FS.mkdir(workDir);
    sevenZip.FS.mkdir(outDir);
    sevenZip.FS.writeFile(archivePath, new Uint8Array(buffer));

    // 1) Inspecter le contenu sans rien décompresser
    sevenZip.callMain(['l', '-slt', archivePath]);
    const entries = parseSltEntries(stdoutLines);

    let target: { entry: ParsedEntry; baseName: string; consoleId: ConsoleId } | null =
      null;
    for (const entry of entries) {
      if (entry.isFolder) continue;
      const baseName = entry.path.split(/[\\/]/).pop() ?? entry.path;
      const consoleId = detectConsole(baseName);
      if (consoleId) {
        target = { entry, baseName, consoleId };
        break;
      }
    }

    if (!target) {
      return null;
    }

    const maxBytes = maxBytesByConsole[target.consoleId];
    if (target.entry.size > maxBytes) {
      const maxMo = Math.round(maxBytes / (1024 * 1024));
      throw new Error(
        `Fichier trop volumineux dans l'archive (limite de sécurité : ${maxMo} Mo pour ${target.consoleId.toUpperCase()}).`
      );
    }

    // 2) Extraire uniquement la ROM ciblée (jamais les autres fichiers de l'archive)
    sevenZip.callMain([
      'e',
      '-y',
      `-o${outDir}`,
      archivePath,
      target.entry.path,
    ]);

    const extractedNames = sevenZip.FS.readdir(outDir).filter(
      (n) => n !== '.' && n !== '..'
    );
    const extractedName = extractedNames.find((n) => detectConsole(n) !== null);
    if (!extractedName) {
      return null;
    }

    const rawBytes = sevenZip.FS.readFile(`${outDir}/${extractedName}`, {
      encoding: 'binary',
    });

    if (rawBytes.byteLength === 0) {
      throw new Error("Le fichier extrait de l'archive .7z est vide.");
    }
    if (rawBytes.byteLength > maxBytes) {
      const maxMo = Math.round(maxBytes / (1024 * 1024));
      throw new Error(
        `Taille décompressée excessive (limite de sécurité : ${maxMo} Mo).`
      );
    }

    const copy = new Uint8Array(rawBytes.byteLength);
    copy.set(rawBytes);

    return {
      fileName: target.baseName,
      consoleId: target.consoleId,
      romData: copy.buffer,
    };
  } finally {
    cleanup();
  }
}
