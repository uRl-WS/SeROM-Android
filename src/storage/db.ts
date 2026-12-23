/**
 * @author Thomas Perrot <thomas.perrot35@gmail.com>
 * @copyright Copyright (c) 2026 Thomas Perrot.
 * @license GPL-3.0-or-later
 */

import { Capacitor } from '@capacitor/core';
import {
  SeromStorage,
  arrayBufferToBase64,
  base64ToArrayBuffer,
  blobToBase64,
  isNativeAndroid,
  type NativeImportedRom,
} from '../platform/nativeBridge';
import type {
  AppSettings,
  BiosFileName,
  BiosStatus,
  CheatEntry,
  ConsoleControlLayout,
  ConsoleId,
  GamepadConfig,
  MegaDrivePadMode,
  N64RenderMode,
  OrientationMode,
  Ps1PadMode,
  RomMetadata,
  RomRecord,
  SaveStateEntry,
  ShellThemeId,
} from '../types/serom';
import { normalizeGamepadConfig } from '../utils/gamepadMapping';
import { computeRomFingerprint, computeTitleHue } from '../utils/romParser';

const DB_NAME = 'serom-vault-v1';
const DB_VERSION = 3;

const STORE_ROMS = 'roms';
const STORE_SRAM = 'sram';
const STORE_STATES = 'saveStates';
const STORE_LAYOUTS = 'layouts';
const STORE_META = 'meta';
const STORE_BIOS = 'bios';
const STORE_CHEATS = 'cheats';

export const DEFAULT_SETTINGS: AppSettings = {
  language: 'system',
  colorScheme: 'system',
  defaultShell: 'serum-lime',
  screenFilter: 'sharp',
  autoSaveEnabled: true,
  hapticsEnabled: true,
  soundEffectsEnabled: true,
  volume: 0.85,
  fastForwardSpeed: 2,
  showKeyboardHints: true,
  autoFetchCovers: true,
  minimalOpacity: 0.45,
  hideTouchOnGamepad: true,
  snapLayoutToGrid: false,
  showTouchHitboxes: false,
  useImportedSkin: true,
};

let dbPromise: Promise<IDBDatabase> | null = null;
let persistenceRequested = false;

/** Demande au navigateur de protéger IndexedDB contre le nettoyage automatique */
export function requestPersistentStorage(): void {
  if (persistenceRequested || typeof navigator === 'undefined') return;
  persistenceRequested = true;
  if (navigator.storage && typeof navigator.storage.persist === 'function') {
    void navigator.storage.persist().catch(() => undefined);
  }
}

function openDatabase(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_ROMS)) {
        db.createObjectStore(STORE_ROMS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_SRAM)) {
        db.createObjectStore(STORE_SRAM, { keyPath: 'romId' });
      }
      if (!db.objectStoreNames.contains(STORE_STATES)) {
        const statesStore = db.createObjectStore(STORE_STATES, { keyPath: 'id' });
        statesStore.createIndex('byRomId', 'romId', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORE_LAYOUTS)) {
        db.createObjectStore(STORE_LAYOUTS, { keyPath: 'key' });
      }
      if (!db.objectStoreNames.contains(STORE_META)) {
        db.createObjectStore(STORE_META, { keyPath: 'key' });
      }
      if (!db.objectStoreNames.contains(STORE_BIOS)) {
        db.createObjectStore(STORE_BIOS, { keyPath: 'fileName' });
      }
      if (!db.objectStoreNames.contains(STORE_CHEATS)) {
        const cheatsStore = db.createObjectStore(STORE_CHEATS, { keyPath: 'id' });
        cheatsStore.createIndex('byRomId', 'romId', { unique: false });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Échec ouverture IndexedDB'));
  });

  return dbPromise;
}

function runTx<T>(
  storeName: string,
  mode: IDBTransactionMode,
  action: (store: IDBObjectStore) => IDBRequest<T>
): Promise<T> {
  return openDatabase().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const tx = db.transaction(storeName, mode);
        const store = tx.objectStore(storeName);
        const req = action(store);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error ?? new Error('Erreur IndexedDB'));
      })
  );
}

function stripRomData(record: RomRecord): RomMetadata {
  const { romData: _ignored, ...meta } = record;
  return meta;
}

/** Préférences et historique par jeu conservés par empreinte (`fp_...`) même après déliaison SAF ou retrait */
interface PersistedRomProfile {
  title: string;
  isFavorite?: boolean;
  preferredShell?: ShellThemeId;
  megaDrivePadMode?: MegaDrivePadMode;
  n64RenderMode?: N64RenderMode;
  ps1PadMode?: Ps1PadMode;
  coverDataUrl: string | null;
  accentHue: number;
  addedAt: number;
  lastPlayedAt: number | null;
  playTimeSeconds: number;
}

const ROM_PROFILE_KEY_PREFIX = 'rom-profile:';

function romProfileKey(romId: string): string {
  return `${ROM_PROFILE_KEY_PREFIX}${romId}`;
}

function extractRomProfile(record: RomMetadata): PersistedRomProfile {
  return {
    title: record.title,
    isFavorite: record.isFavorite,
    preferredShell: record.preferredShell,
    megaDrivePadMode: record.megaDrivePadMode,
    n64RenderMode: record.n64RenderMode,
    ps1PadMode: record.ps1PadMode,
    coverDataUrl: record.coverDataUrl,
    accentHue: record.accentHue,
    addedAt: record.addedAt,
    lastPlayedAt: record.lastPlayedAt,
    playTimeSeconds: record.playTimeSeconds,
  };
}

async function archiveRomProfiles(
  entries: { id: string; record: RomMetadata }[]
): Promise<void> {
  if (entries.length === 0) return;
  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_META, 'readwrite');
    const store = tx.objectStore(STORE_META);
    for (const entry of entries) {
      store.put({
        key: romProfileKey(entry.id),
        value: extractRomProfile(entry.record),
      });
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () =>
      reject(tx.error ?? new Error('Erreur archivage préférences jeu'));
  });
}

async function loadRomProfile(
  romId: string
): Promise<PersistedRomProfile | null> {
  const stored = await runTx<
    { key: string; value: PersistedRomProfile } | undefined
  >(STORE_META, 'readonly', (s) => s.get(romProfileKey(romId)));
  return stored?.value ?? null;
}

async function deleteRomProfile(romId: string): Promise<void> {
  await runTx(STORE_META, 'readwrite', (s) => s.delete(romProfileKey(romId)));
}

