/**
 * @author Thomas Perrot <thomas.perrot35@gmail.com>
 * @copyright Copyright (c) 2026 Thomas Perrot. All rights reserved.
 * @license GPL-3.0-or-later
 *
 * Télécharge les 7 cœurs Libretro ARM64 (arm64-v8a) haute performance et
 * 100 % compatibles distribution commerciale Google Play Store, puis vérifie
 * l'alignement ELF 16 KB (exigence Android 15+/16) de chaque binaire .so.
 */

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const BUILDBOT_BASE =
  'https://buildbot.libretro.com/nightly/android/latest/arm64-v8a';

const CORES = [
  { id: 'mgba', license: 'MPL-2.0', consoles: 'GB / GBC / GBA' },
  { id: 'melondsds', license: 'GPLv3+', consoles: 'Nintendo DS (JIT ARM64)' },
  { id: 'fceumm', license: 'GPLv2+', consoles: 'NES' },
  { id: 'mednafen_supafaust', license: 'GPLv2+', consoles: 'SNES (ARM64 rapide)' },
  { id: 'blastem', license: 'GPLv3+', consoles: 'Mega Drive' },
  { id: 'gearsystem', license: 'GPLv3+', consoles: 'Game Gear' },
  {
    id: 'mupen64plus_next_gles3',
    license: 'GPLv2+',
    consoles: 'Nintendo 64 (GLES3 / ARM64)',
  },
];

const OUT_DIR = path.resolve(
  process.cwd(),
  'android/app/src/main/jniLibs/arm64-v8a'
);

function checkElf16Kb(buffer) {
  if (
    buffer.length < 64 ||
    buffer[0] !== 0x7f ||
    buffer[1] !== 0x45 ||
    buffer[2] !== 0x4c ||
    buffer[3] !== 0x46
  ) {
    return { ok: false, aligns: [] };
  }
  const ePhoff = Number(buffer.readBigUInt64LE(32));
  const ePhentsize = buffer.readUInt16LE(54);
  const ePhnum = buffer.readUInt16LE(56);
  const aligns = [];
  for (let i = 0; i < ePhnum; i += 1) {
    const off = ePhoff + i * ePhentsize;
    const pType = buffer.readUInt32LE(off);
    if (pType === 1) {
      const pAlign = Number(buffer.readBigUInt64LE(off + 48));
      aligns.push(pAlign);
    }
  }
  return {
    ok: aligns.length > 0 && aligns.every((a) => a >= 16384),
    aligns,
  };
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const tmpDir = path.join(OUT_DIR, '.tmp-fetch');
  fs.mkdirSync(tmpDir, { recursive: true });

  try {
    for (const core of CORES) {
      const zipUrl = `${BUILDBOT_BASE}/${core.id}_libretro_android.so.zip`;
      const zipPath = path.join(tmpDir, `${core.id}.zip`);
      const outPath = path.join(OUT_DIR, `lib${core.id}_libretro_android.so`);

      process.stdout.write(`Téléchargement ${core.id} (${core.consoles})... `);
      const res = await fetch(zipUrl);
      if (!res.ok) {
        throw new Error(`HTTP ${res.status} pour ${zipUrl}`);
      }
      const arr = Buffer.from(await res.arrayBuffer());
      fs.writeFileSync(zipPath, arr);

      // Extraction ZIP portable (PowerShell sur Windows, unzip/python ailleurs)
      if (process.platform === 'win32') {
        execFileSync(
          'powershell',
          [
            '-NoProfile',
            '-Command',
            `Expand-Archive -Path '${zipPath}' -DestinationPath '${tmpDir}' -Force`,
          ],
          { stdio: 'ignore' }
        );
      } else {
        execFileSync('unzip', ['-o', zipPath, '-d', tmpDir], {
          stdio: 'ignore',
        });
      }

      const extractedName = `${core.id}_libretro_android.so`;
      const extractedPath = path.join(tmpDir, extractedName);
      if (!fs.existsSync(extractedPath)) {
        throw new Error(`Fichier ${extractedName} introuvable après extraction.`);
      }

      const soBuffer = fs.readFileSync(extractedPath);
      const elf = checkElf16Kb(soBuffer);
      if (!elf.ok) {
        throw new Error(
          `Échec conformité Android 15+ : ${core.id} n'est pas aligné 16 KB (${elf.aligns.join(', ')}).`
        );
      }

      fs.copyFileSync(extractedPath, outPath);
      fs.unlinkSync(extractedPath);
      fs.unlinkSync(zipPath);

      const mb = (soBuffer.length / (1024 * 1024)).toFixed(2);
      console.log(`OK (${mb} Mo · ${core.license} · 16 KB vérifié)`);
    }
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
