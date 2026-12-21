/**
 * @author Thomas Perrot <thomas.perrot35@gmail.com>
 * @copyright Copyright (c) 2026 Thomas Perrot.
 * @license GPL-3.0-or-later
 */

import {
  SeromStorage,
  isNativeAndroid,
  saveBinaryFile,
} from '../platform/nativeBridge';
import type { ConsoleId, RomMetadata, SaveStateEntry } from '../types/serom';
import { normalizeImportedSram } from '../utils/romParser';
import { createZipArchive, readZipArchive, type ZipInputEntry } from '../utils/zipArchive';
import {
  deleteSaveState,
  getAutoSaveStateId,
  listAllSaveStates,
  listAllWebSramEntries,
  listRoms,
  markRomsWithRestoredSram,
  putSaveStatesBatch,
  restoreWebSramBytes,
  saveSram,
  updateRomMetadata,
} from './db';

export const BACKUP_FORMAT_VERSION = 'serom-backup-v1' as const;

export interface BackupStateMeta {
  id: string;
  slot: number;
  label: string;
  createdAt: number;
  isAuto?: boolean;
  thumbnailDataUrl: string | null;
}

export interface BackupGameEntry {
  romId: string;
  title: string;
  fileName: string;
  consoleId: ConsoleId | null;
  hasSram: boolean;
  states: BackupStateMeta[];
}

export interface SeromBackupManifest {
  format: typeof BACKUP_FORMAT_VERSION;
  appVersion: string;
  createdAt: number;
  includeStates: boolean;
  games: BackupGameEntry[];
}

export interface BackupGameCandidate {
  romId: string;
  title: string;
  fileName: string;
  consoleId: ConsoleId | null;
  hasSram: boolean;
  sramBytes: number;
  stateCount: number;
  stateBytes: number;
  isOrphan: boolean;
}

export interface ExportBackupResult {
  saved: boolean;
  cancelled: boolean;
  sramCount: number;
  stateCount: number;
  sizeBytes: number;
  displayName?: string;
}

export interface ImportBackupResult {
  cancelled: boolean;
  sramCount: number;
  stateCount: number;
  matchedRomsCount: number;
}

export interface ImportSingleGameSaveResult {
  cancelled: boolean;
  sramImported: boolean;
  stateCount: number;
  displayName?: string;
}

function inferConsoleFromRomId(romId: string): ConsoleId | null {
  const match = /^fp_([a-z0-9]+)_/i.exec(romId);
  if (!match) return null;
  const candidate = match[1].toLowerCase();
  const valid: ConsoleId[] = [
    'gb',
    'gbc',
    'gba',
    'ds',
    'nes',
    'snes',
    'md',
    'gg',
    'n64',
  ];
  return valid.includes(candidate as ConsoleId)
    ? (candidate as ConsoleId)
    : null;
}

function formatArchiveDate(date = new Date()): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function buildCleanTitleSlug(title: string, maxLen = 48): string {
  return title
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, maxLen);
}

export function buildDefaultArchiveFileName(date = new Date()): string {
  return `SeROM-Complet-${formatArchiveDate(date)}.zip`;
}

export function buildSingleGameArchiveFileName(
  consoleId: ConsoleId,
  title: string,
  date = new Date()
): string {
  const consoleTag = consoleId.toUpperCase();
  const slug = buildCleanTitleSlug(title, 44);
  return `SeROM-${consoleTag}-${slug || 'Jeu'}-${formatArchiveDate(date)}.zip`;
}

export function buildSingleGameSramFileName(
  consoleId: ConsoleId,
  title: string
): string {
  const consoleTag = consoleId.toUpperCase();
  const slug = buildCleanTitleSlug(title, 48);
  return `SeROM-${consoleTag}-${slug || 'Jeu'}.sav`;
}

/**
 * Recense tous les jeux disposant d'au moins une sauvegarde SRAM (.sav) ou d'un
 * instantané (.state), y compris les sauvegardes conservées d'une cartouche retirée.
 */
