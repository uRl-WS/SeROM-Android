/**
 * @author Thomas Perrot <thomas.perrot35@gmail.com>
 * @copyright Copyright (c) 2026 Thomas Perrot.
 * @license GPL-3.0-or-later
 */

import { Nostalgist } from 'nostalgist';
import { CONSOLES } from '../data/shells';
import type { RetroButton } from '../types/serom';
import type {
  EmulatorEngine,
  LaunchEmulatorOptions,
  SaveStateResult,
} from './types';

const MELONDS_CORE_BASE =
  'https://cdn.jsdelivr.net/gh/BinBashBanana/webretro@master/cores';

const PATCHED_CANVASES = new WeakSet<HTMLCanvasElement>();

/**
 * Force `preserveDrawingBuffer: true` sur le contexte WebGL du canvas émulateur.
 * Indispensable pour dupliquer sans latence le flux melonDS vers deux écrans
 * indépendants (haut / bas côte à côte) et garantir des captures d'écran nettes.
 */
function ensurePreserveDrawingBuffer(canvas: HTMLCanvasElement): void {
  if (PATCHED_CANVASES.has(canvas)) return;
  PATCHED_CANVASES.add(canvas);
  const originalGetContext = canvas.getContext.bind(canvas);
  canvas.getContext = ((
    contextId: string,
    contextAttributes?: Record<string, unknown>
  ) => {
    if (
      contextId === 'webgl' ||
      contextId === 'webgl2' ||
      contextId === 'experimental-webgl'
    ) {
      return originalGetContext(contextId, {
        ...(contextAttributes ?? {}),
        preserveDrawingBuffer: true,
      });
    }
    return originalGetContext(contextId, contextAttributes);
  }) as typeof canvas.getContext;
}

export class WebEmulatorEngine implements EmulatorEngine {
  readonly kind = 'web-wasm' as const;

  private instance: Nostalgist | null = null;
  private canvas: HTMLCanvasElement | null = null;
  private isFastForwarding = false;
  private isPaused = false;
  private isMuted = false;
  private lastVolume = 0.85;
  private pressedButtons = new Set<RetroButton>();

  async launch(options: LaunchEmulatorOptions): Promise<void> {
    await this.destroy();

    if (!options.romData) {
      throw new Error('Données de cartouche manquantes pour le moteur WebAssembly.');
    }

    const spec = CONSOLES[options.consoleId];
    if (options.consoleId === 'n64') {
      throw new Error(
        "La Nintendo 64 nécessite le moteur natif ARM64 de l'application Android SéROM."
      );
    }
    const isDs = options.consoleId === 'ds';
    const romBlob = new Blob([options.romData], {
      type: 'application/octet-stream',
    });

    this.canvas = options.canvas;
    ensurePreserveDrawingBuffer(options.canvas);
    this.lastVolume = options.volume;
    this.isMuted = options.volume <= 0.001;
    this.isFastForwarding = false;
    this.isPaused = false;
    this.pressedButtons.clear();

    const coreOption = isDs
      ? {
          name: 'melonds',
          js: `${MELONDS_CORE_BASE}/melonds_libretro.js`,
          wasm: `${MELONDS_CORE_BASE}/melonds_libretro.wasm`,
        }
      : spec.core;

    let coreConfig: Record<string, string> = {};
    if (isDs) {
      coreConfig = {
        melonds_boot_directly: 'enabled',
        melonds_touch_mode: 'Touch',
        melonds_screen_layout: 'Top/Bottom',
        melonds_threaded_renderer: 'disabled',
      };
    } else if (spec.core === 'mgba') {
      coreConfig = {
        mgba_gb_model: options.consoleId === 'gb' ? 'Game Boy' : 'Autodetect',
        mgba_skip_bios: 'ON',
      };
    } else if (spec.core === 'genesis_plus_gx') {
      coreConfig = {
        genesis_plus_gx_system_hw:
          options.consoleId === 'gg' ? 'game gear' : 'auto',
      };
    }

    // Rendu interne haute résolution en pixels entiers (Sharp Bilinear)
    const renderScale =
      isDs || options.consoleId === 'snes' || options.consoleId === 'md' ? 3 : 4;
    const renderSize = {
      width: spec.nativeWidth * renderScale,
      height: spec.nativeHeight * renderScale,
    };

    const retroarchConfig: Record<string, string | number | boolean> = {
      savestate_thumbnail_enable: false,
      fastforward_ratio: options.fastForwardRatio,
      audio_mute_enable: this.isMuted,
      video_smooth: false,
    };

    if (options.consoleId === 'md') {
      // 513 = MD Joypad 3 boutons, 1025 = MD Joypad 6 boutons dans genesis_plus_gx
      retroarchConfig.input_libretro_device_p1 =
        options.megaDrivePadMode === '6btn' ? 1025 : 513;
    }

    const nostalgist = await Nostalgist.launch({
      element: options.canvas,
      core: coreOption,
      rom: {
        fileName: options.fileName,
        fileContent: romBlob,
      },
      bios:
        isDs && options.biosFiles && options.biosFiles.length > 0
          ? options.biosFiles
          : undefined,
      sram: options.sramBlob ?? undefined,
      sramType: isDs ? 'sav' : 'srm',
      size: renderSize,
      cache: true,
      respondToGlobalEvents: false,
      style: {
        width: '100%',
        height: '100%',
        position: 'static',
        display: 'block',
        backgroundColor: '#090c10',
      },
      retroarchConfig,
      retroarchCoreConfig: coreConfig,
    });

    this.instance = nostalgist;
    this.applyVolume(options.volume);
  }

