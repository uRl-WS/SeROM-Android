/**
 * @author Thomas Perrot <thomas.perrot35@gmail.com>
 * @copyright Copyright (c) 2026 Thomas Perrot.
 * @license GPL-3.0-or-later
 */

import { Capacitor, registerPlugin } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import type {
  BiosFileName,
  ColorSchemePreference,
  ConsoleId,
} from '../types/serom';

export interface NativeImportedRom {
  id: string;
  title: string;
  fileName: string;
  consoleId: ConsoleId;
  sizeBytes: number;
  nativePath: string;
  hasExistingSram?: boolean;
  existingSramUpdatedAt?: number | null;
}

export interface NativeImportResult {
  imported: NativeImportedRom[];
  errors: string[];
  cancelled?: boolean;
}

export interface SeromStoragePlugin {
  /** Ouvre le sélecteur Android SAF et extrait ROM/.zip/.7z en streaming vers filesDir/serom/roms */
  pickAndImportRoms(): Promise<NativeImportResult>;
  /** Écrit un fichier ROM binaire (base64) si importé hors SAF (repli) */
  writeRomBase64(options: {
    romId: string;
    fileName: string;
    dataBase64: string;
  }): Promise<{ nativePath: string; sizeBytes: number }>;
  /** Lit une ROM native (utilisé par Nostalgist en PR 1 avant le passage à LibretroDroid en PR 2) */
  readRomBase64(options: { romId: string }): Promise<{
    dataBase64: string;
    fileName: string;
    nativePath: string;
  }>;
  /** Retourne le chemin absolu sur disque d'une ROM native */
  getRomPath(options: { romId: string }): Promise<{
    exists: boolean;
    nativePath: string | null;
  }>;
  /** Supprime la ROM (et optionnellement ses sauvegardes si keepSaves === false) */
  deleteRomFiles(options: {
    romId: string;
    keepSaves?: boolean;
    consoleId?: ConsoleId;
  }): Promise<{
    migratedToId?: string | null;
    migratedStatesDir?: string | null;
  }>;

  /** Vérifie rapidement si un fichier SRAM .sav existe pour cette empreinte ROM */
  checkSramExists(options: { romId: string }): Promise<{
    exists: boolean;
    updatedAt: number | null;
  }>;

  /** Sauvegardes cartouche SRAM (.sav / .srm) */
  writeSramBase64(options: {
    romId: string;
    dataBase64: string;
  }): Promise<{ nativePath: string; sizeBytes: number }>;
  readSramBase64(options: { romId: string }): Promise<{
    exists: boolean;
    dataBase64: string | null;
    nativePath: string | null;
  }>;
  deleteSramFile(options: { romId: string }): Promise<void>;
  /** Supprime le .sav et tous les instantanés (.state) d'un jeu sur le stockage natif */
  deleteGameSaves(options: { romId: string }): Promise<{
    deletedSram: boolean;
    deletedStates: number;
  }>;
  /** Supprime toutes les sauvegardes (.sav) et tous les instantanés (.state) de tous les jeux */
  deleteAllSaves(): Promise<{
    deletedSramCount: number;
    deletedStateCount: number;
  }>;

  /** Instantanés (Save States) sur disque natif */
  writeSaveStateBase64(options: {
    romId: string;
    stateId: string;
    dataBase64: string;
  }): Promise<{ nativePath: string; sizeBytes: number }>;
  writeSaveStateChunk(options: {
    romId: string;
    stateId: string;
    chunkBase64: string;
    append: boolean;
  }): Promise<{ nativePath: string; sizeBytes: number }>;
  readSaveStateBase64(options: {
    romId: string;
    stateId: string;
  }): Promise<{ exists: boolean; dataBase64: string | null }>;
  deleteSaveStateFile(options: {
    romId: string;
    stateId: string;
  }): Promise<void>;

  /** Fichiers système BIOS DS optionnels */
  writeBiosBase64(options: {
    fileName: BiosFileName;
    dataBase64: string;
  }): Promise<{ nativePath: string }>;
  readBiosBase64(options: {
    fileName: BiosFileName;
  }): Promise<{ exists: boolean; dataBase64: string | null }>;
  deleteBiosFile(options: { fileName: BiosFileName }): Promise<void>;
  listBiosFiles(): Promise<{ files: BiosFileName[]; biosDir: string }>;