function sortRoms(items: RomMetadata[]): RomMetadata[] {
  return [...items].sort(
    (a, b) => (b.lastPlayedAt ?? b.addedAt) - (a.lastPlayedAt ?? a.addedAt)
  );
}

async function writeLibraryIndex(items: RomMetadata[]): Promise<void> {
  await runTx(STORE_META, 'readwrite', (s) =>
    s.put({ key: 'library-index', value: sortRoms(items) })
  );
}

/**
 * Lit l'index léger des cartouches (sans charger les gros ArrayBuffer romData en RAM).
 * Construit automatiquement l'index lors de la première migration depuis STORE_ROMS.
 */
export async function listRoms(): Promise<RomMetadata[]> {
  const cached = await runTx<
    { key: string; value: RomMetadata[] } | undefined
  >(STORE_META, 'readonly', (s) => s.get('library-index'));

  if (cached && Array.isArray(cached.value)) {
    return sortRoms(cached.value);
  }

  const all = await runTx<RomRecord[]>(STORE_ROMS, 'readonly', (s) => s.getAll());
  const metas = sortRoms(all.map(stripRomData));
  await writeLibraryIndex(metas);
  return metas;
}

export async function getRomRecord(id: string): Promise<RomRecord | undefined> {
  return runTx<RomRecord | undefined>(STORE_ROMS, 'readonly', (s) => s.get(id));
}

/**
 * Charge le binaire d'une cartouche si nécessaire (Web ou moteur WebAssembly de secours).
 * Sur Android, lit directement en flux binaire via Capacitor.convertFileSrc (zéro Base64 / zéro OOM).
 * En PR 2, le moteur natif LibretroDroid ouvrira directement `record.nativePath` sur disque.
 */
export async function loadRomBinary(record: RomRecord): Promise<ArrayBuffer> {
  if (record.romData && record.romData.byteLength > 0) {
    return record.romData;
  }
  if (isNativeAndroid()) {
    const resolvedPath =
      record.nativePath ??
      (await SeromStorage.getRomPath({ romId: record.id })).nativePath;

    if (resolvedPath) {
      const fileUrl = Capacitor.convertFileSrc(resolvedPath);
      const response = await fetch(fileUrl);
      if (response.ok) {
        return await response.arrayBuffer();
      }
    }

    // Repli Base64 réservé aux petites cartouches (< 12 Mo)
    const res = await SeromStorage.readRomBase64({ romId: record.id });
    return base64ToArrayBuffer(res.dataBase64);
  }
  throw new Error('Données binaires de la cartouche introuvables.');
}

export interface ImportedRomResult {
  meta: RomMetadata;
  restoredSaves: boolean;
  alreadyInLibrary: boolean;
}

/**
 * Migre les sauvegardes IndexedDB (SRAM et métadonnées d'instantanés) d'un ancien
 * identifiant aléatoire (UUID) vers l'empreinte déterministe de la cartouche.
 */
async function migrateIndexedDbSaves(
  oldId: string,
  newId: string,
  nativeStatesDir?: string | null
): Promise<void> {
  if (!newId || oldId === newId) return;
  const db = await openDatabase();
  const [oldSram, newSram, oldStates] = await Promise.all([
    runTx<SramRecord | undefined>(STORE_SRAM, 'readonly', (s) => s.get(oldId)),
    runTx<SramRecord | undefined>(STORE_SRAM, 'readonly', (s) => s.get(newId)),
    listSaveStates(oldId),
  ]);

  if (!oldSram && oldStates.length === 0) return;

  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction([STORE_SRAM, STORE_STATES], 'readwrite');
    const sramStore = tx.objectStore(STORE_SRAM);
    const statesStore = tx.objectStore(STORE_STATES);

    if (oldSram) {
      if (!newSram || newSram.data.byteLength === 0) {
        sramStore.put({ ...oldSram, romId: newId } satisfies SramRecord);
      }
      sramStore.delete(oldId);
    }

    const oldAutoId = getAutoSaveStateId(oldId);
    const newAutoId = getAutoSaveStateId(newId);
    for (const st of oldStates) {
      const nextId = st.isAuto || st.id === oldAutoId ? newAutoId : st.id;
      const nextNativePath = nativeStatesDir
        ? `${nativeStatesDir}/${nextId}.state`
        : st.nativePath;
      statesStore.delete(st.id);
      statesStore.put({
        ...st,
        id: nextId,
        romId: newId,
        nativePath: nextNativePath,
      } satisfies SaveStateEntry);
    }

    tx.oncomplete = () => resolve();
    tx.onerror = () =>
      reject(tx.error ?? new Error('Erreur migration sauvegardes'));
  });
}

/**
 * Enregistre dans la bibliothèque une cartouche déjà importée en streaming
 * sur le système de fichiers privé Android (aucun ArrayBuffer en RAM WebView).
 * Détecte et rattache automatiquement toute sauvegarde (.sav ou instantanés) existante.
 */
export async function registerNativeRom(
  imported: NativeImportedRom
): Promise<ImportedRomResult> {
  const [existing, existingStates, archivedProfile] = await Promise.all([
    getRomRecord(imported.id),
    listSaveStates(imported.id),
    loadRomProfile(imported.id),
  ]);

  let hasExistingSram = Boolean(imported.hasExistingSram);
  let existingSramUpdatedAt = imported.existingSramUpdatedAt ?? null;
  if (imported.hasExistingSram === undefined && isNativeAndroid()) {
    const check = await SeromStorage.checkSramExists({
      romId: imported.id,
    }).catch(() => null);
    if (check?.exists) {
      hasExistingSram = true;
      existingSramUpdatedAt = check.updatedAt ?? Date.now();
    }
  }

  const nextSource = imported.storageSource ?? existing?.storageSource ?? 'internal';
  const preservedInternalPath =
    existing &&
    nextSource === 'saf' &&
    existing.storageSource !== 'saf' &&
    existing.nativePath &&
    !existing.nativePath.startsWith('content://')
      ? existing.nativePath
      : nextSource === 'saf'
        ? existing?.internalNativePath
        : undefined;

  const record: RomRecord = existing
    ? {
        ...existing,
        fileName: imported.fileName,
        sizeBytes: imported.sizeBytes,
        nativePath: imported.nativePath,
        internalNativePath: preservedInternalPath,
        storageSource: nextSource,
        companionFiles: imported.companionFiles,
        hasSram: existing.hasSram || hasExistingSram,
        sramUpdatedAt: existing.sramUpdatedAt ?? existingSramUpdatedAt,
      }
    : {
        id: imported.id,
        title: archivedProfile?.title ?? imported.title,
        fileName: imported.fileName,
        consoleId: imported.consoleId,
        sizeBytes: imported.sizeBytes,
        nativePath: imported.nativePath,
        storageSource: imported.storageSource ?? 'internal',
        companionFiles: imported.companionFiles,
        accentHue:
          archivedProfile?.accentHue ?? computeTitleHue(imported.title),
        addedAt: archivedProfile?.addedAt ?? Date.now(),
        lastPlayedAt: archivedProfile?.lastPlayedAt ?? null,
        playTimeSeconds: archivedProfile?.playTimeSeconds ?? 0,
        coverDataUrl: archivedProfile?.coverDataUrl ?? null,
        isFavorite: archivedProfile?.isFavorite,
        preferredShell: archivedProfile?.preferredShell,
        megaDrivePadMode: archivedProfile?.megaDrivePadMode,
        n64RenderMode: archivedProfile?.n64RenderMode,
        ps1PadMode: archivedProfile?.ps1PadMode,
        hasSram: hasExistingSram,
        sramUpdatedAt: hasExistingSram
          ? (existingSramUpdatedAt ?? Date.now())
          : null,
      };

  await runTx(STORE_ROMS, 'readwrite', (s) => s.put(record));
  const meta = stripRomData(record);
  const current = await listRoms();
  await writeLibraryIndex([meta, ...current.filter((r) => r.id !== meta.id)]);
  return {
    meta,
    restoredSaves: !existing && (hasExistingSram || existingStates.length > 0),
    alreadyInLibrary: Boolean(existing),
  };
}

