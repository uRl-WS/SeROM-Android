/**
 * @author Thomas Perrot <thomas.perrot35@gmail.com>
 * @copyright Copyright (c) 2026 Thomas Perrot.
 * @license GPL-3.0-or-later
 */

import { isNativeAndroid } from '../platform/nativeBridge';
import { NativeEmulatorEngine } from './nativeEngine';
import type { EmulatorEngine } from './types';
import { WebEmulatorEngine } from './webEngine';

/**
 * Sélectionne automatiquement le moteur d'émulation optimal selon la plateforme :
 * - Navigateur / PWA (Cloudflare) : Nostalgist WebAssembly (WebEmulatorEngine)
 * - APK / AAB Android : Plugin Kotlin natif + LibretroDroid C++ ARM64 (NativeEmulatorEngine)
 */
export function createEmulatorEngine(): EmulatorEngine {
  if (__SEROM_ANDROID__ || isNativeAndroid()) {
    return new NativeEmulatorEngine();
  }
  return new WebEmulatorEngine();
}