export async function listBackupCandidates(
  roms: RomMetadata[]
): Promise<BackupGameCandidate[]> {
  const romById = new Map<string, RomMetadata>();
  for (const rom of roms) {
    romById.set(rom.id, rom);
  }

  const allStates = await listAllSaveStates();
  const statesByRom = new Map<string, SaveStateEntry[]>();
  for (const st of allStates) {
    const bucket = statesByRom.get(st.romId) ?? [];
    bucket.push(st);
    statesByRom.set(st.romId, bucket);
  }

  const sramBytesMap = new Map<string, number>();
  const stateCountMap = new Map<string, number>();
  const stateBytesMap = new Map<string, number>();

  if (isNativeAndroid()) {
    const nativeSummary = await SeromStorage.listSavedRomSummaries().catch(
      () => null
    );
    if (nativeSummary) {
      for (const id of nativeSummary.sramRomIds) {
        sramBytesMap.set(id, nativeSummary.sramBytesByRom[id] ?? 1);
      }
      for (const [id, count] of Object.entries(nativeSummary.stateCounts)) {
        stateCountMap.set(id, count);
        stateBytesMap.set(id, nativeSummary.stateBytesByRom[id] ?? 0);
      }
    }
  } else {
    const webSrams = await listAllWebSramEntries();
    for (const rec of webSrams) {
      sramBytesMap.set(rec.romId, rec.data.byteLength);
    }
    for (const [romId, list] of statesByRom.entries()) {
      stateCountMap.set(romId, list.length);
      stateBytesMap.set(
        romId,
        list.reduce((sum, item) => sum + (item.stateBlob?.size ?? 0), 0)
      );
    }
  }

  const candidateIds = new Set<string>();
  for (const rom of roms) {
    if (
      rom.hasSram ||
      sramBytesMap.has(rom.id) ||
      (stateCountMap.get(rom.id) ?? 0) > 0 ||
      (statesByRom.get(rom.id)?.length ?? 0) > 0
    ) {
      candidateIds.add(rom.id);
    }
  }
  for (const id of sramBytesMap.keys()) candidateIds.add(id);
  for (const id of stateCountMap.keys()) candidateIds.add(id);

  const candidates: BackupGameCandidate[] = [];
  for (const romId of candidateIds) {
    const rom = romById.get(romId);
    const hasSram = sramBytesMap.has(romId) || Boolean(rom?.hasSram);
    const stateCount = Math.max(
      stateCountMap.get(romId) ?? 0,
      statesByRom.get(romId)?.length ?? 0
    );
    if (!hasSram && stateCount === 0) continue;

    candidates.push({
      romId,
      title: rom?.title ?? romId,
      fileName: rom?.fileName ?? `${romId}.sav`,
      consoleId: rom?.consoleId ?? inferConsoleFromRomId(romId),
      hasSram,
      sramBytes: sramBytesMap.get(romId) ?? 0,
      stateCount,
      stateBytes: stateBytesMap.get(romId) ?? 0,
      isOrphan: !rom,
    });
  }

  return candidates.sort((a, b) => {
    if (a.isOrphan !== b.isOrphan) return a.isOrphan ? 1 : -1;
    return a.title.localeCompare(b.title, undefined, { sensitivity: 'base' });
  });
}

/**
 * Construit le manifeste JSON de l'archive à partir des jeux sélectionnés et
 * de leurs instantanés (avec miniatures pour retrouver les aperçus à la restauration).
 */
export function buildBackupManifest(options: {
  selectedIds: string[];
  candidates: BackupGameCandidate[];
  allStates: SaveStateEntry[];
  includeStates: boolean;
  appVersion?: string;
}): SeromBackupManifest {
  const {
    selectedIds,
    candidates,
    allStates,
    includeStates,
    appVersion = '1.1.1',
  } = options;

  const candidateById = new Map(candidates.map((c) => [c.romId, c]));
  const statesByRom = new Map<string, SaveStateEntry[]>();
  for (const st of allStates) {
    const bucket = statesByRom.get(st.romId) ?? [];
    bucket.push(st);
    statesByRom.set(st.romId, bucket);
  }

  const games: BackupGameEntry[] = [];
  for (const romId of selectedIds) {
    const info = candidateById.get(romId);
    if (!info) continue;
    const states = includeStates
      ? (statesByRom.get(romId) ?? []).map<BackupStateMeta>((st) => ({
          id: st.id,
          slot: st.slot,
          label: st.label,
          createdAt: st.createdAt,
          isAuto: st.isAuto,
          thumbnailDataUrl: st.thumbnailDataUrl ?? null,
        }))
      : [];

    games.push({
      romId,
      title: info.title,
      fileName: info.fileName,
      consoleId: info.consoleId,
      hasSram: info.hasSram,
      states,
    });
  }

  return {
    format: BACKUP_FORMAT_VERSION,
    appVersion,
    createdAt: Date.now(),
    includeStates,
    games,
  };
}

