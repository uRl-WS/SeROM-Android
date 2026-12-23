/**
 * @author Thomas Perrot <thomas.perrot35@gmail.com>
 * @copyright Copyright (c) 2026 Thomas Perrot.
 * @license GPL-3.0-or-later
 */

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { useI18n } from '../i18n';

interface AnalogStickControlProps {
  disabled?: boolean;
  ariaLabel?: string;
  className?: string;
  onAnalogChange: (x: number, y: number) => void;
  onEngagePulse?: () => void;
}

const DEADZONE = 0.08;

/**
 * Stick analogique tactile inspiré de la N64 (cuvette à 8 encoches, chapeau concave,
 * zone morte calibrée, retour élastique au centre et throttling léger des événements).
 */
export function AnalogStickControl({
  disabled = false,
  ariaLabel,
  className = '',
  onAnalogChange,
  onEngagePulse,
}: AnalogStickControlProps) {
  const { t } = useI18n();
  const baseRef = useRef<HTMLDivElement>(null);
  const activePointerIdRef = useRef<number | null>(null);
  const lastSentRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const [offset, setOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [engaged, setEngaged] = useState(false);

  const emitAnalog = useCallback(
    (nx: number, ny: number, force = false) => {
      const prev = lastSentRef.current;
      if (
        !force &&
        Math.abs(nx - prev.x) < 0.015 &&
        Math.abs(ny - prev.y) < 0.015
      ) {
        return;
      }
      lastSentRef.current = { x: nx, y: ny };
      onAnalogChange(nx, ny);
    },
    [onAnalogChange]
  );

  const resetStick = useCallback(() => {
    activePointerIdRef.current = null;
    setEngaged(false);
    setOffset({ x: 0, y: 0 });
    emitAnalog(0, 0, true);
  }, [emitAnalog]);

  useEffect(() => {
    if (disabled && activePointerIdRef.current !== null) {
      resetStick();
    }
  }, [disabled, resetStick]);

  const updateFromClientPoint = (clientX: number, clientY: number) => {
    const el = baseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxRadius = Math.max(24, rect.width * 0.34);

    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxRadius) {
      const ratio = maxRadius / dist;
      dx *= ratio;
      dy *= ratio;
    }

    const normDist = Math.min(1, dist / maxRadius);
    const maxVisualTravel = Math.min(34, Math.max(18, rect.width * 0.24));
    const visualScale = maxVisualTravel / maxRadius;
    setOffset({ x: dx * visualScale, y: dy * visualScale });

    if (normDist < DEADZONE) {
      emitAnalog(0, 0);
      return;
    }

    // Re-normalisation fluide au-delà de la zone morte
    const scaled = (normDist - DEADZONE) / (1 - DEADZONE);
    const angle = Math.atan2(dy, dx);
    const nx = Math.max(-1, Math.min(1, Math.cos(angle) * scaled));
    const ny = Math.max(-1, Math.min(1, Math.sin(angle) * scaled));
    emitAnalog(nx, ny);
  };

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (disabled) return;
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    activePointerIdRef.current = e.pointerId;
    setEngaged(true);
    onEngagePulse?.();
    updateFromClientPoint(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (disabled || activePointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    updateFromClientPoint(e.clientX, e.clientY);
  };

  const handlePointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (activePointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    resetStick();
  };

  return (
    <div
      ref={baseRef}
      className={`n64-stick-well ${className} ${engaged ? 'is-engaged' : ''}`}
      role="group"
      aria-label={ariaLabel ?? t.player.analogStickAria}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onContextMenu={(e) => e.preventDefault()}
    >
      <div className="n64-stick-track" aria-hidden="true" />
      <span className="n64-stick-tick is-n" aria-hidden="true" />
      <span className="n64-stick-tick is-s" aria-hidden="true" />
      <span className="n64-stick-tick is-w" aria-hidden="true" />
      <span className="n64-stick-tick is-e" aria-hidden="true" />
      <div
        className={`n64-stick-knob ${engaged ? 'is-engaged' : ''}`}
        style={{
          transform: `translate(${offset.x.toFixed(1)}px, ${offset.y.toFixed(1)}px)`,
        }}
      >
        <span className="n64-stick-dish" aria-hidden="true">
          <span className="n64-stick-dot" />
        </span>
      </div>
    </div>
  );
}
