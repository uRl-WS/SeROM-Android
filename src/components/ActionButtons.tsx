import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { Menu } from 'lucide-react';
import { useI18n } from '../i18n';
import type {
  AnalogStickId,
  ConsoleId,
  FaceButtonsLayout,
  RetroButton,
  SystemButtonsLayout,
} from '../types/serom';

interface ActionButtonsProps {
  disabled?: boolean;
  onButtonChange: (button: RetroButton, pressed: boolean) => void;
  onPressPulse?: () => void;
}

interface FaceButtonDef {
  id: string;
  label: string;
  retroButton: RetroButton;
  extraClass?: string;
  geoGlyph?: 'triangle' | 'square' | 'circle' | 'cross';
}

const FACE_LAYOUT_DEFS: Record<FaceButtonsLayout, FaceButtonDef[]> = {
  'ab-slanted': [
    { id: 'b', label: 'B', retroButton: 'b' },
    { id: 'a', label: 'A', retroButton: 'a' },
  ],
  'ab-flat': [
    { id: 'b', label: 'B', retroButton: 'b' },
    { id: 'a', label: 'A', retroButton: 'a' },
  ],
  'gg-12': [
    { id: '1', label: '1', retroButton: 'b' },
    { id: '2', label: '2', retroButton: 'a' },
  ],
  'abxy-diamond': [
    { id: 'x', label: 'X', retroButton: 'x', extraClass: 'diamond-btn-x' },
    { id: 'y', label: 'Y', retroButton: 'y', extraClass: 'diamond-btn-y' },
    { id: 'a', label: 'A', retroButton: 'a', extraClass: 'diamond-btn-a' },
    { id: 'b', label: 'B', retroButton: 'b', extraClass: 'diamond-btn-b' },
  ],
  'ps1-diamond': [
    {
      id: 'tri',
      label: '△',
      retroButton: 'x',
      extraClass: 'diamond-btn-x',
      geoGlyph: 'triangle',
    },
    {
      id: 'sq',
      label: '□',
      retroButton: 'y',
      extraClass: 'diamond-btn-y',
      geoGlyph: 'square',
    },
    {
      id: 'cir',
      label: '○',
      retroButton: 'a',
      extraClass: 'diamond-btn-a',
      geoGlyph: 'circle',
    },
    {
      id: 'crs',
      label: '×',
      retroButton: 'b',
      extraClass: 'diamond-btn-b',
      geoGlyph: 'cross',
    },
  ],
  'md-3': [
    { id: 'a', label: 'A', retroButton: 'y', extraClass: 'md-btn-a' },
    { id: 'b', label: 'B', retroButton: 'b', extraClass: 'md-btn-b' },
    { id: 'c', label: 'C', retroButton: 'a', extraClass: 'md-btn-c' },
  ],
  'md-6': [
    { id: 'x', label: 'X', retroButton: 'l', extraClass: 'md6-top' },
    { id: 'y', label: 'Y', retroButton: 'x', extraClass: 'md6-top' },
    { id: 'z', label: 'Z', retroButton: 'r', extraClass: 'md6-top' },
    { id: 'a', label: 'A', retroButton: 'y', extraClass: 'md6-bottom' },
    { id: 'b', label: 'B', retroButton: 'b', extraClass: 'md6-bottom' },
    { id: 'c', label: 'C', retroButton: 'a', extraClass: 'md6-bottom' },
  ],
  n64: [],
};

type N64FaceId = 'z' | 'b' | 'a' | 'cu' | 'cd' | 'cl' | 'cr';

interface N64FaceDef {
  id: N64FaceId;
  label: string;
  ariaName: string;
  extraClass: string;
  zone: 'zba' | 'c';
  retroButton?: RetroButton;
  cAxis?: { x: number; y: number };
}

/**
 * Ergonomie N64 inspirée de Delta :
 * - Triangle supérieur Z (violet -> l2), B (vert -> y), A (bleu -> b)
 * - Losange inférieur des 4 boutons C jaunes -> Stick droit (MOTION_SOURCE_ANALOG_RIGHT)
 */
