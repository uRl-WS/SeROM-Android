/**
 * @author Thomas Perrot <thomas.perrot35@gmail.com>
 * @copyright Copyright (c) 2026 Thomas Perrot. All rights reserved.
 * @license GPL-3.0-or-later
 */

import type {
  AnalogStickId,
  BiosFileName,
  ConsoleId,
  DsScreenMode,
  MegaDrivePadMode,
  N64RenderMode,
  OrientationMode,
  RetroButton,
  ScreenFilter,
} from '../types/serom';

export type EmulatorBackendKind = 'web-wasm' | 'android-native';

export interface ScreenViewportRect {
  left: number;
  top: number;
  width: number;
  height: number;
  devicePixelRatio: number;
}

export interface LaunchEmulatorOptions {
  canvas: HTMLCanvasElement;
  consoleId: ConsoleId;
  romId: string;
  fileName: string;
  /** Présent sur Web (et en repli Android PR 1 avant LibretroDroid en PR 2) */
  romData?: ArrayBuffer;
  /** Chemin natif sur disque Android (utilisé par LibretroDroid en PR 2 sans charge RAM) */
  romPath?: string;
  sramBlob: Blob | null;
  biosFiles?: { fileName: BiosFileName; fileContent: Blob }[];
  megaDrivePadMode?: MegaDrivePadMode;
  n64RenderMode?: N64RenderMode;
  screenFilter?: ScreenFilter;
  dsScreenMode?: DsScreenMode;
  orientation?: OrientationMode;
  initialViewportRect?: ScreenViewportRect;
  volume: number;
  fastForwardRatio: 2 | 4;
}

export interface SaveStateResult {
  stateBlob: Blob;
  thumbnailDataUrl: string | null;
}

/**
 * Interface commune partagée par le moteur Web (Nostalgist WebAssembly)
 * et le moteur natif Android (Kotlin + LibretroDroid en PR 2).
 */
export interface EmulatorEngine {
  readonly kind: EmulatorBackendKind;
  readonly active: boolean;

  launch(options: LaunchEmulatorOptions): Promise<void>;
  resize(width: number, height: number): void;

  pressDown(button: RetroButton): void;
  pressUp(button: RetroButton): void;
  releaseAllButtons(): void;

  setFastForward(enabled: boolean): boolean;
  toggleFastForward(): boolean;

  pause(): void;
  resume(): void;
  restart(): void;

  applyVolume(volume: number): void;
  toggleMute(): boolean;

  saveState(): Promise<SaveStateResult>;
  loadState(stateBlob: Blob): Promise<void>;
  readSram(timeoutMs?: number): Promise<Blob | null>;
  captureScreenshotBlob(): Promise<Blob | null>;
  captureScreenshotDataUrl?(): string | null;

  /** Hooks directs disque / GPU utilisés par le moteur natif Android (LibretroDroid) */
  saveStateNative?(
    romId: string,
    stateId: string
  ): Promise<{ nativePath: string; thumbnailDataUrl: string | null }>;
  loadStateNative?(romId: string, stateId: string): Promise<void>;
  saveSramNative?(romId: string): Promise<{ saved: boolean; sizeBytes: number }>;
  captureAndShareScreenshotNative?(fileName: string): Promise<void>;

  /** Hooks optionnels utilisés par le moteur natif Android (LibretroDroid) */
  setScreenFilter?(filter: ScreenFilter): void;
  setViewportRect?(rect: ScreenViewportRect): void;
  setDsScreenLayout?(mode: DsScreenMode, orientation: OrientationMode): void;
  sendTouchPointer?(u: number, v: number, pressed: boolean): void;
  sendAnalog?(stick: AnalogStickId, x: number, y: number): void;
  applyCheats?(cheats: { code: string; enabled: boolean }[]): Promise<void>;

  destroy(): Promise<void>;
}