export interface LinkedFolderSyncSummary {
  roms: RomMetadata[];
  newlyAdded: RomMetadata[];
  addedCount: number;
  removedCount: number;
  restoredSavesCount: number;
}

/**
 * Synchronise la collection locale avec le scan d'un dossier ROM SAF lié (sans copie) :
 * - Ajoute les nouvelles ROMs trouvées (et rattache automatiquement leurs .sav / instantanés existants).
 * - Met à jour l'URI `content://` des jeux déjà connus par empreinte en préservant jaquettes, favoris, temps de jeu et coques.
 * - Retire les entrées SAF dont le fichier n'est plus dans le dossier (tout en conservant toutes les sauvegardes).
 * - Ne touche jamais aux anciens jeux importés sur le stockage interne privé (`storageSource !== 'saf'`).
 */
export async function syncLinkedFolderRoms(
  scanned: NativeImportedRom[]
): Promise<LinkedFolderSyncSummary> {
  const existingList = await runTx<RomRecord[]>(STORE_ROMS, 'readonly', (s) =>
    s.getAll()
  );
  const existingById = new Map(existingList.map((r) => [r.id, r]));
  const scannedById = new Map<string, NativeImportedRom>();
  for (const item of scanned) {
    if (!scannedById.has(item.id)) {
      scannedById.set(item.id, item);
    }
  }

  const nextRecords = new Map<string, RomRecord>(existingById);
  const newlyAdded: RomMetadata[] = [];
  let addedCount = 0;
  let removedCount = 0;
  let restoredSavesCount = 0;
  const toDeleteIds: string[] = [];
  const profilesToArchive: { id: string; record: RomMetadata }[] = [];
  const toPut: RomRecord[] = [];

  // 1. Retire les anciennes entrées SAF qui ne sont plus présentes dans le dossier lié
  //    (restaure leur copie interne si elles existaient déjà avant la liaison, sinon archive leur profil)
  for (const rec of existingList) {
    if (rec.storageSource === 'saf' && !scannedById.has(rec.id)) {
      if (rec.internalNativePath) {
        const restoredInternal: RomRecord = {
          ...rec,
          nativePath: rec.internalNativePath,
          internalNativePath: undefined,
          storageSource: 'internal',
          companionFiles: undefined,
        };
        nextRecords.set(restoredInternal.id, restoredInternal);
        toPut.push(restoredInternal);
      } else {
        profilesToArchive.push({ id: rec.id, record: stripRomData(rec) });
        nextRecords.delete(rec.id);
        toDeleteIds.push(rec.id);
        removedCount += 1;
      }
    }
  }

  // 2. Ajoute ou met à jour chaque ROM présente dans le dossier lié
  for (const item of scannedById.values()) {
    const existing = existingById.get(item.id);
    const hasExistingSram = Boolean(item.hasExistingSram);
    const existingSramUpdatedAt = item.existingSramUpdatedAt ?? null;
    if (existing) {
      const preservedInternalPath =
        existing.storageSource !== 'saf' &&
        existing.nativePath &&
        !existing.nativePath.startsWith('content://')
          ? existing.nativePath
          : existing.internalNativePath;
      const updated: RomRecord = {
        ...existing,
        fileName: item.fileName,
        sizeBytes: item.sizeBytes,
        nativePath: item.nativePath,
        internalNativePath: preservedInternalPath,
        storageSource: 'saf',
        companionFiles: item.companionFiles,
        hasSram: existing.hasSram || hasExistingSram,
        sramUpdatedAt: existing.sramUpdatedAt ?? existingSramUpdatedAt,
      };
      nextRecords.set(updated.id, updated);
      toPut.push(updated);
    } else {
      const [existingStates, archivedProfile] = await Promise.all([
        listSaveStates(item.id),
        loadRomProfile(item.id),
      ]);
      const created: RomRecord = {
        id: item.id,
        title: archivedProfile?.title ?? item.title,
        fileName: item.fileName,
        consoleId: item.consoleId,
        sizeBytes: item.sizeBytes,
        nativePath: item.nativePath,
        storageSource: 'saf',
        companionFiles: item.companionFiles,
        accentHue:
          archivedProfile?.accentHue ?? computeTitleHue(item.title),
        addedAt: archivedProfile?.addedAt ?? Date.now(),
        lastPlayedAt: archivedProfile?.lastPlayedAt ?? null,
        playTimeSeconds: archivedProfile?.playTimeSeconds ?? 0,
        coverDataUrl: archivedProfile?.coverDataUrl ?? null,
        isFavorite: archivedProfile?.isFavorite,
        preferredShell: archivedProfile?.preferredShell,
        megaDrivePadMode: archivedProfile?.megaDrivePadMode,
        n64RenderMode: archivedProfile?.n64RenderMode,
        ps1PadMode: archivedProfile?.ps1PadMode,
        hasSram: hasExistingSram,
        sramUpdatedAt: hasExistingSram
          ? (existingSramUpdatedAt ?? Date.now())
          : null,
      };
      nextRecords.set(created.id, created);
      toPut.push(created);
      newlyAdded.push(stripRomData(created));
      addedCount += 1;
      if (hasExistingSram || existingStates.length > 0) {
        restoredSavesCount += 1;
      }
    }
  }

  if (profilesToArchive.length > 0) {
    await archiveRomProfiles(profilesToArchive);
  }

  if (toPut.length > 0 || toDeleteIds.length > 0) {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_ROMS, 'readwrite');
      const store = tx.objectStore(STORE_ROMS);
      for (const id of toDeleteIds) {
        store.delete(id);
      }
      for (const rec of toPut) {
        store.put(rec);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () =>
        reject(tx.error ?? new Error('Erreur synchronisation dossier ROM'));
    });
  }

  const metas = sortRoms(Array.from(nextRecords.values()).map(stripRomData));
  await writeLibraryIndex(metas);

  return {
    roms: metas,
    newlyAdded,
    addedCount,
    removedCount,
    restoredSavesCount,
  };
}