const N64_FACE_DEFS: N64FaceDef[] = [
  { id: 'z', label: 'Z', ariaName: 'Z', extraClass: 'n64-btn-z', zone: 'zba', retroButton: 'l2' },
  { id: 'b', label: 'B', ariaName: 'B', extraClass: 'n64-btn-b', zone: 'zba', retroButton: 'y' },
  { id: 'a', label: 'A', ariaName: 'A', extraClass: 'n64-btn-a', zone: 'zba', retroButton: 'b' },
  { id: 'cu', label: '▲', ariaName: 'C-Up', extraClass: 'n64-btn-c n64-c-up', zone: 'c', cAxis: { x: 0, y: -1 } },
  { id: 'cd', label: '▼', ariaName: 'C-Down', extraClass: 'n64-btn-c n64-c-down', zone: 'c', cAxis: { x: 0, y: 1 } },
  { id: 'cl', label: '◄', ariaName: 'C-Left', extraClass: 'n64-btn-c n64-c-left', zone: 'c', cAxis: { x: -1, y: 0 } },
  { id: 'cr', label: '►', ariaName: 'C-Right', extraClass: 'n64-btn-c n64-c-right', zone: 'c', cAxis: { x: 1, y: 0 } },
];

interface FaceButtonsClusterProps extends ActionButtonsProps {
  layout: FaceButtonsLayout;
  consoleId: ConsoleId;
  onAnalogChange?: (stick: AnalogStickId, x: number, y: number) => void;
}

function Ps1GeometricGlyph({
  shape,
}: {
  shape: 'triangle' | 'square' | 'circle' | 'cross';
}) {
  return (
    <svg
      className="ps1-geo-svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {shape === 'triangle' && <polygon points="12,5 19.2,18 4.8,18" />}
      {shape === 'circle' && <circle cx="12" cy="12" r="6.8" />}
      {shape === 'square' && <rect x="6" y="6" width="12" height="12" rx="1.2" />}
      {shape === 'cross' && (
        <>
          <line x1="6.5" y1="6.5" x2="17.5" y2="17.5" />
          <line x1="17.5" y1="6.5" x2="6.5" y2="17.5" />
        </>
      )}
    </svg>
  );
}