  get active(): boolean {
    return this.instance !== null;
  }

  resize(width: number, height: number): void {
    if (!this.instance) return;
    const w = Math.max(64, Math.round(width));
    const h = Math.max(64, Math.round(height));
    try {
      void this.instance.resize({ width: w, height: h });
    } catch {
      // Ignorer si démonté
    }
  }

  pressDown(button: RetroButton, port = 0): void {
    if (port !== 0 || !this.instance || this.pressedButtons.has(button)) return;
    this.pressedButtons.add(button);
    try {
      this.instance.pressDown(button);
    } catch {
      // Ignorer si l'instance vient d'être démontée
    }
  }

  pressUp(button: RetroButton, port = 0): void {
    if (port !== 0 || !this.instance || !this.pressedButtons.has(button)) return;
    this.pressedButtons.delete(button);
    try {
      this.instance.pressUp(button);
    } catch {
      // Ignorer si l'instance vient d'être démontée
    }
  }

  releaseAllButtons(): void {
    if (!this.instance) {
      this.pressedButtons.clear();
      return;
    }
    for (const btn of Array.from(this.pressedButtons)) {
      try {
        this.instance.pressUp(btn);
      } catch {
        // Ignorer
      }
    }
    this.pressedButtons.clear();
  }

  setFastForward(enabled: boolean): boolean {
    if (!this.instance) return false;
    if (enabled !== this.isFastForwarding) {
      try {
        this.instance.sendCommand('FAST_FORWARD');
        this.isFastForwarding = enabled;
      } catch {
        return this.isFastForwarding;
      }
    }
    return this.isFastForwarding;
  }

  toggleFastForward(): boolean {
    return this.setFastForward(!this.isFastForwarding);
  }

  pause(): void {
    if (!this.instance || this.isPaused) return;
    try {
      this.instance.pause();
      this.isPaused = true;
    } catch {
      // Ignorer
    }
  }

  resume(): void {
    if (!this.instance || !this.isPaused) return;
    try {
      this.instance.resume();
      this.isPaused = false;
    } catch {
      // Ignorer
    }
  }

  restart(): void {
    if (!this.instance) return;
    try {
      if (this.isFastForwarding) {
        this.setFastForward(false);
      }
      this.instance.restart();
      this.isPaused = false;
    } catch {
      // Ignorer
    }
  }

  applyVolume(volume: number): void {
    const clamped = Math.max(0, Math.min(1, volume));
    if (clamped > 0.05) {
      this.lastVolume = clamped;
    }
    if (!this.instance) {
      this.isMuted = clamped <= 0.001;
      return;
    }
    try {
      const api = this.instance as unknown as {
        setVolume?: (v: number) => void;
      };
      if (typeof api.setVolume === 'function') {
        api.setVolume(clamped);
        this.isMuted = clamped <= 0.001;
      } else if (clamped <= 0.001 && !this.isMuted) {
        this.instance.sendCommand('MUTE');
        this.isMuted = true;
      } else if (clamped > 0.001 && this.isMuted) {
        this.instance.sendCommand('MUTE');
        this.isMuted = false;
      }
    } catch {
      // Certains builds peuvent ne pas exposer _cmd_set_volume
    }
  }