/**
 * Exporte en .zip les sauvegardes des jeux sélectionnés :
 * - Sur Android : assemblage ZIP en streaming disque + ACTION_CREATE_DOCUMENT.
 * - Sur Web : assemblage ZIP en mémoire + téléchargement direct.
 */
export async function exportSavesBackupArchive(options: {
  selectedIds: string[];
  candidates: BackupGameCandidate[];
  includeStates: boolean;
  customFileName?: string;
}): Promise<ExportBackupResult> {
  const { selectedIds, candidates, includeStates, customFileName } = options;
  if (selectedIds.length === 0) {
    return {
      saved: false,
      cancelled: true,
      sramCount: 0,
      stateCount: 0,
      sizeBytes: 0,
    };
  }

  const allStates = await listAllSaveStates();
  const manifest = buildBackupManifest({
    selectedIds,
    candidates,
    allStates,
    includeStates,
  });
  const fileName = customFileName || buildDefaultArchiveFileName();
  const manifestJson = JSON.stringify(manifest, null, 2);

  if (isNativeAndroid()) {
    return SeromStorage.exportSavesArchive({
      fileName,
      manifestJson,
      romIds: selectedIds,
      includeStates,
    });
  }

  // Chemin Web (IndexedDB -> ZIP standard -> téléchargement)
  const selectedSet = new Set(selectedIds);
  const zipEntries: ZipInputEntry[] = [
    {
      name: 'manifest.json',
      data: new TextEncoder().encode(manifestJson),
    },
  ];

  let sramCount = 0;
  let stateCount = 0;

  const webSrams = await listAllWebSramEntries();
  for (const sram of webSrams) {
    if (!selectedSet.has(sram.romId)) continue;
    zipEntries.push({
      name: `saves/${sram.romId}.sav`,
      data: new Uint8Array(sram.data),
    });
    sramCount += 1;
  }

  if (includeStates) {
    for (const st of allStates) {
      if (!selectedSet.has(st.romId) || !st.stateBlob || st.stateBlob.size === 0) {
        continue;
      }
      const buf = await st.stateBlob.arrayBuffer();
      zipEntries.push({
        name: `states/${st.romId}/${st.id}.state`,
        data: new Uint8Array(buf),
      });
      stateCount += 1;
    }
  }

  if (sramCount === 0 && stateCount === 0) {
    throw new Error('Aucune sauvegarde trouvée pour les jeux sélectionnés.');
  }

  const zipBytes = createZipArchive(zipEntries);
  const zipCopy = new Uint8Array(zipBytes.byteLength);
  zipCopy.set(zipBytes);
  const zipBlob = new Blob([zipCopy.buffer], { type: 'application/zip' });
  const saved = await saveBinaryFile(zipBlob, fileName, 'application/zip');

  return {
    saved: saved.saved,
    cancelled: saved.cancelled,
    sramCount,
    stateCount,
    sizeBytes: zipBytes.byteLength,
    displayName: saved.displayName,
  };
}

/**
 * Exporte en un clic l'archive .zip complète d'un seul jeu (.sav + tous ses instantanés
 * et leurs miniatures), directement réimportable depuis la fiche du jeu ou les réglages.
 */
export async function exportSingleGameBackupArchive(
  rom: RomMetadata
): Promise<ExportBackupResult> {
  const candidates = await listBackupCandidates([rom]);
  const match = candidates.find((c) => c.romId === rom.id);
  if (!match) {
    throw new Error('Aucune sauvegarde enregistrée pour ce jeu.');
  }
  return exportSavesBackupArchive({
    selectedIds: [rom.id],
    candidates: [match],
    includeStates: true,
    customFileName: buildSingleGameArchiveFileName(rom.consoleId, rom.title),
  });
}

function parseManifestSafe(raw: string | null): SeromBackupManifest | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<SeromBackupManifest>;
    if (
      parsed &&
      parsed.format === BACKUP_FORMAT_VERSION &&
      Array.isArray(parsed.games)
    ) {
      return parsed as SeromBackupManifest;
    }
  } catch {
    // Manifeste absent ou illisible : on restaure malgré tout les fichiers .sav/.state présents
  }
  return null;
}

function buildStateMetadataLookup(
  manifest: SeromBackupManifest | null
): Map<string, BackupStateMeta> {
  const map = new Map<string, BackupStateMeta>();
  if (!manifest) return map;
  for (const game of manifest.games) {
    for (const st of game.states ?? []) {
      map.set(`${game.romId}::${st.id}`, st);
    }
  }
  return map;
}