function CArrowGlyph({ dir }: { dir: 'cu' | 'cd' | 'cl' | 'cr' }) {
  const rotation =
    dir === 'cu' ? 0 : dir === 'cr' ? 90 : dir === 'cd' ? 180 : 270;
  return (
    <svg
      className="n64-c-arrow-svg"
      viewBox="0 0 20 20"
      aria-hidden="true"
      style={{ transform: `rotate(${rotation}deg)` }}
    >
      <path
        d="M10 3L17.4 15.6H2.6L10 3Z"
        fill="currentColor"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function N64FaceButtonsCluster({
  disabled = false,
  onButtonChange,
  onAnalogChange,
  onPressPulse,
}: {
  disabled?: boolean;
  onButtonChange: (button: RetroButton, pressed: boolean) => void;
  onAnalogChange?: (stick: AnalogStickId, x: number, y: number) => void;
  onPressPulse?: () => void;
}) {
  const { t } = useI18n();
  const refs = useRef<Record<string, HTMLDivElement | null>>({});
  const pointersRef = useRef<Map<number, Set<N64FaceId>>>(new Map());
  const activeIdsRef = useRef<Set<N64FaceId>>(new Set());
  const lastCVectorRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const [pressedSet, setPressedSet] = useState<Set<N64FaceId>>(new Set());

  const syncAggregate = useCallback(() => {
    const next = new Set<N64FaceId>();
    for (const set of pointersRef.current.values()) {
      set.forEach((id) => next.add(id));
    }

    const prev = activeIdsRef.current;
    let changed = false;
    let cx = 0;
    let cy = 0;

    for (const def of N64_FACE_DEFS) {
      const wasOn = prev.has(def.id);
      const isOn = next.has(def.id);
      if (wasOn !== isOn) {
        if (def.retroButton) {
          onButtonChange(def.retroButton, isOn);
        }
        if (isOn) onPressPulse?.();
        changed = true;
      }
      if (isOn && def.cAxis) {
        cx += def.cAxis.x;
        cy += def.cAxis.y;
      }
    }

    const clampedX = Math.max(-1, Math.min(1, cx));
    const clampedY = Math.max(-1, Math.min(1, cy));
    if (
      clampedX !== lastCVectorRef.current.x ||
      clampedY !== lastCVectorRef.current.y
    ) {
      lastCVectorRef.current = { x: clampedX, y: clampedY };
      onAnalogChange?.('right', clampedX, clampedY);
    }

    if (changed) {
      activeIdsRef.current = next;
      setPressedSet(new Set(next));
    }
  }, [onButtonChange, onAnalogChange, onPressPulse]);

  useEffect(() => {
    if (disabled && pointersRef.current.size > 0) {
      pointersRef.current.clear();
      syncAggregate();
    }
  }, [disabled, syncAggregate]);

  const hitTest = (clientX: number, clientY: number): Set<N64FaceId> => {
    const hits = new Set<N64FaceId>();
    for (const def of N64_FACE_DEFS) {
      const el = refs.current[def.id];
      if (!el) continue;
      const r = el.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      if (Math.hypot(clientX - cx, clientY - cy) <= r.width * 0.6) {
        hits.add(def.id);
      }
    }
    return hits;
  };

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (disabled) return;
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    pointersRef.current.set(e.pointerId, hitTest(e.clientX, e.clientY));
    syncAggregate();
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (disabled || !pointersRef.current.has(e.pointerId)) return;
    e.preventDefault();
    pointersRef.current.set(e.pointerId, hitTest(e.clientX, e.clientY));
    syncAggregate();
  };

  const releasePointer = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!pointersRef.current.has(e.pointerId)) return;
    pointersRef.current.delete(e.pointerId);
    syncAggregate();
  };

  return (
    <div
      className="n64-right-stack"
      role="group"
      aria-label={t.player.actionButtonsAria}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={releasePointer}
      onPointerCancel={releasePointer}
      onContextMenu={(e) => e.preventDefault()}
    >
      <div className="n64-zba-zone">
        {N64_FACE_DEFS.filter((def) => def.zone === 'zba').map((def) => {
          const isPressed = pressedSet.has(def.id);
          return (
            <div
              key={def.id}
              ref={(el) => {
                refs.current[def.id] = el;
              }}
              className={`n64-face-btn ${def.extraClass} ${
                isPressed ? 'is-pressed' : ''
              }`}
              aria-label={t.player.buttonLabel(def.ariaName)}
            >
              {def.label}
            </div>
          );
        })}
      </div>

      <div className="n64-c-zone">
        {N64_FACE_DEFS.filter((def) => def.zone === 'c').map((def) => {
          const isPressed = pressedSet.has(def.id);
          return (
            <div
              key={def.id}
              ref={(el) => {
                refs.current[def.id] = el;
              }}
              className={`n64-face-btn ${def.extraClass} ${
                isPressed ? 'is-pressed' : ''
              }`}
              aria-label={t.player.buttonLabel(def.ariaName)}
            >
              <CArrowGlyph dir={def.id as 'cu' | 'cd' | 'cl' | 'cr'} />
            </div>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Bloc de boutons de façade adaptatif selon la console :
 * 2 boutons inclinés (GB/GBC/GBA), 2 boutons droits (NES), 1/2 (Game Gear),
 * losange 4 boutons (DS/SNES), arc 3 boutons ou grille 6 boutons (Mega Drive).
 * Prend en charge le multi-touch et le glissement continu entre touches voisines.
 */
export function FaceButtonsCluster({
  layout,
  consoleId,
  disabled = false,
  onButtonChange,
  onAnalogChange,
  onPressPulse,
}: FaceButtonsClusterProps) {
  if (layout === 'n64') {
    return (
      <N64FaceButtonsCluster
        disabled={disabled}
        onButtonChange={onButtonChange}
        onAnalogChange={onAnalogChange}
        onPressPulse={onPressPulse}
      />
    );
  }

  return (
    <StandardFaceButtonsCluster
      layout={layout}
      consoleId={consoleId}
      disabled={disabled}
      onButtonChange={onButtonChange}
      onPressPulse={onPressPulse}
    />
  );
}

function StandardFaceButtonsCluster({
  layout,
  consoleId,
  disabled = false,
  onButtonChange,
  onPressPulse,
}: Omit<FaceButtonsClusterProps, 'onAnalogChange'>) {
  const { t } = useI18n();
  const defs = FACE_LAYOUT_DEFS[layout];
  const refs = useRef<Record<string, HTMLDivElement | null>>({});
  const pointersRef = useRef<Map<number, Set<RetroButton>>>(new Map());
  const activeRef = useRef<Set<RetroButton>>(new Set());
  const [pressedSet, setPressedSet] = useState<Set<RetroButton>>(new Set());

  const syncAggregate = useCallback(() => {
    const next = new Set<RetroButton>();
    for (const set of pointersRef.current.values()) {
      set.forEach((b) => next.add(b));
    }

    const prev = activeRef.current;
    let changed = false;

    for (const def of defs) {
      const btn = def.retroButton;
      const wasOn = prev.has(btn);
      const isOn = next.has(btn);
      if (wasOn !== isOn) {
        onButtonChange(btn, isOn);
        if (isOn) onPressPulse?.();
        changed = true;
      }
    }

    if (changed) {
      activeRef.current = next;
      setPressedSet(new Set(next));
    }
  }, [defs, onButtonChange, onPressPulse]);

  const hitTest = (clientX: number, clientY: number): Set<RetroButton> => {
    const hits = new Set<RetroButton>();
    for (const def of defs) {
      const el = refs.current[def.id];
      if (!el) continue;
      const r = el.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      const radiusFactor = layout === 'md-6' ? 0.56 : 0.62;
      if (Math.hypot(clientX - cx, clientY - cy) <= r.width * radiusFactor) {
        hits.add(def.retroButton);
      }
    }
    return hits;
  };

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (disabled) return;
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    pointersRef.current.set(e.pointerId, hitTest(e.clientX, e.clientY));
    syncAggregate();
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (disabled || !pointersRef.current.has(e.pointerId)) return;
    e.preventDefault();
    pointersRef.current.set(e.pointerId, hitTest(e.clientX, e.clientY));
    syncAggregate();
  };

  const releasePointer = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!pointersRef.current.has(e.pointerId)) return;
    pointersRef.current.delete(e.pointerId);
    syncAggregate();
  };

  const wrapperClass =
    layout === 'abxy-diamond'
      ? `diamond-well ${consoleId === 'snes' ? 'is-snes-colors' : ''}`
      : layout === 'ps1-diamond'
        ? 'diamond-well is-ps1-geometric'
        : layout === 'ab-flat'
          ? 'ab-flat-well'
          : layout === 'md-3'
            ? 'md3-well'
            : layout === 'md-6'
              ? 'md6-well'
              : 'ab-well';

  const buttonBaseClass =
    layout === 'abxy-diamond' || layout === 'ps1-diamond'
      ? 'diamond-btn'
      : layout === 'ab-flat'
        ? 'ab-flat-button'
        : layout === 'md-3'
          ? 'md3-button'
          : layout === 'md-6'
            ? 'md6-button'
            : 'ab-button';

  return (
    <div
      className={wrapperClass}
      role="group"
      aria-label={t.player.actionButtonsAria}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={releasePointer}
      onPointerCancel={releasePointer}
      onContextMenu={(e) => e.preventDefault()}
    >
      {defs.map((def) => {
        const isPressed = pressedSet.has(def.retroButton);
        return (
          <div
            key={def.id}
            ref={(el) => {
              refs.current[def.id] = el;
            }}
            className={`${buttonBaseClass} ${def.extraClass ?? ''} ${
              isPressed ? 'is-pressed' : ''
            }`}
            aria-label={t.player.buttonLabel(def.label)}
          >
            {def.geoGlyph ? (
              <Ps1GeometricGlyph shape={def.geoGlyph} />
            ) : (
              def.label
            )}
          </div>
        );
      })}
    </div>
  );
}

interface SingleTouchButtonProps {
  button: RetroButton;
  label: string;
  className: string;
  disabled?: boolean;
  /** Mode Maintien (bascule) : 1 appui verrouille la touche enfoncée, 2e appui la relâche */
  holdMode?: boolean;
  onButtonChange: (button: RetroButton, pressed: boolean) => void;
  onPressPulse?: () => void;
}

function SingleTouchButton({
  button,
  label,
  className,
  disabled = false,
  holdMode = false,
  onButtonChange,
  onPressPulse,
}: SingleTouchButtonProps) {
  const [isPressed, setIsPressed] = useState(false);
  const [isHoldLocked, setIsHoldLocked] = useState(false);

  // Libérer proprement si le bouton devient inactif (pause / menu / mode édition) ou si holdMode change
  useEffect(() => {
    if (disabled || !holdMode) {
      if (isHoldLocked) {
        setIsHoldLocked(false);
        onButtonChange(button, false);
      }
    }
    if (disabled && isPressed) {
      setIsPressed(false);
      onButtonChange(button, false);
    }
  }, [disabled, holdMode, isHoldLocked, isPressed, button, onButtonChange]);

  const down = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (disabled) return;
    e.preventDefault();
    e.stopPropagation();
    if (holdMode) {
      const next = !isHoldLocked;
      setIsHoldLocked(next);
      onButtonChange(button, next);
      onPressPulse?.();
      return;
    }
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsPressed(true);
    onButtonChange(button, true);
    onPressPulse?.();
  };

  const up = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (holdMode || !isPressed) return;
    e.preventDefault();
    setIsPressed(false);
    onButtonChange(button, false);
  };

  return (
    <button
      type="button"
      className={`${className} ${isPressed || isHoldLocked ? 'is-pressed' : ''} ${
        holdMode ? 'is-hold-mode' : ''
      } ${isHoldLocked ? 'is-hold-locked' : ''}`}
      aria-label={label}
      aria-pressed={holdMode ? isHoldLocked : undefined}
      onPointerDown={down}
      onPointerUp={up}
      onPointerCancel={up}
      onContextMenu={(e) => e.preventDefault()}
    >
      <span>{label}</span>
      {holdMode && (
        <span
          className={`shoulder-hold-dot ${isHoldLocked ? 'is-on' : ''}`}
          aria-hidden="true"
        />
      )}
    </button>
  );
}