  /** Partage / Export natif via Android FileProvider (Intent.ACTION_SEND — idéal captures PNG) */
  shareFileBase64(options: {
    fileName: string;
    mimeType: string;
    dataBase64: string;
    chooserTitle?: string;
  }): Promise<{ shared: boolean }>;

  /** Enregistrement local natif via Android SAF (Intent.ACTION_CREATE_DOCUMENT — Mes fichiers, SD, Drive) */
  saveFileBase64(options: {
    fileName: string;
    mimeType: string;
    dataBase64: string;
  }): Promise<{
    saved: boolean;
    cancelled: boolean;
    displayName?: string;
  }>;

  /** Inventaire natif des fichiers .sav et instantanés .state sur disque */
  listSavedRomSummaries(): Promise<{
    sramRomIds: string[];
    sramBytesByRom: Record<string, number>;
    stateCounts: Record<string, number>;
    stateBytesByRom: Record<string, number>;
  }>;

  /** Construit en streaming disque une archive .zip de sauvegardes et l'enregistre via ACTION_CREATE_DOCUMENT */
  exportSavesArchive(options: {
    fileName: string;
    manifestJson: string;
    romIds: string[];
    includeStates: boolean;
  }): Promise<{
    saved: boolean;
    cancelled: boolean;
    sramCount: number;
    stateCount: number;
    sizeBytes: number;
    displayName?: string;
  }>;

  /** Ouvre un sélecteur SAF .zip et restaure en streaming les .sav / .state sur disque natif */
  pickAndImportSavesArchive(): Promise<{
    cancelled: boolean;
    manifestJson: string | null;
    restoredSramRomIds: string[];
    restoredStates: Array<{
      romId: string;
      stateId: string;
      nativePath: string;
    }>;
  }>;

  /** Ouvre un sélecteur SAF universel (tous fichiers) pour importer un .sav/.srm/.dsv ou un .zip sur un jeu précis */
  pickAndImportGameSave(options: { romId: string }): Promise<{
    cancelled: boolean;
    sramImported: boolean;
    manifestJson: string | null;
    restoredStates: Array<{
      romId: string;
      stateId: string;
      nativePath: string;
    }>;
    displayName?: string;
  }>;
}

export interface SeromSystemPlugin {
  /** Active ou désactive le plein écran immersif Android (barres système cachées, swipe transitoire) */
  setImmersiveMode(options: { enabled: boolean }): Promise<{ immersive: boolean }>;
  /** Règle la teinte des icônes des barres système (AndroidX WindowInsetsControllerCompat, zéro API dépréciée) */
  setSystemBarsStyle(options: { light: boolean }): Promise<void>;
  /** Empêche la mise en veille de l'écran pendant une partie (manettes Bluetooth) */
  setKeepScreenOn(options: { enabled: boolean }): Promise<void>;
  /** Demande discrètement le flux natif Google Play In-App Review (sans jamais bloquer ni lever d'erreur) */
  requestInAppReview(): Promise<{ requested: boolean }>;
  /** Récupère le statut actuel du mode immersif */
  getSystemInfo(): Promise<{
    sdkInt: number;
    immersive: boolean;
    appVersion: string;
  }>;
}