/**
 * Restaure une archive .zip de sauvegardes SéROM :
 * - Sur Android : ouvre SAF + extrait en streaming dans filesDir/serom/saves & states,
 *   puis réhydrate les métadonnées IndexedDB (miniatures, libellés, `hasSram`).
 * - Sur Web : lit le File .zip fourni et réinjecte SRAM + instantanés dans IndexedDB.
 */
export async function importSavesBackupArchive(
  webFile?: File
): Promise<ImportBackupResult> {
  const now = Date.now();

  if (isNativeAndroid()) {
    const res = await SeromStorage.pickAndImportSavesArchive();
    if (res.cancelled) {
      return {
        cancelled: true,
        sramCount: 0,
        stateCount: 0,
        matchedRomsCount: 0,
      };
    }

    const manifest = parseManifestSafe(res.manifestJson);
    const metaByKey = buildStateMetadataLookup(manifest);

    const statesToStore: SaveStateEntry[] = res.restoredStates.map((item) => {
      const meta = metaByKey.get(`${item.romId}::${item.stateId}`);
      const isAuto =
        meta?.isAuto ?? item.stateId === `auto-${item.romId}`;
      return {
        id: item.stateId,
        romId: item.romId,
        slot: meta?.slot ?? (isAuto ? 0 : 1),
        label: meta?.label ?? (isAuto ? 'Auto' : item.stateId),
        createdAt: meta?.createdAt ?? now,
        isAuto,
        thumbnailDataUrl: meta?.thumbnailDataUrl ?? null,
        nativePath: item.nativePath,
      };
    });

    if (statesToStore.length > 0) {
      await putSaveStatesBatch(statesToStore);
    }

    const touchedRomIds = Array.from(
      new Set([
        ...res.restoredSramRomIds,
        ...res.restoredStates.map((s) => s.romId),
      ])
    );

    await markRomsWithRestoredSram(res.restoredSramRomIds, now);
    const currentRoms = await listRoms();
    const romIdSet = new Set(currentRoms.map((r) => r.id));
    const matchedRomsCount = touchedRomIds.filter((id) =>
      romIdSet.has(id)
    ).length;

    return {
      cancelled: false,
      sramCount: res.restoredSramRomIds.length,
      stateCount: statesToStore.length,
      matchedRomsCount,
    };
  }

  // Chemin Web
  if (!webFile) {
    return {
      cancelled: true,
      sramCount: 0,
      stateCount: 0,
      matchedRomsCount: 0,
    };
  }

  const entries = await readZipArchive(await webFile.arrayBuffer());
  const manifestEntry = entries.find((e) => e.name === 'manifest.json');
  const manifest = parseManifestSafe(
    manifestEntry ? new TextDecoder('utf-8').decode(manifestEntry.data) : null
  );
  const metaByKey = buildStateMetadataLookup(manifest);

  const restoredSramIds: string[] = [];
  const statesToStore: SaveStateEntry[] = [];

  for (const entry of entries) {
    if (entry.name.startsWith('saves/') && entry.name.endsWith('.sav')) {
      const base = entry.name.slice('saves/'.length);
      if (base.includes('/')) continue;
      const romId = base.slice(0, -'.sav'.length);
      if (!romId) continue;
      await restoreWebSramBytes(romId, entry.data, now);
      restoredSramIds.push(romId);
      continue;
    }

    if (entry.name.startsWith('states/') && entry.name.endsWith('.state')) {
      const parts = entry.name.slice('states/'.length).split('/');
      if (parts.length !== 2) continue;
      const romId = parts[0];
      const stateId = parts[1].slice(0, -'.state'.length);
      if (!romId || !stateId) continue;
      const meta = metaByKey.get(`${romId}::${stateId}`);
      const isAuto = meta?.isAuto ?? stateId === `auto-${romId}`;
      const copy = new Uint8Array(entry.data.byteLength);
      copy.set(entry.data);
      statesToStore.push({
        id: stateId,
        romId,
        slot: meta?.slot ?? (isAuto ? 0 : 1),
        label: meta?.label ?? (isAuto ? 'Auto' : stateId),
        createdAt: meta?.createdAt ?? now,
        isAuto,
        thumbnailDataUrl: meta?.thumbnailDataUrl ?? null,
        stateBlob: new Blob([copy.buffer], {
          type: 'application/octet-stream',
        }),
      });
    }
  }

  if (restoredSramIds.length === 0 && statesToStore.length === 0) {
    throw new Error(
      'Aucune sauvegarde SéROM valide trouvée dans cette archive.'
    );
  }

  if (statesToStore.length > 0) {
    await putSaveStatesBatch(statesToStore);
  }

  const touchedRomIds = Array.from(
    new Set([...restoredSramIds, ...statesToStore.map((s) => s.romId)])
  );
  const currentRoms = await listRoms();
  const romIdSet = new Set(currentRoms.map((r) => r.id));
  const matchedRomsCount = touchedRomIds.filter((id) =>
    romIdSet.has(id)
  ).length;

  return {
    cancelled: false,
    sramCount: restoredSramIds.length,
    stateCount: statesToStore.length,
    matchedRomsCount,
  };
}