interface ShoulderTriggerClusterProps extends ActionButtonsProps {
  /** Côté de la gâchette : gauche (L ou L1/L2) ou droite (R ou R2/R1) */
  side: 'left' | 'right';
  /** Affiche une paire L1/L2 ou R2/R1 pour les consoles à 4 gâchettes (PS1) */
  quadTriggers?: boolean;
  /** Active le mode Maintien (bascule) sur cette gâchette */
  holdMode?: boolean;
}

export function ShoulderTriggerCluster({
  side,
  disabled = false,
  quadTriggers = false,
  holdMode = false,
  onButtonChange,
  onPressPulse,
}: ShoulderTriggerClusterProps) {
  const { t } = useI18n();
  if (quadTriggers) {
    if (side === 'left') {
      return (
        <div
          className="shoulder-trigger-group shoulder-pair shoulder-pair-left is-quad-shoulders"
          role="group"
          aria-label={t.player.groupShoulderLeftPs1}
        >
          <SingleTouchButton
            button="l"
            label="L1"
            className="shoulder-btn shoulder-btn-l shoulder-btn-quad"
            disabled={disabled}
            holdMode={holdMode}
            onButtonChange={onButtonChange}
            onPressPulse={onPressPulse}
          />
          <SingleTouchButton
            button="l2"
            label="L2"
            className="shoulder-btn shoulder-btn-l2 shoulder-btn-quad is-secondary-trigger"
            disabled={disabled}
            holdMode={holdMode}
            onButtonChange={onButtonChange}
            onPressPulse={onPressPulse}
          />
        </div>
      );
    }

    return (
      <div
        className="shoulder-trigger-group shoulder-pair shoulder-pair-right is-quad-shoulders"
        role="group"
        aria-label={t.player.groupShoulderRightPs1}
      >
        <SingleTouchButton
          button="r2"
          label="R2"
          className="shoulder-btn shoulder-btn-r2 shoulder-btn-quad is-secondary-trigger"
          disabled={disabled}
          holdMode={holdMode}
          onButtonChange={onButtonChange}
          onPressPulse={onPressPulse}
        />
        <SingleTouchButton
          button="r"
          label="R1"
          className="shoulder-btn shoulder-btn-r shoulder-btn-quad"
          disabled={disabled}
          holdMode={holdMode}
          onButtonChange={onButtonChange}
          onPressPulse={onPressPulse}
        />
      </div>
    );
  }

  return (
    <div
      className={`shoulder-trigger-group is-single-${side}`}
      role="group"
      aria-label={
        side === 'left'
          ? t.player.groupShoulderLeft
          : t.player.groupShoulderRight
      }
    >
      <SingleTouchButton
        button={side === 'left' ? 'l' : 'r'}
        label={side === 'left' ? 'L' : 'R'}
        className={`shoulder-btn ${
          side === 'left' ? 'shoulder-btn-l' : 'shoulder-btn-r'
        }`}
        disabled={disabled}
        holdMode={holdMode}
        onButtonChange={onButtonChange}
        onPressPulse={onPressPulse}
      />
    </div>
  );
}