export interface SeromEmulatorPlugin {
  launch(options: {
    consoleId: ConsoleId;
    romId: string;
    romPath: string;
    screenFilter: string;
    dsScreenMode: string;
    orientation: string;
    n64RenderMode?: string;
    muted: boolean;
    leftPx: number;
    topPx: number;
    widthPx: number;
    heightPx: number;
  }): Promise<{ started: boolean; core: string }>;
  setViewportRect(options: {
    leftPx: number;
    topPx: number;
    widthPx: number;
    heightPx: number;
  }): Promise<void>;
  setDsScreenLayout(options: {
    mode: string;
    orientation: string;
  }): Promise<void>;
  setScreenFilter(options: { filter: string }): Promise<void>;
  sendButton(options: { button: string; pressed: boolean }): Promise<void>;
  releaseAllButtons(): Promise<void>;
  sendAnalog(options: {
    stick: 'left' | 'right';
    x: number;
    y: number;
  }): Promise<void>;
  sendTouchPointer(options: {
    u: number;
    v: number;
    pressed: boolean;
  }): Promise<void>;
  setPaused(options: { paused: boolean }): Promise<void>;
  setFastForward(options: {
    enabled: boolean;
    ratio: number;
  }): Promise<{ fastForward: boolean }>;
  setMuted(options: { muted: boolean }): Promise<{ muted: boolean }>;
  restart(): Promise<void>;
  saveStateToFile(options: {
    romId: string;
    stateId: string;
  }): Promise<{
    nativePath: string;
    sizeBytes: number;
    thumbnailDataUrl: string | null;
  }>;
  loadStateFromFile(options: {
    romId: string;
    stateId: string;
  }): Promise<{ loaded: boolean }>;
  saveSramToFile(options: {
    romId: string;
  }): Promise<{ saved: boolean; sizeBytes?: number; nativePath?: string }>;
  captureAndShareScreenshot(options: {
    fileName: string;
    chooserTitle?: string;
  }): Promise<{ shared: boolean }>;
  resetCheats(): Promise<void>;
  setCheat(options: {
    index: number;
    enabled: boolean;
    code: string;
  }): Promise<void>;
  destroy(): Promise<void>;
}

export const SeromEmulator = registerPlugin<SeromEmulatorPlugin>('SeromEmulator');
export const SeromStorage = registerPlugin<SeromStoragePlugin>('SeromStorage');
export const SeromSystem = registerPlugin<SeromSystemPlugin>('SeromSystem');

export function isNativeAndroid(): boolean {
  return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
}

/**
 * Détecte un navigateur mobile Android (Chrome, Firefox, Samsung Internet, etc.)
 * hors application native Capacitor, afin de proposer des conseils ciblés vers Google Play.
 */
export function isMobileAndroidBrowser(): boolean {
  if (isNativeAndroid() || typeof navigator === 'undefined') return false;
  return /Android/i.test(navigator.userAgent);
}

export async function setNativeImmersiveMode(enabled: boolean): Promise<boolean> {
  if (!isNativeAndroid()) return false;
  try {
    const res = await SeromSystem.setImmersiveMode({ enabled });
    return res.immersive;
  } catch {
    return false;
  }
}

export async function setNativeKeepScreenOn(enabled: boolean): Promise<void> {
  if (!isNativeAndroid()) return;
  try {
    await SeromSystem.setKeepScreenOn({ enabled });
  } catch {
    // Ignorer si indisponible
  }
}

/**
 * Écoute le bouton / geste Retour matériel Android.
 * Retourne une fonction de nettoyage synchrone.
 */
export function subscribeAndroidBackButton(
  handler: () => void
): () => void {
  if (!isNativeAndroid()) return () => undefined;

  let removed = false;
  let removeHandle: (() => Promise<void>) | null = null;

  void CapApp.addListener('backButton', () => {
    handler();
  }).then((listener) => {
    if (removed) {
      void listener.remove();
    } else {
      removeHandle = () => listener.remove();
    }
  });

  return () => {
    removed = true;
    if (removeHandle) {
      void removeHandle();
    }
  };
}

/**
 * Écoute le passage en pause / arrière-plan / premier plan sur Android
 * (appel entrant, verrouillage écran, changement d'appli) pour mettre en pause
 * et persister l'auto-save + la SRAM dès la première milliseconde.
 */