/**
 * Retire de la bibliothèque les entrées exclusivement issues du dossier SAF délié
 * tout en :
 * - préservant intégralement leurs préférences (favoris, titres personnalisés, jaquettes,
 *   coques, modes manette/N64, temps de jeu) pour une restauration à l'identique au re-lien ;
 * - basculant automatiquement sur leur copie interne privée si elles avaient été importées
 *   avant la liaison du dossier ;
 * - ne supprimant jamais les fichiers d'origine ni les sauvegardes (.sav / instantanés / triche).
 */
export async function removeLinkedFolderRoms(): Promise<RomMetadata[]> {
  const existingList = await runTx<RomRecord[]>(STORE_ROMS, 'readonly', (s) =>
    s.getAll()
  );
  const toDelete: RomRecord[] = [];
  const toRestoreInternal: RomRecord[] = [];
  const remainingRecords: RomRecord[] = [];

  for (const rec of existingList) {
    if (rec.storageSource === 'saf') {
      if (rec.internalNativePath) {
        const restored: RomRecord = {
          ...rec,
          nativePath: rec.internalNativePath,
          internalNativePath: undefined,
          storageSource: 'internal',
          companionFiles: undefined,
        };
        toRestoreInternal.push(restored);
        remainingRecords.push(restored);
      } else {
        toDelete.push(rec);
      }
    } else {
      remainingRecords.push(rec);
    }
  }

  if (toDelete.length > 0) {
    await archiveRomProfiles(
      toDelete.map((rec) => ({ id: rec.id, record: stripRomData(rec) }))
    );
  }

  if (toDelete.length > 0 || toRestoreInternal.length > 0) {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_ROMS, 'readwrite');
      const store = tx.objectStore(STORE_ROMS);
      for (const rec of toDelete) {
        store.delete(rec.id);
      }
      for (const rec of toRestoreInternal) {
        store.put(rec);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () =>
        reject(tx.error ?? new Error('Erreur déliaison dossier ROM'));
    });
  }
  const remaining = sortRoms(remainingRecords.map(stripRomData));
  await writeLibraryIndex(remaining);
  return remaining;
}

