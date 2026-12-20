/**
 * @author Thomas Perrot <thomas.perrot35@gmail.com>
 * @copyright Copyright (c) 2026 Thomas Perrot. All rights reserved.
 * @license GPL-3.0-or-later
 */

import { useEffect, useState } from 'react';

export interface ConnectedGamepadInfo {
  index: number;
  id: string;
  shortName: string;
  buttonsCount: number;
  axesCount: number;
}

export interface GamepadLiveState {
  gamepads: ConnectedGamepadInfo[];
  count: number;
  /** Indices des boutons actuellement enfoncés (uniquement rempli si trackLiveInput=true) */
  pressedButtons: number[];
  /** Stick principal (x, y entre -1 et 1) */
  primaryAxes: { x: number; y: number };
  /** Horodatage de la dernière entrée physique détectée */
  lastInputAt: number;
}

function cleanGamepadName(rawId: string): string {
  // Nettoie les suffixes techniques Chrome/Android du type "(STANDARD GAMEPAD Vendor: 054c Product: 0ce6)"
  const stripped = rawId
    .replace(/\s*\([^)]*Vendor:[^)]*\)\s*/gi, '')
    .replace(/\s*\(STANDARD GAMEPAD\)\s*/gi, '')
    .trim();
  if (!stripped) return 'Gamepad';
  return stripped.length > 34 ? `${stripped.slice(0, 33)}…` : stripped;
}

function readConnectedGamepads(): ConnectedGamepadInfo[] {
  if (typeof navigator === 'undefined' || !navigator.getGamepads) return [];
  try {
    const pads = navigator.getGamepads();
    const result: ConnectedGamepadInfo[] = [];
    for (const pad of pads) {
      if (!pad || !pad.connected) continue;
      result.push({
        index: pad.index,
        id: pad.id,
        shortName: cleanGamepadName(pad.id),
        buttonsCount: pad.buttons.length,
        axesCount: pad.axes.length,
      });
    }
    return result;
  } catch {
    return [];
  }
}

function sameGamepadList(
  a: ConnectedGamepadInfo[],
  b: ConnectedGamepadInfo[]
): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    if (a[i].index !== b[i].index || a[i].id !== b[i].id) return false;
  }
  return true;
}

function sameNumberArray(a: number[], b: number[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

/**
 * Détecte les manettes Bluetooth / USB connectées via la Gamepad API.
 * En mode léger (par défaut), écoute les événements connexion/déconnexion et vérifie à l'initialisation.
 * En mode testeur (`trackLiveInput: true`), lit également les boutons enfoncés à 60 Hz.
 */
export function useConnectedGamepads(options?: {
  trackLiveInput?: boolean;
}): GamepadLiveState {
  const trackLiveInput = Boolean(options?.trackLiveInput);
  const [gamepads, setGamepads] = useState<ConnectedGamepadInfo[]>(
    readConnectedGamepads
  );
  const [pressedButtons, setPressedButtons] = useState<number[]>([]);
  const [primaryAxes, setPrimaryAxes] = useState<{ x: number; y: number }>({
    x: 0,
    y: 0,
  });
  const [lastInputAt, setLastInputAt] = useState(0);

  useEffect(() => {
    const sync = () => {
      const next = readConnectedGamepads();
      setGamepads((prev) => (sameGamepadList(prev, next) ? prev : next));
    };

    sync();
    window.addEventListener('gamepadconnected', sync);
    window.addEventListener('gamepaddisconnected', sync);
    window.addEventListener('focus', sync);

    // Sur certains WebView Android, gamepadconnected ne se déclenche qu'après un sondage périodique léger
    const pollTimer = window.setInterval(sync, 2000);

    return () => {
      window.removeEventListener('gamepadconnected', sync);
      window.removeEventListener('gamepaddisconnected', sync);
      window.removeEventListener('focus', sync);
      window.clearInterval(pollTimer);
    };
  }, []);

  useEffect(() => {
    if (!trackLiveInput) {
      setPressedButtons([]);
      setPrimaryAxes({ x: 0, y: 0 });
      return;
    }

    let rafId = 0;
    const pollLive = () => {
      try {
        const pads = navigator.getGamepads ? navigator.getGamepads() : [];
        const activeBtns: number[] = [];
        let axX = 0;
        let axY = 0;
        let anyInput = false;

        for (const pad of pads) {
          if (!pad || !pad.connected) continue;
          for (let i = 0; i < pad.buttons.length; i += 1) {
            const btn = pad.buttons[i];
            if (btn && (btn.pressed || btn.value > 0.5)) {
              if (!activeBtns.includes(i)) activeBtns.push(i);
              anyInput = true;
            }
          }
          if (pad.axes.length >= 2) {
            const rx = Math.abs(pad.axes[0]) > 0.18 ? pad.axes[0] : 0;
            const ry = Math.abs(pad.axes[1]) > 0.18 ? pad.axes[1] : 0;
            if (rx !== 0 || ry !== 0) {
              axX = Math.round(rx * 20) / 20;
              axY = Math.round(ry * 20) / 20;
              anyInput = true;
            }
          }
        }

        setPressedButtons((prev) =>
          sameNumberArray(prev, activeBtns) ? prev : activeBtns
        );
        setPrimaryAxes((prev) =>
          prev.x === axX && prev.y === axY ? prev : { x: axX, y: axY }
        );
        if (anyInput) {
          setLastInputAt(Date.now());
        }
      } catch {
        // Ignorer
      }
      rafId = window.requestAnimationFrame(pollLive);
    };

    rafId = window.requestAnimationFrame(pollLive);
    return () => window.cancelAnimationFrame(rafId);
  }, [trackLiveInput]);

  return {
    gamepads,
    count: gamepads.length,
    pressedButtons,
    primaryAxes,
    lastInputAt,
  };
}