  toggleMute(): boolean {
    if (!this.instance) return this.isMuted;
    const nextMuted = !this.isMuted;
    this.applyVolume(nextMuted ? 0 : this.lastVolume > 0.05 ? this.lastVolume : 0.85);
    return this.isMuted;
  }

  async saveState(): Promise<SaveStateResult> {
    if (!this.instance) {
      throw new Error('Aucun jeu en cours.');
    }

    const wasPaused = this.isPaused;
    if (wasPaused) {
      this.resume();
      await nextAnimationFrame();
    }

    try {
      const thumbnailDataUrl = this.captureCanvasSnapshot();
      const result = await Promise.race([
        this.instance.saveState(),
        new Promise<never>((_, reject) =>
          window.setTimeout(
            () => reject(new Error('Délai dépassé lors de la sauvegarde rapide.')),
            15000
          )
        ),
      ]);

      let finalThumb = thumbnailDataUrl;
      if (!finalThumb && result.thumbnail) {
        finalThumb = await blobToDataUrl(result.thumbnail);
      }
      return {
        stateBlob: result.state,
        thumbnailDataUrl: finalThumb,
      };
    } finally {
      if (wasPaused && this.instance) {
        this.pause();
      }
    }
  }

  async loadState(stateBlob: Blob): Promise<void> {
    if (!this.instance) {
      throw new Error('Aucun jeu en cours.');
    }
    const wasPaused = this.isPaused;
    if (wasPaused) {
      this.resume();
      await nextAnimationFrame();
    }
    try {
      await Promise.race([
        this.instance.loadState(stateBlob),
        new Promise<never>((_, reject) =>
          window.setTimeout(
            () => reject(new Error('Délai dépassé lors du chargement.')),
            15000
          )
        ),
      ]);
    } finally {
      if (wasPaused && this.instance) {
        this.pause();
      }
    }
  }

  async readSram(timeoutMs = 700): Promise<Blob | null> {
    if (!this.instance) return null;
    const wasPaused = this.isPaused;
    if (wasPaused) {
      this.resume();
      await nextAnimationFrame();
    }
    try {
      const blob = await Promise.race<Blob | null>([
        this.instance.saveSRAM(),
        new Promise<null>((resolve) =>
          window.setTimeout(() => resolve(null), timeoutMs)
        ),
      ]);
      if (blob && blob.size > 0) {
        return blob;
      }
      return null;
    } catch {
      return null;
    } finally {
      if (wasPaused && this.instance) {
        this.pause();
      }
    }
  }

  private captureCanvasSnapshot(): string | null {
    if (!this.canvas) return null;
    try {
      const dataUrl = this.canvas.toDataURL('image/webp', 0.72);
      return dataUrl.length > 64 ? dataUrl : null;
    } catch {
      return null;
    }
  }

  captureScreenshotDataUrl(): string | null {
    if (!this.canvas || this.canvas.width === 0 || this.canvas.height === 0) {
      return null;
    }
    try {
      const dataUrl = this.canvas.toDataURL('image/png');
      return dataUrl.length > 64 ? dataUrl : null;
    } catch {
      return null;
    }
  }

  async captureScreenshotBlob(): Promise<Blob | null> {
    if (!this.canvas || this.canvas.width === 0 || this.canvas.height === 0) {
      return null;
    }
    try {
      return await new Promise<Blob | null>((resolve) => {
        this.canvas?.toBlob((blob) => resolve(blob), 'image/png');
      });
    } catch {
      return null;
    }
  }

  async destroy(): Promise<void> {
    this.releaseAllButtons();
    if (!this.instance) return;
    const current = this.instance;
    this.instance = null;
    this.canvas = null;
    this.isFastForwarding = false;
    this.isPaused = false;
    try {
      current.exit({ removeCanvas: false });
    } catch {
      // Nettoyage best-effort
    }
  }
}

function nextAnimationFrame(): Promise<void> {
  return new Promise((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
  });
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Conversion miniature impossible'));
    reader.readAsDataURL(blob);
  });
}