export function subscribeAndroidAppState(
  handler: (isActive: boolean) => void
): () => void {
  if (!isNativeAndroid()) return () => undefined;

  let removed = false;
  let lastActive: boolean | null = null;
  const removeHandles: Array<() => Promise<void>> = [];

  const emit = (isActive: boolean) => {
    if (lastActive === isActive) return;
    lastActive = isActive;
    handler(isActive);
  };

  const attach = (
    promise: Promise<{ remove: () => Promise<void> }>
  ) => {
    void promise.then((listener) => {
      if (removed) {
        void listener.remove();
      } else {
        removeHandles.push(() => listener.remove());
      }
    });
  };

  attach(
    CapApp.addListener('appStateChange', ({ isActive }) => {
      emit(isActive);
    })
  );
  attach(
    CapApp.addListener('pause', () => {
      emit(false);
    })
  );
  attach(
    CapApp.addListener('resume', () => {
      emit(true);
    })
  );

  return () => {
    removed = true;
    for (const remove of removeHandles) {
      void remove();
    }
  };
}

export function exitAndroidApp(): void {
  if (!isNativeAndroid()) return;
  void CapApp.exitApp();
}

export function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, Math.min(i + chunkSize, bytes.length));
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

export function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

export async function blobToBase64(blob: Blob): Promise<string> {
  return arrayBufferToBase64(await blob.arrayBuffer());
}

/**
 * Enregistre un fichier de sauvegarde (.sav, .zip) localement :
 * - Sur Android natif : ouvre Intent.ACTION_CREATE_DOCUMENT (Mes fichiers, Téléchargements, SD ou Drive).
 * - Sur navigateur Web : téléchargement direct classique.
 */
export async function saveBinaryFile(
  blob: Blob,
  fileName: string,
  mimeType: string
): Promise<{ saved: boolean; cancelled: boolean; displayName?: string }> {
  if (isNativeAndroid()) {
    const dataBase64 = await blobToBase64(blob);
    return SeromStorage.saveFileBase64({
      fileName,
      mimeType,
      dataBase64,
    });
  }

  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return { saved: true, cancelled: false, displayName: fileName };
}

/**
 * Exporte un fichier binaire à partager (ex. captures d'écran PNG) :
 * - Sur Android natif : ouvre la feuille de partage système (Intent.ACTION_SEND).
 * - Sur navigateur Web : téléchargement direct classique.
 */
export async function exportBinaryFile(
  blob: Blob,
  fileName: string,
  mimeType: string,
  chooserTitle = 'Partager ou enregistrer'
): Promise<void> {
  if (isNativeAndroid()) {
    const dataBase64 = await blobToBase64(blob);
    await SeromStorage.shareFileBase64({
      fileName,
      mimeType,
      dataBase64,
      chooserTitle,
    });
    return;
  }

  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Chemin rapide pour les captures d'écran PNG sur Android :
 * évite la double conversion Blob -> ArrayBuffer -> btoa en JS.
 */
export async function exportBase64File(
  dataBase64: string,
  fileName: string,
  mimeType: string,
  chooserTitle = 'Partager ou enregistrer'
): Promise<void> {
  if (isNativeAndroid()) {
    await SeromStorage.shareFileBase64({
      fileName,
      mimeType,
      dataBase64,
      chooserTitle,
    });
    return;
  }

  const blob = new Blob([base64ToArrayBuffer(dataBase64)], { type: mimeType });
  await exportBinaryFile(blob, fileName, mimeType, chooserTitle);
}

/**
 * Synchronise la couleur des icônes des barres système Android avec le thème actif
 * (icônes foncées sur thème Clair, icônes claires sur thème Sombre) via AndroidX
 * WindowInsetsControllerCompat (sans API dépréciée Android 15+).
 */
export async function setNativeStatusBarTheme(
  scheme: ColorSchemePreference
): Promise<void> {
  if (!isNativeAndroid()) return;
  const isLight =
    scheme === 'light' ||
    (scheme === 'system' &&
      typeof window !== 'undefined' &&
      !window.matchMedia('(prefers-color-scheme: dark)').matches);
  try {
    await SeromSystem.setSystemBarsStyle({ light: isLight });
  } catch {
    // Ignorer si indisponible
  }
}

/**
 * Demande discrètement le flux Google Play In-App Review sur Android natif.
 */
export async function requestNativeInAppReview(): Promise<boolean> {
  if (!isNativeAndroid()) return false;
  try {
    const res = await SeromSystem.requestInAppReview();
    return Boolean(res.requested);
  } catch {
    return false;
  }
}