const FORBIDDEN_RAW_SAVE_EXTS = new Set([
  '.gb',
  '.gbc',
  '.gba',
  '.nds',
  '.nes',
  '.sfc',
  '.smc',
  '.md',
  '.gen',
  '.smd',
  '.gg',
  '.z64',
  '.n64',
  '.v64',
  '.7z',
  '.rar',
  '.cht',
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
  '.gif',
  '.pdf',
  '.apk',
  '.txt',
  '.json',
  '.html',
  '.xml',
]);

function getLowerExtension(fileName: string): string {
  const dot = fileName.lastIndexOf('.');
  return dot >= 0 ? fileName.slice(dot).toLowerCase() : '';
}

function isZipBytes(bytes: Uint8Array): boolean {
  return (
    bytes.byteLength >= 4 &&
    bytes[0] === 0x50 &&
    bytes[1] === 0x4b &&
    ((bytes[2] === 0x03 && bytes[3] === 0x04) ||
      (bytes[2] === 0x05 && bytes[3] === 0x06))
  );
}

/**
 * Importe une sauvegarde directement sur un jeu donné :
 * - Accepte un fichier .sav / .srm / .dsv brut
 * - Accepte aussi une archive .zip SéROM (restaure alors le .sav et les instantanés de ce jeu)
 *   ou un .zip générique contenant un .sav/.srm/.dsv.
 * - Sur Android : utilise un sélecteur SAF natif (tous fichiers) sans filtre MIME restrictif.
 * - Si un .sav brut est importé sans instantané, supprime l'éventuelle reprise auto obsolète
 *   afin que le jeu démarre directement sur la sauvegarde importée.
 */