export async function addRom(
  input: Omit<
    RomRecord,
    | 'id'
    | 'addedAt'
    | 'lastPlayedAt'
    | 'playTimeSeconds'
    | 'coverDataUrl'
    | 'hasSram'
    | 'sramUpdatedAt'
  >
): Promise<ImportedRomResult> {
  const id = input.romData
    ? await computeRomFingerprint(input.consoleId, input.romData)
    : typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `rom-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

  let nativePath = input.nativePath;
  let storedRomData = input.romData;

  // Sur Android natif, ne jamais conserver les gros ArrayBuffer dans IndexedDB
  if (isNativeAndroid() && input.romData && !nativePath) {
    const written = await SeromStorage.writeRomBase64({
      romId: id,
      fileName: input.fileName,
      dataBase64: arrayBufferToBase64(input.romData),
    });
    nativePath = written.nativePath;
    storedRomData = undefined;
  }

  const [existing, existingStates, existingSram, archivedProfile] =
    await Promise.all([
      getRomRecord(id),
      listSaveStates(id),
      isNativeAndroid()
        ? SeromStorage.checkSramExists({ romId: id })
            .then((res) =>
              res.exists ? { updatedAt: res.updatedAt ?? Date.now() } : null
            )
            .catch(() => null)
        : runTx<SramRecord | undefined>(STORE_SRAM, 'readonly', (s) =>
            s.get(id)
          ).then((rec) =>
            rec && rec.data.byteLength > 0 ? { updatedAt: rec.updatedAt } : null
          ),
      loadRomProfile(id),
    ]);

  const hasExistingSram = Boolean(existingSram);

  const record: RomRecord = existing
    ? {
        ...existing,
        fileName: input.fileName,
        sizeBytes: input.sizeBytes,
        nativePath: nativePath ?? existing.nativePath,
        romData: storedRomData ?? existing.romData,
        hasSram: existing.hasSram || hasExistingSram,
        sramUpdatedAt: existing.sramUpdatedAt ?? existingSram?.updatedAt ?? null,
      }
    : {
        ...input,
        id,
        title: archivedProfile?.title ?? input.title,
        accentHue: archivedProfile?.accentHue ?? input.accentHue,
        nativePath,
        romData: storedRomData,
        addedAt: archivedProfile?.addedAt ?? Date.now(),
        lastPlayedAt: archivedProfile?.lastPlayedAt ?? null,
        playTimeSeconds: archivedProfile?.playTimeSeconds ?? 0,
        coverDataUrl: archivedProfile?.coverDataUrl ?? null,
        isFavorite: archivedProfile?.isFavorite,
        preferredShell: archivedProfile?.preferredShell,
        megaDrivePadMode: archivedProfile?.megaDrivePadMode,
        n64RenderMode: archivedProfile?.n64RenderMode,
        ps1PadMode: archivedProfile?.ps1PadMode,
        hasSram: hasExistingSram,
        sramUpdatedAt: existingSram?.updatedAt ?? null,
      };

  await runTx(STORE_ROMS, 'readwrite', (s) => s.put(record));
  const meta = stripRomData(record);
  const current = await listRoms();
  await writeLibraryIndex([meta, ...current.filter((r) => r.id !== meta.id)]);
  requestPersistentStorage();
  return {
    meta,
    restoredSaves: !existing && (hasExistingSram || existingStates.length > 0),
    alreadyInLibrary: Boolean(existing),
  };
}

export async function updateRomMetadata(
  id: string,
  patch: Partial<
    Pick<
      RomMetadata,
      | 'title'
      | 'coverDataUrl'
      | 'lastPlayedAt'
      | 'playTimeSeconds'
      | 'hasSram'
      | 'sramUpdatedAt'
      | 'isFavorite'
      | 'preferredShell'
      | 'megaDrivePadMode'
      | 'n64RenderMode'
      | 'ps1PadMode'
      | 'nativePath'
    >
  >
): Promise<RomMetadata | null> {
  const existing = await getRomRecord(id);
  if (!existing) return null;
  const updated: RomRecord = { ...existing, ...patch };
  await runTx(STORE_ROMS, 'readwrite', (s) => s.put(updated));
  const meta = stripRomData(updated);
  const current = await listRoms();
  await writeLibraryIndex(current.map((r) => (r.id === id ? meta : r)));
  return meta;
}

export async function deleteRom(
  id: string,
  options?: { keepSaves?: boolean }
): Promise<void> {
  const keepSaves = options?.keepSaves ?? true;
  const db = await openDatabase();
  const existing = await getRomRecord(id);

  if (keepSaves) {
    let profileTargetId = id;
    if (isNativeAndroid()) {
      const nativeRes = await SeromStorage.deleteRomFiles({
        romId: id,
        keepSaves: true,
        consoleId: existing?.consoleId,
      }).catch(() => null);
      if (nativeRes?.migratedToId && nativeRes.migratedToId !== id) {
        profileTargetId = nativeRes.migratedToId;
        await migrateIndexedDbSaves(
          id,
          nativeRes.migratedToId,
          nativeRes.migratedStatesDir
        );
      }
    } else if (!id.startsWith('fp_') && existing?.romData) {
      const fpId = await computeRomFingerprint(
        existing.consoleId,
        existing.romData
      );
      if (fpId !== id) {
        profileTargetId = fpId;
        await migrateIndexedDbSaves(id, fpId);
      }
    }

    if (existing) {
      await archiveRomProfiles([
        { id: profileTargetId, record: stripRomData(existing) },
      ]);
    }
    await runTx(STORE_ROMS, 'readwrite', (s) => s.delete(id));
  } else {
    const states = await listSaveStates(id);

    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(
        [STORE_ROMS, STORE_SRAM, STORE_STATES],
        'readwrite'
      );
      tx.objectStore(STORE_ROMS).delete(id);
      tx.objectStore(STORE_SRAM).delete(id);
      const statesStore = tx.objectStore(STORE_STATES);
      for (const st of states) {
        statesStore.delete(st.id);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () =>
        reject(tx.error ?? new Error('Erreur suppression cartouche'));
    });

    await deleteRomProfile(id);

    if (isNativeAndroid()) {
      await SeromStorage.deleteRomFiles({
        romId: id,
        keepSaves: false,
      }).catch(() => undefined);
    }
  }

  const current = await listRoms();
  await writeLibraryIndex(current.filter((r) => r.id !== id));
}

// --- Sauvegardes SRAM (.sav / .srm) ---

interface SramRecord {
  romId: string;
  data: ArrayBuffer;
  updatedAt: number;
}

export async function getSram(romId: string): Promise<Blob | null> {
  if (isNativeAndroid()) {
    const nativeRes = await SeromStorage.readSramBase64({ romId }).catch(
      () => null
    );
    if (nativeRes?.exists && nativeRes.dataBase64) {
      return new Blob([base64ToArrayBuffer(nativeRes.dataBase64)], {
        type: 'application/octet-stream',
      });
    }
  }

  const rec = await runTx<SramRecord | undefined>(STORE_SRAM, 'readonly', (s) =>
    s.get(romId)
  );
  if (!rec || rec.data.byteLength === 0) return null;
  return new Blob([rec.data], { type: 'application/octet-stream' });
}

export async function saveSram(romId: string, blob: Blob): Promise<number> {
  const buffer = await blob.arrayBuffer();
  if (buffer.byteLength === 0) return 0;
  const now = Date.now();

  if (isNativeAndroid()) {
    await SeromStorage.writeSramBase64({
      romId,
      dataBase64: arrayBufferToBase64(buffer),
    });
  } else {
    await runTx(STORE_SRAM, 'readwrite', (s) =>
      s.put({ romId, data: buffer, updatedAt: now } satisfies SramRecord)
    );
    requestPersistentStorage();
  }

  await updateRomMetadata(romId, { hasSram: true, sramUpdatedAt: now });
  return now;
}

/**
 * Supprime définitivement la sauvegarde cartouche (.sav) ET tous les instantanés
 * (.state) d'un jeu précis, tout en conservant la cartouche dans la bibliothèque.
 */
export async function deleteAllGameSaves(
  romId: string
): Promise<RomMetadata | null> {
  const states = await listSaveStates(romId);

  if (isNativeAndroid()) {
    await SeromStorage.deleteGameSaves({ romId }).catch(() => undefined);
  }

  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction([STORE_SRAM, STORE_STATES], 'readwrite');
    tx.objectStore(STORE_SRAM).delete(romId);
    const statesStore = tx.objectStore(STORE_STATES);
    for (const st of states) {
      statesStore.delete(st.id);
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () =>
      reject(tx.error ?? new Error('Erreur suppression sauvegardes du jeu'));
  });

  return updateRomMetadata(romId, { hasSram: false, sramUpdatedAt: null });
}

/**
 * Supprime toutes les sauvegardes (.sav) et tous les instantanés (.state) de tous
 * les jeux (y compris les sauvegardes orphelines), sans toucher aux cartouches (ROMs).
 */
export async function deleteAllSavesAcrossLibrary(): Promise<{
  deletedSramCount: number;
  deletedStateCount: number;
}> {
  let deletedSramCount = 0;
  let deletedStateCount = 0;

  if (isNativeAndroid()) {
    const res = await SeromStorage.deleteAllSaves();
    deletedSramCount = res.deletedSramCount;
    deletedStateCount = res.deletedStateCount;
  } else {
    const [webSrams, webStates] = await Promise.all([
      listAllWebSramEntries(),
      listAllSaveStates(),
    ]);
    deletedSramCount = webSrams.length;
    deletedStateCount = webStates.length;
  }

  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction([STORE_SRAM, STORE_STATES], 'readwrite');
    tx.objectStore(STORE_SRAM).clear();
    tx.objectStore(STORE_STATES).clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () =>
      reject(tx.error ?? new Error('Erreur suppression globale des sauvegardes'));
  });

  const allRoms = await runTx<RomRecord[]>(STORE_ROMS, 'readonly', (s) =>
    s.getAll()
  );
  const updatedMetas: RomMetadata[] = [];
  let changed = false;

  for (const rec of allRoms) {
    if (rec.hasSram || rec.sramUpdatedAt !== null) {
      const nextRec: RomRecord = {
        ...rec,
        hasSram: false,
        sramUpdatedAt: null,
      };
      await runTx(STORE_ROMS, 'readwrite', (s) => s.put(nextRec));
      updatedMetas.push(stripRomData(nextRec));
      changed = true;
    } else {
      updatedMetas.push(stripRomData(rec));
    }
  }

  if (changed) {
    await writeLibraryIndex(updatedMetas);
  }

  return { deletedSramCount, deletedStateCount };
}

/**
 * Réconcilie l'indicateur `hasSram` de chaque cartouche avec les fichiers .sav
 * réellement présents sur disque (Android) ou dans IndexedDB (Web), afin que
 * l'icône de sauvegarde reflète toujours l'état réel.
 */
export async function syncRomsSramFlags(): Promise<RomMetadata[]> {
  let realSramIds: Set<string> | null = null;
  if (isNativeAndroid()) {
    const summary = await SeromStorage.listSavedRomSummaries().catch(() => null);
    if (summary) {
      realSramIds = new Set(summary.sramRomIds);
    }
  } else {
    const webSrams = await listAllWebSramEntries();
    realSramIds = new Set(webSrams.map((r) => r.romId));
  }

  const current = await listRoms();
  if (!realSramIds) return current;

  let changed = false;
  const nextIndex: RomMetadata[] = [];
  for (const meta of current) {
    const actuallyHasSram = realSramIds.has(meta.id);
    if (Boolean(meta.hasSram) !== actuallyHasSram) {
      const existing = await getRomRecord(meta.id);
      if (existing) {
        const nextRec: RomRecord = {
          ...existing,
          hasSram: actuallyHasSram,
          sramUpdatedAt: actuallyHasSram
            ? (existing.sramUpdatedAt ?? Date.now())
            : null,
        };
        await runTx(STORE_ROMS, 'readwrite', (s) => s.put(nextRec));
        nextIndex.push(stripRomData(nextRec));
        changed = true;
        continue;
      }
    }
    nextIndex.push(meta);
  }

  if (changed) {
    await writeLibraryIndex(nextIndex);
  }
  return sortRoms(nextIndex);
}

// --- Fichiers système locaux optionnels (DS : bios7.bin, bios9.bin, firmware.bin) ---

interface BiosRecord {
  fileName: BiosFileName;
  data: ArrayBuffer;
  updatedAt: number;
}

const BIOS_NAMES: readonly BiosFileName[] = [
  'bios7.bin',
  'bios9.bin',
  'firmware.bin',
  'scph5502.bin',
  'scph5501.bin',
  'scph5500.bin',
  'scph1001.bin',
];

export async function saveBiosFile(
  fileName: BiosFileName,
  file: Blob
): Promise<void> {
  if (isNativeAndroid()) {
    await SeromStorage.writeBiosBase64({
      fileName,
      dataBase64: await blobToBase64(file),
    });
    return;
  }
  const data = await file.arrayBuffer();
  await runTx(STORE_BIOS, 'readwrite', (s) =>
    s.put({ fileName, data, updatedAt: Date.now() } satisfies BiosRecord)
  );
}

export async function deleteBiosFile(fileName: BiosFileName): Promise<void> {
  if (isNativeAndroid()) {
    await SeromStorage.deleteBiosFile({ fileName });
    return;
  }
  await runTx(STORE_BIOS, 'readwrite', (s) => s.delete(fileName));
}

export async function getAllBiosFiles(): Promise<
  { fileName: BiosFileName; fileContent: Blob }[]
> {
  if (isNativeAndroid()) {
    const out: { fileName: BiosFileName; fileContent: Blob }[] = [];
    for (const fileName of BIOS_NAMES) {
      const res = await SeromStorage.readBiosBase64({ fileName }).catch(
        () => null
      );
      if (res?.exists && res.dataBase64) {
        out.push({
          fileName,
          fileContent: new Blob([base64ToArrayBuffer(res.dataBase64)], {
            type: 'application/octet-stream',
          }),
        });
      }
    }
    return out;
  }

  const all = await runTx<BiosRecord[]>(STORE_BIOS, 'readonly', (s) => s.getAll());
  return all.map((r) => ({
    fileName: r.fileName,
    fileContent: new Blob([r.data], { type: 'application/octet-stream' }),
  }));
}

export async function getBiosStatus(): Promise<BiosStatus> {
  if (isNativeAndroid()) {
    const res = await SeromStorage.listBiosFiles().catch(() => ({
      files: [] as BiosFileName[],
      biosDir: '',
    }));
    const names = new Set(res.files);
    return {
      'bios7.bin': names.has('bios7.bin'),
      'bios9.bin': names.has('bios9.bin'),
      'firmware.bin': names.has('firmware.bin'),
      'scph5502.bin': names.has('scph5502.bin'),
      'scph5501.bin': names.has('scph5501.bin'),
      'scph5500.bin': names.has('scph5500.bin'),
      'scph1001.bin': names.has('scph1001.bin'),
    };
  }

  const all = await runTx<BiosRecord[]>(STORE_BIOS, 'readonly', (s) => s.getAll());
  const names = new Set(all.map((r) => r.fileName));
  return {
    'bios7.bin': names.has('bios7.bin'),
    'bios9.bin': names.has('bios9.bin'),
    'firmware.bin': names.has('firmware.bin'),
    'scph5502.bin': names.has('scph5502.bin'),
    'scph5501.bin': names.has('scph5501.bin'),
    'scph5500.bin': names.has('scph5500.bin'),
    'scph1001.bin': names.has('scph1001.bin'),
  };
}

// --- Sauvegardes rapides (Instantanés) ---

/** Identifiant unique de l'emplacement rotatif de reprise automatique (1 par jeu) */
export function getAutoSaveStateId(romId: string): string {
  return `auto-${romId}`;
}

export async function getAutoSaveState(
  romId: string
): Promise<SaveStateEntry | null> {
  const rec = await runTx<SaveStateEntry | undefined>(
    STORE_STATES,
    'readonly',
    (s) => s.get(getAutoSaveStateId(romId))
  );
  return rec ?? null;
}

export async function listSaveStates(romId: string): Promise<SaveStateEntry[]> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_STATES, 'readonly');
    const idx = tx.objectStore(STORE_STATES).index('byRomId');
    const req = idx.getAll(romId);
    req.onsuccess = () => {
      const items = (req.result as SaveStateEntry[]).sort((a, b) => {
        if (Boolean(a.isAuto) !== Boolean(b.isAuto)) {
          return a.isAuto ? -1 : 1;
        }
        return b.createdAt - a.createdAt;
      });
      resolve(items);
    };
    req.onerror = () => reject(req.error ?? new Error('Erreur lecture instantanés'));
  });
}

/**
 * Enregistre uniquement les métadonnées + miniature d'un instantané déjà écrit
 * sur le disque natif Android par LibretroDroid (zéro transfert Base64).
 */
export async function putSaveStateMetadataOnly(
  entry: SaveStateEntry
): Promise<void> {
  const metadataOnly: SaveStateEntry = {
    ...entry,
    stateBlob: undefined,
  };
  await runTx(STORE_STATES, 'readwrite', (s) => s.put(metadataOnly));
}

export async function putSaveState(entry: SaveStateEntry): Promise<void> {
  if (isNativeAndroid() && entry.stateBlob) {
    // Écriture par fragments de 512 Ko pour supporter les gros instantanés DS (10–25 Mo)
    // sans jamais saturer le bridge Capacitor ni la RAM WebView.
    const buffer = await entry.stateBlob.arrayBuffer();
    const bytes = new Uint8Array(buffer);
    const chunkBytes = 512 * 1024;
    let nativePath = '';

    for (let offset = 0; offset < bytes.byteLength; offset += chunkBytes) {
      const slice = bytes.subarray(
        offset,
        Math.min(offset + chunkBytes, bytes.byteLength)
      );
      const sliceBuffer = slice.buffer.slice(
        slice.byteOffset,
        slice.byteOffset + slice.byteLength
      );
      const written = await SeromStorage.writeSaveStateChunk({
        romId: entry.romId,
        stateId: entry.id,
        chunkBase64: arrayBufferToBase64(sliceBuffer),
        append: offset > 0,
      });
      nativePath = written.nativePath;
    }

    const metadataOnly: SaveStateEntry = {
      ...entry,
      stateBlob: undefined,
      nativePath,
    };
    await runTx(STORE_STATES, 'readwrite', (s) => s.put(metadataOnly));
    return;
  }

  await runTx(STORE_STATES, 'readwrite', (s) => s.put(entry));
  requestPersistentStorage();
}

/**
 * Résout le binaire d'un instantané depuis IndexedDB (Web) ou le stockage natif (Android).
 */
export async function loadSaveStateBlob(entry: SaveStateEntry): Promise<Blob> {
  if (entry.stateBlob && entry.stateBlob.size > 0) {
    return entry.stateBlob;
  }
  if (isNativeAndroid()) {
    if (entry.nativePath) {
      try {
        const response = await fetch(Capacitor.convertFileSrc(entry.nativePath));
        if (response.ok) {
          return await response.blob();
        }
      } catch {
        // Repli sur SeromStorage ci-dessous
      }
    }
    const res = await SeromStorage.readSaveStateBase64({
      romId: entry.romId,
      stateId: entry.id,
    });
    if (res.exists && res.dataBase64) {
      return new Blob([base64ToArrayBuffer(res.dataBase64)], {
        type: 'application/octet-stream',
      });
    }
  }
  throw new Error('Fichier instantané introuvable.');
}

export async function deleteSaveState(id: string): Promise<void> {
  if (isNativeAndroid()) {
    const existing = await runTx<SaveStateEntry | undefined>(
      STORE_STATES,
      'readonly',
      (s) => s.get(id)
    ).catch(() => undefined);
    if (existing) {
      await SeromStorage.deleteSaveStateFile({
        romId: existing.romId,
        stateId: existing.id,
      }).catch(() => undefined);
    }
  }
  await runTx(STORE_STATES, 'readwrite', (s) => s.delete(id));
}

export async function listSaveStateCountsByRom(): Promise<
  Record<string, number>
> {
  const all = await runTx<SaveStateEntry[]>(STORE_STATES, 'readonly', (s) =>
    s.getAll()
  );
  const counts: Record<string, number> = {};
  for (const item of all) {
    counts[item.romId] = (counts[item.romId] ?? 0) + 1;
  }
  return counts;
}

export async function listAllSaveStates(): Promise<SaveStateEntry[]> {
  return runTx<SaveStateEntry[]>(STORE_STATES, 'readonly', (s) => s.getAll());
}

export async function listAllWebSramEntries(): Promise<
  Array<{ romId: string; data: ArrayBuffer; updatedAt: number }>
> {
  const all = await runTx<SramRecord[]>(STORE_SRAM, 'readonly', (s) =>
    s.getAll()
  );
  return all.filter((r) => r.data && r.data.byteLength > 0);
}

/**
 * Restaure une SRAM dans IndexedDB (Web) sans exiger que la ROM soit déjà
 * importée dans la bibliothèque ; si elle est déjà présente, met aussi à jour
 * ses métadonnées `hasSram` / `sramUpdatedAt`.
 */
export async function restoreWebSramBytes(
  romId: string,
  bytes: Uint8Array,
  updatedAt = Date.now()
): Promise<boolean> {
  if (bytes.byteLength === 0) return false;
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  await runTx(STORE_SRAM, 'readwrite', (s) =>
    s.put({
      romId,
      data: copy.buffer,
      updatedAt,
    } satisfies SramRecord)
  );
  requestPersistentStorage();
  const updated = await updateRomMetadata(romId, {
    hasSram: true,
    sramUpdatedAt: updatedAt,
  });
  return Boolean(updated);
}

/**
 * Met à jour `hasSram` / `sramUpdatedAt` sur les cartouches déjà présentes
 * dans la bibliothèque après une restauration d'archive .zip.
 */
export async function markRomsWithRestoredSram(
  romIds: string[],
  updatedAt = Date.now()
): Promise<number> {
  if (romIds.length === 0) return 0;
  const uniqueIds = Array.from(new Set(romIds));
  const current = await listRoms();
  const idSet = new Set(uniqueIds);
  let matched = 0;

  const nextIndex: RomMetadata[] = [];
  for (const meta of current) {
    if (idSet.has(meta.id)) {
      const existing = await getRomRecord(meta.id);
      if (existing) {
        const nextRec: RomRecord = {
          ...existing,
          hasSram: true,
          sramUpdatedAt: updatedAt,
        };
        await runTx(STORE_ROMS, 'readwrite', (s) => s.put(nextRec));
        nextIndex.push(stripRomData(nextRec));
        matched += 1;
        continue;
      }
    }
    nextIndex.push(meta);
  }

  if (matched > 0) {
    await writeLibraryIndex(nextIndex);
  }
  return matched;
}

/**
 * Insère ou met à jour un lot d'instantanés (métadonnées + miniature, ou blob Web)
 * en une seule transaction IndexedDB lors d'une restauration d'archive .zip.
 */
export async function putSaveStatesBatch(
  entries: SaveStateEntry[]
): Promise<void> {
  if (entries.length === 0) return;
  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_STATES, 'readwrite');
    const store = tx.objectStore(STORE_STATES);
    for (const entry of entries) {
      store.put(entry);
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () =>
      reject(tx.error ?? new Error('Erreur restauration des instantanés'));
  });
  requestPersistentStorage();
}

// --- Dispositions personnalisées des boutons ---

interface LayoutRecord {
  key: string;
  layout: ConsoleControlLayout;
}

function layoutKey(consoleId: ConsoleId, orientation: OrientationMode): string {
  return `v2:${consoleId}:${orientation}`;
}

export async function getSavedLayout(
  consoleId: ConsoleId,
  orientation: OrientationMode
): Promise<ConsoleControlLayout | null> {
  const rec = await runTx<LayoutRecord | undefined>(STORE_LAYOUTS, 'readonly', (s) =>
    s.get(layoutKey(consoleId, orientation))
  );
  return rec?.layout ?? null;
}

export async function saveCustomLayout(
  consoleId: ConsoleId,
  orientation: OrientationMode,
  layout: ConsoleControlLayout
): Promise<void> {
  await runTx(STORE_LAYOUTS, 'readwrite', (s) =>
    s.put({ key: layoutKey(consoleId, orientation), layout } satisfies LayoutRecord)
  );
}

export async function clearSavedLayout(
  consoleId: ConsoleId,
  orientation: OrientationMode
): Promise<void> {
  await runTx(STORE_LAYOUTS, 'readwrite', (s) =>
    s.delete(layoutKey(consoleId, orientation))
  );
}

// --- Réglages globaux ---

export async function loadSettings(): Promise<AppSettings> {
  const rec = await runTx<{ key: string; value: Partial<AppSettings> } | undefined>(
    STORE_META,
    'readonly',
    (s) => s.get('settings')
  );
  // Vitesse d'avance rapide plafonnée à ×2
  return {
    ...DEFAULT_SETTINGS,
    ...(rec?.value ?? {}),
    fastForwardSpeed: 2,
  };
}

export async function saveSettings(settings: AppSettings): Promise<void> {
  await runTx(STORE_META, 'readwrite', (s) =>
    s.put({ key: 'settings', value: settings })
  );
}

// --- Configuration avancée des manettes (remapping par console, raccourcis, J1/J2) ---

export async function loadGamepadConfig(): Promise<GamepadConfig> {
  const rec = await runTx<{ key: string; value: Partial<GamepadConfig> } | undefined>(
    STORE_META,
    'readonly',
    (s) => s.get('gamepad-config')
  );
  return normalizeGamepadConfig(rec?.value);
}

export async function saveGamepadConfig(config: GamepadConfig): Promise<void> {
  await runTx(STORE_META, 'readwrite', (s) =>
    s.put({ key: 'gamepad-config', value: config })
  );
}

export async function savePreferredShell(
  romId: string,
  shellId: ShellThemeId
): Promise<void> {
  await updateRomMetadata(romId, { preferredShell: shellId });
}

export async function toggleRomFavorite(
  romId: string,
  isFavorite: boolean
): Promise<RomMetadata | null> {
  return updateRomMetadata(romId, { isFavorite });
}

// --- Codes de triche par cartouche (stockage local IndexedDB, 100 % gratuit) ---

export async function listCheats(romId: string): Promise<CheatEntry[]> {
  const db = await openDatabase();
  const items = await new Promise<CheatEntry[]>((resolve, reject) => {
    const tx = db.transaction(STORE_CHEATS, 'readonly');
    const index = tx.objectStore(STORE_CHEATS).index('byRomId');
    const req = index.getAll(IDBKeyRange.only(romId));
    req.onsuccess = () => resolve((req.result as CheatEntry[]) ?? []);
    req.onerror = () => reject(req.error ?? new Error('Erreur lecture codes de triche'));
  });
  return items.sort((a, b) => b.createdAt - a.createdAt);
}

export async function saveCheat(entry: CheatEntry): Promise<void> {
  await runTx(STORE_CHEATS, 'readwrite', (s) => s.put(entry));
  requestPersistentStorage();
}

export async function saveCheatsBulk(entries: CheatEntry[]): Promise<void> {
  if (entries.length === 0) return;
  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_CHEATS, 'readwrite');
    const store = tx.objectStore(STORE_CHEATS);
    for (const entry of entries) {
      store.put(entry);
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Erreur import codes de triche'));
  });
  requestPersistentStorage();
}

export async function deleteCheat(id: string): Promise<void> {
  await runTx(STORE_CHEATS, 'readwrite', (s) => s.delete(id));
}

export async function deleteAllCheats(romId: string): Promise<void> {
  const current = await listCheats(romId);
  if (current.length === 0) return;
  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_CHEATS, 'readwrite');
    const store = tx.objectStore(STORE_CHEATS);
    for (const entry of current) {
      store.delete(entry.id);
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () =>
      reject(tx.error ?? new Error('Erreur suppression des codes de triche'));
  });
}

export async function disableAllCheats(romId: string): Promise<CheatEntry[]> {
  const current = await listCheats(romId);
  const updated = current.map((c) => ({ ...c, enabled: false }));
  await saveCheatsBulk(updated);
  return updated;
}

// --- Cache local (30 jours) des index de jaquettes libretro-thumbnails ---

interface BoxartIndexCache {
  key: string;
  names: string[];
  updatedAt: number;
}

const INDEX_TTL_MS = 30 * 24 * 60 * 60 * 1000;

export async function getCachedBoxartIndex(
  consoleId: ConsoleId
): Promise<string[] | null> {
  const rec = await runTx<BoxartIndexCache | undefined>(
    STORE_META,
    'readonly',
    (s) => s.get(`boxart-index:${consoleId}`)
  );
  if (!rec || !Array.isArray(rec.names)) return null;
  if (Date.now() - rec.updatedAt > INDEX_TTL_MS) return null;
  return rec.names;
}

export async function saveCachedBoxartIndex(
  consoleId: ConsoleId,
  names: string[]
): Promise<void> {
  await runTx(STORE_META, 'readwrite', (s) =>
    s.put({
      key: `boxart-index:${consoleId}`,
      names,
      updatedAt: Date.now(),
    } satisfies BoxartIndexCache)
  );
}
