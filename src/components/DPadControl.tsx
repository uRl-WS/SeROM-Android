import { useCallback, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { useI18n } from '../i18n';
import type { RetroButton } from '../types/serom';

type DirectionButton = 'up' | 'down' | 'left' | 'right';

interface DPadControlProps {
  disabled?: boolean;
  onButtonChange: (button: RetroButton, pressed: boolean) => void;
  onDirectionPulse?: () => void;
}

/**
 * Croix directionnelle tactile multi-touch avec glissement continu du pouce
 * (diagonales fluides et zone morte centrale calibrée).
 */
export function DPadControl({
  disabled = false,
  onButtonChange,
  onDirectionPulse,
}: DPadControlProps) {
  const { t } = useI18n();
  const wellRef = useRef<HTMLDivElement>(null);
  const activePointerIdRef = useRef<number | null>(null);
  const activeDirsRef = useRef<Set<DirectionButton>>(new Set());
  const [litDirs, setLitDirs] = useState<Set<DirectionButton>>(new Set());

  const applyDirections = useCallback(
    (next: Set<DirectionButton>) => {
      const prev = activeDirsRef.current;
      let changed = false;

      const all: DirectionButton[] = ['up', 'down', 'left', 'right'];
      for (const dir of all) {
        const wasOn = prev.has(dir);
        const isOn = next.has(dir);
        if (wasOn !== isOn) {
          onButtonChange(dir, isOn);
          changed = true;
        }
      }

      if (changed) {
        const addedNew = Array.from(next).some((d) => !prev.has(d));
        if (addedNew) {
          onDirectionPulse?.();
        }
        activeDirsRef.current = new Set(next);
        setLitDirs(new Set(next));
      }
    },
    [onButtonChange, onDirectionPulse]
  );

  const computeDirectionsFromPoint = useCallback(
    (clientX: number, clientY: number): Set<DirectionButton> => {
      const el = wellRef.current;
      const dirs = new Set<DirectionButton>();
      if (!el) return dirs;

      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = clientX - cx;
      const dy = clientY - cy;
      const dist = Math.hypot(dx, dy);
      const radius = rect.width / 2;

      // Zone morte centrale de 16 % pour éviter les appuis involontaires
      if (dist < radius * 0.16) return dirs;

      const angle = (Math.atan2(dy, dx) * 180) / Math.PI; // -180 à 180
      // Secteurs de 135° avec recouvrement pour diagonales naturelles
      if (angle > -67.5 && angle < 67.5) dirs.add('right');
      if (angle > 112.5 || angle < -112.5) dirs.add('left');
      if (angle > 22.5 && angle < 157.5) dirs.add('down');
      if (angle < -22.5 && angle > -157.5) dirs.add('up');

      return dirs;
    },
    []
  );

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (disabled) return;
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    activePointerIdRef.current = e.pointerId;
    applyDirections(computeDirectionsFromPoint(e.clientX, e.clientY));
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (disabled || activePointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    applyDirections(computeDirectionsFromPoint(e.clientX, e.clientY));
  };

  const releasePointer = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (activePointerIdRef.current !== e.pointerId) return;
    activePointerIdRef.current = null;
    applyDirections(new Set());
  };

  const tiltX = (litDirs.has('right') ? 2 : 0) - (litDirs.has('left') ? 2 : 0);
  const tiltY = (litDirs.has('down') ? 2 : 0) - (litDirs.has('up') ? 2 : 0);

  return (
    <div
      ref={wellRef}
      className="dpad-well"
      role="group"
      aria-label={t.player.dpadAria}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={releasePointer}
      onPointerCancel={releasePointer}
      onContextMenu={(e) => e.preventDefault()}
    >
      <div
        className="dpad-cross"
        style={{ transform: `translate(${tiltX}px, ${tiltY}px)` }}
      >
        <div className="dpad-arm dpad-arm-v" />
        <div className="dpad-arm dpad-arm-h" />
        <div className="dpad-center-patch">
          <div className="dpad-dimple" />
        </div>
        <span
          className={`dpad-arrow dpad-arrow-up ${litDirs.has('up') ? 'is-lit' : ''}`}
        />
        <span
          className={`dpad-arrow dpad-arrow-down ${litDirs.has('down') ? 'is-lit' : ''}`}
        />
        <span
          className={`dpad-arrow dpad-arrow-left ${litDirs.has('left') ? 'is-lit' : ''}`}
        />
        <span
          className={`dpad-arrow dpad-arrow-right ${litDirs.has('right') ? 'is-lit' : ''}`}
        />
      </div>
    </div>
  );
}
