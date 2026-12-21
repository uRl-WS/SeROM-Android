/**
 * @author Thomas Perrot <thomas.perrot35@gmail.com>
 * @copyright Copyright (c) 2026 Thomas Perrot.
 * @license GPL-3.0-or-later
 *
 * Audite un bundle Android (.aab) ou un APK (.apk) compilé :
 * 1) Vérifie que chaque bibliothèque native .so (arm64-v8a) a tous ses segments
 *    ELF64 PT_LOAD alignés sur 16 Ko (0x4000) pour Android 15+/16.
 * 2) Vérifie que chaque .so a été compilée avec un NDK moderne (clang >= 17 / NDK r26+),
 *    éliminant l'alerte Play Console « ancienne version du NDK ».
 * 3) Vérifie qu'aucun fichier .wasm Web n'a fuité dans le bundle Android.
 */

import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const DEFAULT_AAB = path.resolve(
  process.cwd(),
  'android/app/build/outputs/bundle/release/app-release.aab'
);

function parseZipEntries(buffer) {
  const view = new DataView(buffer.buffer, buffer.byteOffset, buffer.byteLength);
  let eocd = -1;
  for (let i = buffer.length - 22; i >= Math.max(0, buffer.length - 65557); i -= 1) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new Error('Archive ZIP/AAB invalide.');

  const totalEntries = view.getUint16(eocd + 10, true);
  let ptr = view.getUint32(eocd + 16, true);
  const out = [];

  for (let i = 0; i < totalEntries; i += 1) {
    if (view.getUint32(ptr, true) !== 0x02014b50) {
      throw new Error('Répertoire central ZIP corrompu.');
    }
    const method = view.getUint16(ptr + 10, true);
    const compSize = view.getUint32(ptr + 20, true);
    const nameLen = view.getUint16(ptr + 28, true);
    const extraLen = view.getUint16(ptr + 30, true);
    const commentLen = view.getUint16(ptr + 32, true);
    const localOff = view.getUint32(ptr + 42, true);
    const name = buffer.subarray(ptr + 46, ptr + 46 + nameLen).toString('utf8');
    ptr += 46 + nameLen + extraLen + commentLen;

    const readData = () => {
      const lName = view.getUint16(localOff + 26, true);
      const lExtra = view.getUint16(localOff + 28, true);
      const start = localOff + 30 + lName + lExtra;
      const slice = buffer.subarray(start, start + compSize);
      if (method === 0) return slice;
      if (method === 8) return zlib.inflateRawSync(slice);
      throw new Error(`Méthode ZIP ${method} non gérée pour ${name}`);
    };

    out.push({ name, readData });
  }
  return out;
}

function inspectElf(buf) {
  if (
    buf.length < 64 ||
    buf[0] !== 0x7f ||
    buf[1] !== 0x45 ||
    buf[2] !== 0x4c ||
    buf[3] !== 0x46
  ) {
    return { validElf: false, aligns: [], clangMajor: null, compiler: null };
  }
  const ePhoff = Number(buf.readBigUInt64LE(32));
  const ePhentsize = buf.readUInt16LE(54);
  const ePhnum = buf.readUInt16LE(56);
  const aligns = [];
  for (let i = 0; i < ePhnum; i += 1) {
    const off = ePhoff + i * ePhentsize;
    if (buf.readUInt32LE(off) === 1) {
      aligns.push(Number(buf.readBigUInt64LE(off + 48)));
    }
  }
  const ascii = buf.toString('latin1');
  const m = /clang version (\d+)\.(\d+)\.(\d+)/.exec(ascii);
  return {
    validElf: true,
    aligns,
    clangMajor: m ? Number(m[1]) : null,
    compiler: m ? m[0] : 'inconnu',
  };
}

function main() {
  const target = path.resolve(process.argv[2] ?? DEFAULT_AAB);
  if (!fs.existsSync(target)) {
    console.error(`Fichier introuvable : ${target}`);
    process.exit(1);
  }

  const raw = fs.readFileSync(target);
  const entries = parseZipEntries(raw);
  const soEntries = entries.filter((e) => e.name.endsWith('.so'));
  const wasmEntries = entries.filter((e) => e.name.endsWith('.wasm'));

  let failures = 0;
  console.log(`Audit 16 Ko & NDK : ${path.basename(target)} (${(raw.length / 1048576).toFixed(2)} Mo)`);
  console.log(`Bibliothèques .so : ${soEntries.length} | Fichiers .wasm : ${wasmEntries.length}`);

  if (wasmEntries.length > 0) {
    failures += 1;
    console.error(`ERREUR : fichiers .wasm détectés : ${wasmEntries.map((w) => w.name).join(', ')}`);
  }

  for (const entry of soEntries) {
    const buf = entry.readData();
    const info = inspectElf(buf);
    const alignOk = info.validElf && info.aligns.length > 0 && info.aligns.every((a) => a >= 16384);
    const ndkOk = info.clangMajor === null || info.clangMajor >= 17;
    const status = alignOk && ndkOk ? 'OK' : 'ECHEC';
    if (status !== 'OK') failures += 1;
    console.log(
      `  [${status}] ${entry.name} | align=[${info.aligns.map((a) => `0x${a.toString(16)}`).join(', ')}] | ${info.compiler}`
    );
  }

  if (failures > 0) {
    console.error(`\nAudit échoué (${failures} anomalie(s)).`);
    process.exit(1);
  }
  console.log('\nAudit 16 Ko & NDK 100 % conforme.');
}

main();
