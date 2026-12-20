/**
 * @author Thomas Perrot <thomas.perrot35@gmail.com>
 * @copyright Copyright (c) 2026 Thomas Perrot. All rights reserved.
 * @license GPL-3.0-or-later
 */

import { SeromEmulator, SeromStorage } from '../platform/nativeBridge';
import type {
  AnalogStickId,
  DsScreenMode,
  OrientationMode,
  RetroButton,
  ScreenFilter,
} from '../types/serom';
import type {
  EmulatorEngine,
  LaunchEmulatorOptions,
  SaveStateResult,
  ScreenViewportRect,
} from './types';

/**
 * Moteur d'émulation natif C++ ARM64 sur Android (Kotlin + LibretroDroid 0.13.2).
 * Exécute les cœurs .so ARM64 embarqués hors-ligne en OpenGL ES 60 ips derrière
 * les coques néo-rétro SéROM, avec écriture directe disque pour SRAM et instantanés.
 */
export class NativeEmulatorEngine implements EmulatorEngine {
  readonly kind = 'android-native' as const;

  private isRunning = false;
  private isFastForwarding = false;
  private isPaused = false;
  private isMuted = false;
  private fastForwardRatio: 2 | 4 = 2;
  private pressedButtons = new Set<RetroButton>();
  private lastViewportKey = '';

  get active(): boolean {
    return this.isRunning;
  }

  async launch(options: LaunchEmulatorOptions): Promise<void> {
    await this.destroy();

    let resolvedPath = options.romPath;
    if (!resolvedPath) {
      const lookup = await SeromStorage.getRomPath({ romId: options.romId });
      resolvedPath = lookup.nativePath ?? undefined;
    }
    if (!resolvedPath) {
      throw new Error('Chemin natif de la cartouche introuvable sur Android.');
    }

    const dpr = options.initialViewportRect?.devicePixelRatio ?? (window.devicePixelRatio || 1);
    const leftPx = Math.round((options.initialViewportRect?.left ?? 0) * dpr);
    const topPx = Math.round((options.initialViewportRect?.top ?? 0) * dpr);
    const widthPx = Math.max(64, Math.round((options.initialViewportRect?.width ?? 320) * dpr));
    const heightPx = Math.max(64, Math.round((options.initialViewportRect?.height ?? 240) * dpr));

    this.fastForwardRatio = options.fastForwardRatio;
    this.isMuted = options.volume <= 0.001;
    this.isFastForwarding = false;
    this.isPaused = false;
    this.pressedButtons.clear();
    this.lastViewportKey = `${leftPx}:${topPx}:${widthPx}:${heightPx}`;

    await SeromEmulator.launch({
      consoleId: options.consoleId,
      romId: options.romId,
      romPath: resolvedPath,
      screenFilter: options.screenFilter ?? 'sharp',
      dsScreenMode: options.dsScreenMode ?? 'both',
      orientation: options.orientation ?? 'portrait',
      n64RenderMode: options.n64RenderMode ?? 'auto',
      muted: this.isMuted,
      leftPx,
      topPx,
      widthPx,
      heightPx,
    });

    this.isRunning = true;
  }

  resize(_width: number, _height: number): void {
    // Géré précisément par setViewportRect()
  }

  setViewportRect(rect: ScreenViewportRect): void {
    const dpr = rect.devicePixelRatio || 1;
    const leftPx = Math.round(rect.left * dpr);
    const topPx = Math.round(rect.top * dpr);
    const widthPx = Math.max(64, Math.round(rect.width * dpr));
    const heightPx = Math.max(64, Math.round(rect.height * dpr));
    const key = `${leftPx}:${topPx}:${widthPx}:${heightPx}`;
    if (key === this.lastViewportKey) return;
    this.lastViewportKey = key;

    if (!this.isRunning) return;
    void SeromEmulator.setViewportRect({ leftPx, topPx, widthPx, heightPx }).catch(
      () => undefined
    );
  }

  setDsScreenLayout(mode: DsScreenMode, orientation: OrientationMode): void {
    if (!this.isRunning) return;
    void SeromEmulator.setDsScreenLayout({ mode, orientation }).catch(
      () => undefined
    );
  }

  setScreenFilter(filter: ScreenFilter): void {
    if (!this.isRunning) return;
    void SeromEmulator.setScreenFilter({ filter }).catch(() => undefined);
  }

  pressDown(button: RetroButton): void {
    if (!this.isRunning || this.pressedButtons.has(button)) return;
    this.pressedButtons.add(button);
    void SeromEmulator.sendButton({ button, pressed: true }).catch(() => undefined);
  }

  pressUp(button: RetroButton): void {
    if (!this.isRunning || !this.pressedButtons.has(button)) return;
    this.pressedButtons.delete(button);
    void SeromEmulator.sendButton({ button, pressed: false }).catch(() => undefined);
  }

