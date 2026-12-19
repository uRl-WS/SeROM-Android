/**
 * @author Thomas Perrot <thomas.perrot35@gmail.com>
 * @copyright Copyright (c) 2026 Thomas Perrot. All rights reserved.
 * @license GPL-3.0-or-later
 */

import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { isNativeAndroid } from '../platform/nativeBridge';

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (Ctor) {
      audioCtx = new Ctor();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    void audioCtx.resume();
  }
  return audioCtx;
}

/**
 * Déclenche une impulsion haptique douce :
 * - Sur Android natif (Capacitor) : vraies vibrations haptiques système via @capacitor/haptics.
 * - Sur navigateur Web : navigator.vibrate().
 */
export function triggerHaptic(
  enabled: boolean,
  pattern: number | number[] = 10
): void {
  if (!enabled) return;

  if (isNativeAndroid()) {
    try {
      if (Array.isArray(pattern)) {
        void Haptics.notification({ type: NotificationType.Success });
      } else if (pattern <= 9) {
        void Haptics.impact({ style: ImpactStyle.Light });
      } else {
        void Haptics.impact({ style: ImpactStyle.Medium });
      }
      return;
    } catch {
      // Repli silencieux sur navigator.vibrate
    }
  }

  if (
    typeof navigator !== 'undefined' &&
    typeof navigator.vibrate === 'function'
  ) {
    try {
      navigator.vibrate(pattern);
    } catch {
      // Ignorer silencieusement si bloqué par le navigateur
    }
  }
}

/** Joue un micro-son discret façon bouton physique ou fiole pétillante */
export function playUiTone(
  enabled: boolean,
  kind: 'tap' | 'inject' | 'save' | 'fit'
): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    if (kind === 'tap') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(220, now + 0.025);
      gain.gain.setValueAtTime(0.035, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.028);
      osc.start(now);
      osc.stop(now + 0.03);
    } else if (kind === 'inject') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.09);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
      osc.start(now);
      osc.stop(now + 0.15);
    } else if (kind === 'save') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, now);
      osc.frequency.setValueAtTime(880, now + 0.06);
      gain.gain.setValueAtTime(0.05, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
      osc.start(now);
      osc.stop(now + 0.17);
    } else if (kind === 'fit') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(360, now);
      osc.frequency.exponentialRampToValueAtTime(640, now + 0.07);
      gain.gain.setValueAtTime(0.045, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.1);
      osc.start(now);
      osc.stop(now + 0.11);
    }
  } catch {
    // Ne jamais bloquer l'interface sur un souci Web Audio
  }
}