interface ComboLRButtonProps {
  disabled?: boolean;
  onComboChange: (pressed: boolean) => void;
  onPressPulse?: () => void;
}

/**
 * Pastille tactile optionnelle Combo L + R (ex. esquive 1 doigt sur God of War PSP).
 */
export function ComboLRButton({
  disabled = false,
  onComboChange,
  onPressPulse,
}: ComboLRButtonProps) {
  const { t } = useI18n();
  const [isPressed, setIsPressed] = useState(false);

  useEffect(() => {
    if (disabled && isPressed) {
      setIsPressed(false);
      onComboChange(false);
    }
  }, [disabled, isPressed, onComboChange]);

  const down = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (disabled) return;
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsPressed(true);
    onComboChange(true);
    onPressPulse?.();
  };

  const up = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (!isPressed) return;
    e.preventDefault();
    setIsPressed(false);
    onComboChange(false);
  };

  return (
    <button
      type="button"
      className={`shoulder-btn combo-lr-btn ${isPressed ? 'is-pressed' : ''}`}
      aria-label={t.controlsAdvanced.comboLRAria}
      onPointerDown={down}
      onPointerUp={up}
      onPointerCancel={up}
      onContextMenu={(e) => e.preventDefault()}
    >
      L+R
    </button>
  );
}