  releaseAllButtons(): void {
    this.pressedButtons.clear();
    if (!this.isRunning) return;
    void SeromEmulator.releaseAllButtons().catch(() => undefined);
  }

  sendTouchPointer(u: number, v: number, pressed: boolean): void {
    if (!this.isRunning) return;
    void SeromEmulator.sendTouchPointer({ u, v, pressed }).catch(() => undefined);
  }

  sendAnalog(stick: AnalogStickId, x: number, y: number): void {
    if (!this.isRunning) return;
    const cx = Math.max(-1, Math.min(1, x));
    const cy = Math.max(-1, Math.min(1, y));
    void SeromEmulator.sendAnalog({ stick, x: cx, y: cy }).catch(() => undefined);
  }

  setFastForward(enabled: boolean): boolean {
    if (!this.isRunning) return false;
    this.isFastForwarding = enabled;
    void SeromEmulator.setFastForward({
      enabled,
      ratio: this.fastForwardRatio,
    }).catch(() => undefined);
    return this.isFastForwarding;
  }

  toggleFastForward(): boolean {
    return this.setFastForward(!this.isFastForwarding);
  }

  pause(): void {
    if (!this.isRunning || this.isPaused) return;
    this.isPaused = true;
    void SeromEmulator.setPaused({ paused: true }).catch(() => undefined);
  }

  resume(): void {
    if (!this.isRunning || !this.isPaused) return;
    this.isPaused = false;
    void SeromEmulator.setPaused({ paused: false }).catch(() => undefined);
  }

  restart(): void {
    if (!this.isRunning) return;
    this.isFastForwarding = false;
    this.isPaused = false;
    void SeromEmulator.restart().catch(() => undefined);
  }

  applyVolume(volume: number): void {
    this.isMuted = volume <= 0.001;
    if (!this.isRunning) return;
    void SeromEmulator.setMuted({ muted: this.isMuted }).catch(() => undefined);
  }

  toggleMute(): boolean {
    this.isMuted = !this.isMuted;
    if (this.isRunning) {
      void SeromEmulator.setMuted({ muted: this.isMuted }).catch(() => undefined);
    }
    return this.isMuted;
  }

  async saveStateNative(
    romId: string,
    stateId: string
  ): Promise<{ nativePath: string; thumbnailDataUrl: string | null }> {
    if (!this.isRunning) {
      throw new Error('Aucun jeu en cours.');
    }
    const res = await SeromEmulator.saveStateToFile({ romId, stateId });
    return {
      nativePath: res.nativePath,
      thumbnailDataUrl: res.thumbnailDataUrl ?? null,
    };
  }

  async loadStateNative(romId: string, stateId: string): Promise<void> {
    if (!this.isRunning) {
      throw new Error('Aucun jeu en cours.');
    }
    await SeromEmulator.loadStateFromFile({ romId, stateId });
  }

  async saveSramNative(
    romId: string
  ): Promise<{ saved: boolean; sizeBytes: number }> {
    if (!this.isRunning) return { saved: false, sizeBytes: 0 };
    const res = await SeromEmulator.saveSramToFile({ romId });
    return {
      saved: Boolean(res.saved),
      sizeBytes: res.sizeBytes ?? 0,
    };
  }

  async applyCheats(cheats: { code: string; enabled: boolean }[]): Promise<void> {
    if (!this.isRunning) return;
    try {
      await SeromEmulator.resetCheats();
    } catch {
      // Ignorer si indisponible
    }
    const active = cheats.filter(
      (item) => item.enabled && item.code.trim().length > 0
    );
    for (let i = 0; i < active.length; i++) {
      try {
        await SeromEmulator.setCheat({
          index: i,
          enabled: true,
          code: active[i].code,
        });
      } catch {
        // Ignorer un code mal formaté sans couper la partie
      }
    }
  }

  async captureAndShareScreenshotNative(fileName: string): Promise<void> {
    if (!this.isRunning) {
      throw new Error('Aucun jeu en cours.');
    }
    await SeromEmulator.captureAndShareScreenshot({
      fileName,
      chooserTitle: 'Partager ou enregistrer la capture',
    });
  }

  async saveState(): Promise<SaveStateResult> {
    throw new Error('Utilisez saveStateNative sur Android.');
  }

  async loadState(_stateBlob: Blob): Promise<void> {
    throw new Error('Utilisez loadStateNative sur Android.');
  }

  async readSram(_timeoutMs?: number): Promise<Blob | null> {
    return null;
  }

  async captureScreenshotBlob(): Promise<Blob | null> {
    return null;
  }

  async destroy(): Promise<void> {
    this.pressedButtons.clear();
    if (!this.isRunning) return;
    this.isRunning = false;
    this.isFastForwarding = false;
    this.isPaused = false;
    this.lastViewportKey = '';
    try {
      await SeromEmulator.destroy();
    } catch {
      // Nettoyage best-effort
    }
  }
}
