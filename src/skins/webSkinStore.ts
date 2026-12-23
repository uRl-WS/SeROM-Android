/**
 * @author Thomas Perrot <thomas.perrot35@gmail.com>
 * @copyright Copyright (c) 2026 Thomas Perrot.
 * @license GPL-3.0-or-later
 */

/**
 * Stockage local navigateur (IndexedDB dédiée) du skin communautaire actif
 * pour l'émulateur en ligne `serom.app/play`.
 * Même règle que sur Android : 1 seul skin actif à la fois (remplace le précédent).
 * Strictement exclu du bundle Android (`VITE_TARGET=android`).
 */

import type { InstalledCommunitySkin } from '../types/serom';
import {
  isAllowedRemoteSkinUrl,
  parseAndSanitizeWebSkinArchive,
  type SanitizedWebSkinArchive,
} from './webSkinSecurity';

const DB_NAME = 'serom-web-skin-v1';
const STORE_NAME = 'active-skin';
const ACTIVE_KEY = 'current';

function openSkinDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB indisponible'));
      return;
    }
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Erreur IndexedDB skin'));
  });
}

export async function loadWebInstalledSkin(): Promise<InstalledCommunitySkin | null> {
  try {
    const db = await openSkinDb();
    return await new Promise<InstalledCommunitySkin | null>((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(ACTIVE_KEY);
      req.onsuccess = () => {
        const val = req.result as InstalledCommunitySkin | undefined;
        resolve(val && typeof val === 'object' ? val : null);
      };
      req.onerror = () => resolve(null);
      tx.oncomplete = () => db.close();
    });
  } catch {
    return null;
  }
}

export async function saveWebInstalledSkin(
  skin: InstalledCommunitySkin
): Promise<void> {
  const db = await openSkinDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(skin, ACTIVE_KEY);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error('Impossible d’enregistrer le skin'));
    };
  });
}

export async function deleteWebInstalledSkin(): Promise<void> {
  try {
    const db = await openSkinDb();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(ACTIVE_KEY);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    });
  } catch {
    // Ignorer
  }
}

/** Installe un fichier local (.seromskin / .deltaskin / .manicskin / .gammaskin) après validation zéro risque. */
export async function installWebSkinFromFile(
  file: File
): Promise<SanitizedWebSkinArchive> {
  const buf = await file.arrayBuffer();
  const parsed = await parseAndSanitizeWebSkinArchive(buf, file.name);
  await saveWebInstalledSkin(parsed.skin);
  return parsed;
}

/** Télécharge un skin officiel / communautaire depuis SeROM-Android-Skins (URL vérifiée) et l'installe dans l'emplacement actif Web. */
export async function installWebSkinFromRemoteUrl(
  downloadUrl: string,
  fileName: string
): Promise<SanitizedWebSkinArchive> {
  if (!isAllowedRemoteSkinUrl(downloadUrl)) {
    throw new Error('Source de skin distante non autorisée par sécurité.');
  }
  const res = await fetch(downloadUrl);
  if (!res.ok) {
    throw new Error(`Téléchargement du skin impossible (HTTP ${res.status}).`);
  }
  const buf = await res.arrayBuffer();
  const parsed = await parseAndSanitizeWebSkinArchive(buf, fileName);
  await saveWebInstalledSkin(parsed.skin);
  return parsed;
}