interface SystemClusterProps extends ActionButtonsProps {
  systemLayout: SystemButtonsLayout;
  onOpenMenu: () => void;
  ps1AnalogToggle?: {
    enabled: boolean;
    onToggle: () => void;
    ariaLabel: string;
  };
}

export function SystemCluster({
  systemLayout,
  disabled = false,
  onButtonChange,
  onPressPulse,
  onOpenMenu,
  ps1AnalogToggle,
}: SystemClusterProps) {
  const { t } = useI18n();
  const [selectPressed, setSelectPressed] = useState(false);
  const [startPressed, setStartPressed] = useState(false);

  const bindPill = (
    button: 'select' | 'start',
    setter: (v: boolean) => void
  ) => ({
    onPointerDown: (e: ReactPointerEvent<HTMLButtonElement>) => {
      if (disabled) return;
      e.preventDefault();
      e.stopPropagation();
      e.currentTarget.setPointerCapture(e.pointerId);
      setter(true);
      onButtonChange(button, true);
      onPressPulse?.();
    },
    onPointerUp: (e: ReactPointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      setter(false);
      onButtonChange(button, false);
    },
    onPointerCancel: () => {
      setter(false);
      onButtonChange(button, false);
    },
  });

  const btnShapeClass =
    systemLayout === 'n64-start'
      ? 'pill-round-btn is-n64-start'
      : systemLayout === 'round'
        ? 'pill-round-btn'
        : systemLayout === 'flat' || systemLayout === 'start-only'
          ? 'pill-flat-btn'
          : 'pill-rubber-btn';

  const hideSelect =
    systemLayout === 'start-only' || systemLayout === 'n64-start';

  const isN64System = systemLayout === 'n64-start';

  if (isN64System) {
    return (
      <div
        className="system-row is-n64-system"
        role="group"
        aria-label={t.player.systemButtonsAria}
      >
        <div className="pill-btn-wrap n64-sys-menu-wrap">
          <button
            type="button"
            className="menu-emblem-btn n64-menu-btn"
            aria-label={t.player.openSeromMenuAria}
            onPointerDown={(e) => {
              if (disabled) return;
              e.stopPropagation();
            }}
            onClick={(e) => {
              if (disabled) return;
              e.stopPropagation();
              onPressPulse?.();
              onOpenMenu();
            }}
          >
            <Menu size={13} strokeWidth={2.4} className="n64-menu-icon" />
            <span className="n64-landscape-pill-text">MENU</span>
          </button>
          <span className="pill-btn-label n64-portrait-pill-label">MENU</span>
        </div>

        <div className="pill-btn-wrap n64-sys-start-wrap">
          <button
            type="button"
            className={`pill-round-btn is-n64-start ${startPressed ? 'is-pressed' : ''}`}
            aria-label="START"
            onContextMenu={(e) => e.preventDefault()}
            {...bindPill('start', setStartPressed)}
          >
            <span className="n64-landscape-pill-text">START</span>
          </button>
          <span className="pill-btn-label n64-portrait-pill-label">START</span>
        </div>
      </div>
    );
  }

  if (ps1AnalogToggle) {
    return (
      <div
        className="system-row is-ps1-system"
        role="group"
        aria-label={t.player.systemButtonsAria}
      >
        <button
          type="button"
          className={`ps1-analog-pill ${
            ps1AnalogToggle.enabled ? 'is-analog-on' : ''
          }`}
          aria-pressed={ps1AnalogToggle.enabled}
          aria-label={ps1AnalogToggle.ariaLabel}
          onPointerDown={(e) => {
            if (disabled) return;
            e.stopPropagation();
          }}
          onClick={(e) => {
            if (disabled) return;
            e.stopPropagation();
            onPressPulse?.();
            ps1AnalogToggle.onToggle();
          }}
        >
          <span
            className={`ps1-analog-led ${
              ps1AnalogToggle.enabled ? 'is-on' : ''
            }`}
            aria-hidden="true"
          />
          <span>ANALOG</span>
        </button>

        <div className="ps1-system-bottom-row">
          <div className="pill-btn-wrap">
            <button
              type="button"
              className={`${btnShapeClass} ${selectPressed ? 'is-pressed' : ''}`}
              aria-label="SELECT"
              onContextMenu={(e) => e.preventDefault()}
              {...bindPill('select', setSelectPressed)}
            />
            <span className="pill-btn-label">SELECT</span>
          </div>

          <div className="pill-btn-wrap">
            <button
              type="button"
              className="menu-emblem-btn"
              aria-label={t.player.openSeromMenuAria}
              onClick={(e) => {
                if (disabled) return;
                e.stopPropagation();
                onOpenMenu();
              }}
            >
              <Menu size={17} />
            </button>
            <span className="pill-btn-label">MENU</span>
          </div>

          <div className="pill-btn-wrap">
            <button
              type="button"
              className={`${btnShapeClass} ${startPressed ? 'is-pressed' : ''}`}
              aria-label="START"
              onContextMenu={(e) => e.preventDefault()}
              {...bindPill('start', setStartPressed)}
            />
            <span className="pill-btn-label">START</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="system-row" role="group" aria-label={t.player.systemButtonsAria}>
      {!hideSelect && (
        <div className="pill-btn-wrap">
          <button
            type="button"
            className={`${btnShapeClass} ${selectPressed ? 'is-pressed' : ''}`}
            aria-label="SELECT"
            onContextMenu={(e) => e.preventDefault()}
            {...bindPill('select', setSelectPressed)}
          />
          <span className="pill-btn-label">SELECT</span>
        </div>
      )}

      <div className="pill-btn-wrap">
        <button
          type="button"
          className="menu-emblem-btn"
          aria-label={t.player.openSeromMenuAria}
          onClick={(e) => {
            if (disabled) return;
            e.stopPropagation();
            onOpenMenu();
          }}
        >
          <Menu size={17} />
        </button>
        <span className="pill-btn-label">MENU</span>
      </div>

      <div className="pill-btn-wrap">
        <button
          type="button"
          className={`${btnShapeClass} ${startPressed ? 'is-pressed' : ''}`}
          aria-label="START"
          onContextMenu={(e) => e.preventDefault()}
          {...bindPill('start', setStartPressed)}
        />
        <span className="pill-btn-label">START</span>
      </div>
    </div>
  );
}
