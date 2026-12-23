/**
 * @author Thomas Perrot <thomas.perrot35@gmail.com>
 * @copyright Copyright (c) 2026 Thomas Perrot.
 * @license GPL-3.0-or-later
 *
 * Télécharge les 8 cœurs Libretro ARM64 (arm64-v8a) haute performance et
 * 100 % compatibles distribution commerciale Google Play Store, puis vérifie
 * l'alignement ELF 16 KB (exigence Android 15+/16) de chaque binaire .so.
 */

import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

/** Extrait un fichier ciblé d'une archive ZIP sans dépendance shell (insensible aux accents dans les chemins) */
function extractSingleFileFromZip(zipBuffer, expectedFileName) {
  let offset = 0;
  while (offset + 30 <= zipBuffer.length) {
    const sig = zipBuffer.readUInt32LE(offset);
    if (sig !== 0x04034b50) break;
    const method = zipBuffer.readUInt16LE(offset + 8);
    const compSize = zipBuffer.readUInt32LE(offset + 18);
    const nameLen = zipBuffer.readUInt16LE(offset + 26);
    const extraLen = zipBuffer.readUInt16LE(offset + 28);
    const name = zipBuffer
      .subarray(offset + 30, offset + 30 + nameLen)
      .toString('utf8');
    const dataStart = offset + 30 + nameLen + extraLen;
    const dataEnd = dataStart + compSize;
    if (path.basename(name) === expectedFileName) {
      const slice = zipBuffer.subarray(dataStart, dataEnd);
      if (method === 0) return Buffer.from(slice);
      if (method === 8) return zlib.inflateRawSync(slice);
      throw new Error(`Méthode ZIP non prise en charge (${method}).`);
    }
    offset = dataEnd;
  }
  return null;
}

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
  {
    id: 'pcsx_rearmed',
    license: 'GPLv2+',
    consoles: 'PlayStation 1 (ARM64)',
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
  const requested = process.argv.slice(2).filter((a) => !a.startsWith('-'));
  const targets =
    requested.length > 0
      ? CORES.filter((c) => requested.includes(c.id))
      : CORES;
  if (targets.length === 0) {
    throw new Error(`Aucun cœur correspondant à : ${requested.join(', ')}`);
  }
  for (const core of targets) {
    const zipUrl = `${BUILDBOT_BASE}/${core.id}_libretro_android.so.zip`;
    const outPath = path.join(OUT_DIR, `lib${core.id}_libretro_android.so`);

    process.stdout.write(`Téléchargement ${core.id} (${core.consoles})... `);
    const res = await fetch(zipUrl);
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} pour ${zipUrl}`);
    }
    const arr = Buffer.from(await res.arrayBuffer());
    const extractedName = `${core.id}_libretro_android.so`;
    const soBuffer = extractSingleFileFromZip(arr, extractedName);
    if (!soBuffer) {
      throw new Error(
        `Fichier ${extractedName} introuvable dans l'archive ZIP.`
      );
    }

    const elf = checkElf16Kb(soBuffer);
    if (!elf.ok) {
      throw new Error(
        `Échec conformité Android 15+ : ${core.id} n'est pas aligné 16 KB (${elf.aligns.join(', ')}).`
      );
    }

    fs.writeFileSync(outPath, soBuffer);

    const mb = (soBuffer.length / (1024 * 1024)).toFixed(2);
    console.log(`OK (${mb} Mo · ${core.license} · 16 KB vérifié)`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