export async function importSingleGameSave(
  romId: string,
  webFile?: File
): Promise<ImportSingleGameSaveResult> {
  const now = Date.now();

  if (isNativeAndroid()) {
    const res = await SeromStorage.pickAndImportGameSave({ romId });
    if (res.cancelled) {
      return { cancelled: true, sramImported: false, stateCount: 0 };
    }

    const manifest = parseManifestSafe(res.manifestJson);
    const metaByKey = buildStateMetadataLookup(manifest);

    const statesToStore: SaveStateEntry[] = res.restoredStates.map((item) => {
      const meta = metaByKey.get(`${item.romId}::${item.stateId}`);
      const isAuto = meta?.isAuto ?? item.stateId === `auto-${item.romId}`;
      return {
        id: item.stateId,
        romId: item.romId,
        slot: meta?.slot ?? (isAuto ? 0 : 1),
        label: meta?.label ?? (isAuto ? 'Auto' : item.stateId),
        createdAt: meta?.createdAt ?? now,
        isAuto,
        thumbnailDataUrl: meta?.thumbnailDataUrl ?? null,
        nativePath: item.nativePath,
      };
    });

    if (statesToStore.length > 0) {
      await putSaveStatesBatch(statesToStore);
    }

    if (res.sramImported) {
      await updateRomMetadata(romId, { hasSram: true, sramUpdatedAt: now });
      if (statesToStore.length === 0) {
        // Retire l'éventuel instantané auto obsolète qui écraserait le .sav importé au démarrage
        await deleteSaveState(getAutoSaveStateId(romId)).catch(() => undefined);
      }
    }

    return {
      cancelled: false,
      sramImported: res.sramImported,
      stateCount: statesToStore.length,
      displayName: res.displayName,
    };
  }

  // Chemin Web
  if (!webFile) {
    return { cancelled: true, sramImported: false, stateCount: 0 };
  }

  const buffer = await webFile.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  if (bytes.byteLength === 0) {
    throw new Error('Le fichier sélectionné est vide.');
  }

  const lower = webFile.name.toLowerCase();
  if (lower.endsWith('.zip') || isZipBytes(bytes)) {
    const entries = await readZipArchive(buffer);
    const manifestEntry = entries.find((e) => e.name === 'manifest.json');
    const manifest = parseManifestSafe(
      manifestEntry ? new TextDecoder('utf-8').decode(manifestEntry.data) : null
    );
    const metaByKey = buildStateMetadataLookup(manifest);

    let isSeromArchive = Boolean(manifestEntry);
    let sramImported = false;
    const statesToStore: SaveStateEntry[] = [];
    let fallbackSavEntry: { name: string; data: Uint8Array } | null = null;

    for (const entry of entries) {
      if (entry.name.startsWith('saves/') && entry.name.endsWith('.sav')) {
        isSeromArchive = true;
        const base = entry.name.slice('saves/'.length);
        if (base.includes('/')) continue;
        const entryRomId = base.slice(0, -'.sav'.length);
        if (entryRomId !== romId) continue;
        await restoreWebSramBytes(romId, entry.data, now);
        sramImported = true;
        continue;
      }

      if (entry.name.startsWith('states/') && entry.name.endsWith('.state')) {
        isSeromArchive = true;
        const parts = entry.name.slice('states/'.length).split('/');
        if (parts.length !== 2 || parts[0] !== romId) continue;
        const stateId = parts[1].slice(0, -'.state'.length);
        if (!stateId) continue;
        const meta = metaByKey.get(`${romId}::${stateId}`);
        const isAuto = meta?.isAuto ?? stateId === `auto-${romId}`;
        const copy = new Uint8Array(entry.data.byteLength);
        copy.set(entry.data);
        statesToStore.push({
          id: stateId,
          romId,
          slot: meta?.slot ?? (isAuto ? 0 : 1),
          label: meta?.label ?? (isAuto ? 'Auto' : stateId),
          createdAt: meta?.createdAt ?? now,
          isAuto,
          thumbnailDataUrl: meta?.thumbnailDataUrl ?? null,
          stateBlob: new Blob([copy.buffer], {
            type: 'application/octet-stream',
          }),
        });
        continue;
      }

      const entryLower = entry.name.toLowerCase();
      if (
        !fallbackSavEntry &&
        (entryLower.endsWith('.sav') ||
          entryLower.endsWith('.srm') ||
          entryLower.endsWith('.dsv'))
      ) {
        fallbackSavEntry = { name: entry.name, data: entry.data };
      }
    }

    if (!sramImported && statesToStore.length === 0 && !isSeromArchive && fallbackSavEntry) {
      const copy = new Uint8Array(fallbackSavEntry.data.byteLength);
      copy.set(fallbackSavEntry.data);
      const fakeFile = new File([copy.buffer], fallbackSavEntry.name);
      const normalized = await normalizeImportedSram(fakeFile);
      await saveSram(romId, normalized);
      sramImported = true;
    }

    if (!sramImported && statesToStore.length === 0) {
      throw new Error(
        isSeromArchive
          ? 'Cette archive ne contient aucune sauvegarde pour ce jeu.'
          : 'Aucune sauvegarde (.sav, .srm, .dsv) trouvée dans cette archive.'
      );
    }

    if (statesToStore.length > 0) {
      await putSaveStatesBatch(statesToStore);
    } else if (sramImported) {
      await deleteSaveState(getAutoSaveStateId(romId)).catch(() => undefined);
    }

    return {
      cancelled: false,
      sramImported,
      stateCount: statesToStore.length,
      displayName: webFile.name,
    };
  }

  // Fichier brut (.sav, .srm, .dsv)
  const ext = getLowerExtension(webFile.name);
  if (FORBIDDEN_RAW_SAVE_EXTS.has(ext)) {
    throw new Error(
      `Format non pris en charge (« ${webFile.name} »). Choisissez un fichier .sav, .srm, .dsv ou une archive .zip.`
    );
  }
  if (bytes.byteLength > 16 * 1024 * 1024) {
    throw new Error(
      'Fichier trop volumineux pour une sauvegarde cartouche (max 16 Mo).'
    );
  }

  const normalized = await normalizeImportedSram(webFile);
  await saveSram(romId, normalized);
  await deleteSaveState(getAutoSaveStateId(romId)).catch(() => undefined);

  return {
    cancelled: false,
    sramImported: true,
    stateCount: 0,
    displayName: webFile.name,
  };
}
