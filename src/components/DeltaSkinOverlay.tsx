/**
 * @author Thomas Perrot <thomas.perrot35@gmail.com>
 * @copyright Copyright (c) 2026 Thomas Perrot.
 * @license GPL-3.0-or-later
 */

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { Menu } from 'lucide-react';
import type {
  AnalogStickId,
  ConsoleId,
  RetroButton,
} from '../types/serom';
import {
  computeSkinProjection,
  type ParsedSkinRepresentation,
  type SkinButtonItem,
  type SkinDpadItem,
  type SkinN64CButton,
  type SkinRect,
  type SkinSpecialAction,
  type SkinThumbstickItem,
} from '../skins/deltaSkinParser';

interface DeltaSkinOverlayProps {
  representation: ParsedSkinRepresentation;
  consoleId: ConsoleId;
  consoleAspectRatio: number;
  containerWidth: number;
  containerHeight: number;
  isNativePlaying: boolean;
  disabled?: boolean;
  menuButtonAriaLabel: string;
  onViewportRectChange: (rect: {
    left: number;
    top: number;
    width: number;
    height: number;
  }) => void;
  onSubScreenRectsChange?: (rects: number[]) => void;
  onButtonChange: (button: RetroButton, pressed: boolean) => void;
  onAnalogChange: (stick: AnalogStickId, x: number, y: number) => void;
  onDsTouch?: (u: number, v: number, pressed: boolean) => void;
  onSpecialAction: (action: SkinSpecialAction) => void;
  onPressPulse?: () => void;
}

type PointerRole =
  | { kind: 'thumbstick'; item: SkinThumbstickItem }
  | { kind: 'dpad'; item: SkinDpadItem; activeDirs: Set<string> }
  | { kind: 'touchscreen' }
  | {
      kind: 'special';
      itemId: string;
      action: SkinSpecialAction;
    }
  | {
      kind: 'button';
      itemId: string;
      buttons: RetroButton[];
      n64C: SkinN64CButton[];
    };

const DPAD_DIRS = ['up', 'down', 'left', 'right'] as const;

function pointInRect(x: number, y: number, r: SkinRect): boolean {
  return x >= r.x && x <= r.x + r.width && y >= r.y && y <= r.y + r.height;
}

function distSqToCenter(x: number, y: number, r: SkinRect): number {
  const cx = r.x + r.width / 2;
  const cy = r.y + r.height / 2;
  const dx = x - cx;
  const dy = y - cy;
  return dx * dx + dy * dy;
}

function computeDpadDirections(
  localX: number,
  localY: number,
  frame: SkinRect
): Set<'up' | 'down' | 'left' | 'right'> {
  const cx = frame.x + frame.width / 2;
  const cy = frame.y + frame.height / 2;
  const dx = (localX - cx) / Math.max(1, frame.width / 2);
  const dy = (localY - cy) / Math.max(1, frame.height / 2);
  const dist = Math.hypot(dx, dy);
  const dirs = new Set<'up' | 'down' | 'left' | 'right'>();
  if (dist < 0.18) return dirs;

  const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
  if (angle >= -157.5 && angle <= -22.5) dirs.add('up');
  if (angle >= 22.5 && angle <= 157.5) dirs.add('down');
  if (angle >= -67.5 && angle <= 67.5) dirs.add('right');
  if (angle >= 112.5 || angle <= -112.5) dirs.add('left');
  return dirs;
}

export function DeltaSkinOverlay({
  representation,
  consoleId,
  consoleAspectRatio,
  containerWidth,
  containerHeight,
  isNativePlaying,
  disabled = false,
  menuButtonAriaLabel,
  onViewportRectChange,
  onSubScreenRectsChange,
  onButtonChange,
  onAnalogChange,
  onDsTouch,
  onSpecialAction,
  onPressPulse,
}: DeltaSkinOverlayProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const activePointersRef = useRef<Map<number, PointerRole>>(new Map());
  const activeButtonsRef = useRef<Set<RetroButton>>(new Set());
  const activeN64CRef = useRef<Set<SkinN64CButton>>(new Set());
  const lastRightStickRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const lastLeftStickRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  // Mesure réelle du conteneur par ResizeObserver pour garantir un alignement au pixel près après rotation
  const [measuredBox, setMeasuredBox] = useState<{ width: number; height: number }>(() => ({
    width: containerWidth,
    height: containerHeight,
  }));

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const measure = () => {
      const r = el.getBoundingClientRect();
      if (r.width >= 100 && r.height >= 100) {
        setMeasuredBox((prev) =>
          Math.abs(prev.width - r.width) < 0.5 && Math.abs(prev.height - r.height) < 0.5
            ? prev
            : { width: r.width, height: r.height }
        );
      }
    };
    measure();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    ro?.observe(el);
    window.addEventListener('resize', measure);
    window.addEventListener('orientationchange', measure);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', measure);
      window.removeEventListener('orientationchange', measure);
    };
  }, [containerWidth, containerHeight]);

  const effectiveW = measuredBox.width >= 100 ? measuredBox.width : containerWidth;
  const effectiveH = measuredBox.height >= 100 ? measuredBox.height : containerHeight;

  const [pressedItemIds, setPressedItemIds] = useState<Set<string>>(() => new Set());
  const [pressedDpadDirs, setPressedDpadDirs] = useState<Record<string, string[]>>({});
  const [stickOffsets, setStickOffsets] = useState<
    Record<string, { dx: number; dy: number }>
  >({});
  const [stylusDot, setStylusDot] = useState<{ x: number; y: number } | null>(null);

  const projection = useMemo(
    () =>
      computeSkinProjection(
        representation,
        effectiveW,
        effectiveH,
        consoleAspectRatio
      ),
    [representation, effectiveW, effectiveH, consoleAspectRatio]
  );

  // Informe PlayerView du rectangle exact de l'écran de jeu et des sous-écrans DS OpenGL
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    onViewportRectChange({
      left: rect.left + projection.holeRect.left,
      top: rect.top + projection.holeRect.top,
      width: projection.holeRect.width,
      height: projection.holeRect.height,
    });
    onSubScreenRectsChange?.(projection.subScreenRects);
  }, [projection, onViewportRectChange, onSubScreenRectsChange]);

  // Réinitialise les sous-écrans OpenGL dès que l'overlay est démonté (retour coque SéROM ou manette)
  useEffect(() => {
    return () => {
      onSubScreenRectsChange?.([]);
    };
  }, [onSubScreenRectsChange]);

  const syncAggregateInputs = useCallback(() => {
    const nextButtons = new Set<RetroButton>();
    const nextN64C = new Set<SkinN64CButton>();
    const nextPressedIds = new Set<string>();
    const nextDpadDirs: Record<string, Set<string>> = {};

    for (const role of activePointersRef.current.values()) {
      if (role.kind === 'button') {
        nextPressedIds.add(role.itemId);
        for (const b of role.buttons) nextButtons.add(b);
        for (const c of role.n64C) nextN64C.add(c);
      } else if (role.kind === 'special') {
        nextPressedIds.add(role.itemId);
      } else if (role.kind === 'dpad') {
        nextPressedIds.add(role.item.id);
        const dirSet = (nextDpadDirs[role.item.id] ??= new Set());
        for (const d of role.activeDirs) dirSet.add(d);
        if (role.item.target === 'n64-c') {
          if (role.activeDirs.has('up')) nextN64C.add('cUp');
          if (role.activeDirs.has('down')) nextN64C.add('cDown');
          if (role.activeDirs.has('left')) nextN64C.add('cLeft');
          if (role.activeDirs.has('right')) nextN64C.add('cRight');
        } else {
          for (const d of DPAD_DIRS) {
            if (role.activeDirs.has(d)) nextButtons.add(d);
          }
        }
      } else if (role.kind === 'thumbstick') {
        nextPressedIds.add(role.item.id);
      }
    }

    for (const prev of activeButtonsRef.current) {
      if (!nextButtons.has(prev)) {
        onButtonChange(prev, false);
      }
    }
    for (const next of nextButtons) {
      if (!activeButtonsRef.current.has(next)) {
        onButtonChange(next, true);
      }
    }
    activeButtonsRef.current = nextButtons;

    const rightStickHeldByThumb = Array.from(activePointersRef.current.values()).some(
      (r) =>
        r.kind === 'thumbstick' &&
        (r.item.target === 'right' || r.item.target === 'n64-cstick')
    );
    if (!rightStickHeldByThumb) {
      let cx = 0;
      let cy = 0;
      if (nextN64C.has('cLeft')) cx -= 1;
      if (nextN64C.has('cRight')) cx += 1;
      if (nextN64C.has('cUp')) cy -= 1;
      if (nextN64C.has('cDown')) cy += 1;
      if (
        cx !== lastRightStickRef.current.x ||
        cy !== lastRightStickRef.current.y
      ) {
        lastRightStickRef.current = { x: cx, y: cy };
        onAnalogChange('right', cx, cy);
      }
    }
    activeN64CRef.current = nextN64C;

    setPressedItemIds(nextPressedIds);
    const plainDirs: Record<string, string[]> = {};
    for (const [id, set] of Object.entries(nextDpadDirs)) {
      plainDirs[id] = Array.from(set);
    }
    setPressedDpadDirs(plainDirs);
  }, [onButtonChange, onAnalogChange]);

  const releaseAllPointers = useCallback(() => {
    const hadTouch = Array.from(activePointersRef.current.values()).some(
      (r) => r.kind === 'touchscreen'
    );
    activePointersRef.current.clear();
    for (const btn of activeButtonsRef.current) {
      onButtonChange(btn, false);
    }
    activeButtonsRef.current.clear();
    activeN64CRef.current.clear();
    if (lastLeftStickRef.current.x !== 0 || lastLeftStickRef.current.y !== 0) {
      lastLeftStickRef.current = { x: 0, y: 0 };
      onAnalogChange('left', 0, 0);
    }
    if (lastRightStickRef.current.x !== 0 || lastRightStickRef.current.y !== 0) {
      lastRightStickRef.current = { x: 0, y: 0 };
      onAnalogChange('right', 0, 0);
    }
    if (hadTouch) {
      onDsTouch?.(0, 0, false);
    }
    setPressedItemIds(new Set());
    setPressedDpadDirs({});
    setStickOffsets({});
    setStylusDot(null);
  }, [onButtonChange, onAnalogChange, onDsTouch]);

  useEffect(() => {
    if (disabled) {
      releaseAllPointers();
    }
  }, [disabled, releaseAllPointers]);

  useEffect(() => {
    return () => {
      releaseAllPointers();
    };
  }, [releaseAllPointers]);

  const toMapCoords = useCallback(
    (clientX: number, clientY: number) => {
      const el = rootRef.current;
      if (!el) return { localX: 0, localY: 0, viewX: 0, viewY: 0 };
      const rect = el.getBoundingClientRect();
      const viewX = clientX - rect.left;
      const viewY = clientY - rect.top;
      return {
        localX: (viewX - projection.offsetX) / projection.scale,
        localY: (viewY - projection.offsetY) / projection.scale,
        viewX,
        viewY,
      };
    },
    [projection]
  );

  const updateStickFromPointer = useCallback(
    (item: SkinThumbstickItem, localX: number, localY: number) => {
      const cx = item.frame.x + item.frame.width / 2;
      const cy = item.frame.y + item.frame.height / 2;
      const maxRadius = Math.max(18, Math.min(item.frame.width, item.frame.height) * 0.55);
      let dx = localX - cx;
      let dy = localY - cy;
      const dist = Math.hypot(dx, dy);
      if (dist > maxRadius) {
        dx = (dx / dist) * maxRadius;
        dy = (dy / dist) * maxRadius;
      }
      const nx = Math.abs(dx / maxRadius) < 0.08 ? 0 : dx / maxRadius;
      const ny = Math.abs(dy / maxRadius) < 0.08 ? 0 : dy / maxRadius;

      const stickId: AnalogStickId = item.target === 'left' ? 'left' : 'right';
      const ref = stickId === 'left' ? lastLeftStickRef : lastRightStickRef;
      if (Math.abs(nx - ref.current.x) > 0.01 || Math.abs(ny - ref.current.y) > 0.01) {
        ref.current = { x: nx, y: ny };
        onAnalogChange(stickId, nx, ny);
      }

      setStickOffsets((prev) => ({
        ...prev,
        [item.id]: {
          dx: dx * projection.scale,
          dy: dy * projection.scale,
        },
      }));
    },
    [onAnalogChange, projection.scale]
  );

  const pickBestButtonAt = useCallback(
    (localX: number, localY: number): SkinButtonItem | null => {
      const candidates: { item: SkinButtonItem; inCore: boolean; distSq: number }[] = [];
      for (const it of representation.items) {
        if (it.kind !== 'button') continue;
        if (!pointInRect(localX, localY, it.hitRect)) continue;
        candidates.push({
          item: it,
          inCore: pointInRect(localX, localY, it.frame),
          distSq: distSqToCenter(localX, localY, it.frame),
        });
      }
      if (candidates.length === 0) return null;
      candidates.sort((a, b) => {
        if (a.inCore !== b.inCore) return a.inCore ? -1 : 1;
        return a.distSq - b.distSq;
      });
      return candidates[0].item;
    },
    [representation.items]
  );

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (disabled) return;
    const { localX, localY, viewX, viewY } = toMapCoords(e.clientX, e.clientY);

    // 1) Écran tactile DS en priorité si le doigt tombe dans la zone stylet
    if (consoleId === 'ds' && projection.dsTouchRect && onDsTouch) {
      const r = projection.dsTouchRect;
      if (
        viewX >= r.left &&
        viewX <= r.left + r.width &&
        viewY >= r.top &&
        viewY <= r.top + r.height
      ) {
        e.preventDefault();
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // Ignorer
        }
        activePointersRef.current.set(e.pointerId, { kind: 'touchscreen' });
        const u = Math.max(0, Math.min(1, (viewX - r.left) / Math.max(1, r.width)));
        const v = Math.max(0, Math.min(1, (viewY - r.top) / Math.max(1, r.height)));
        onDsTouch(u, v, true);
        setStylusDot({ x: viewX, y: viewY });
        onPressPulse?.();
        return;
      }
    }

    // 2) Stick analogique
    let matchedStick: SkinThumbstickItem | null = null;
    for (const it of representation.items) {
      if (it.kind !== 'thumbstick') continue;
      if (pointInRect(localX, localY, it.frame)) {
        matchedStick = it;
        break;
      }
    }
    if (!matchedStick) {
      const directBtn = pickBestButtonAt(localX, localY);
      if (!directBtn || !pointInRect(localX, localY, directBtn.frame)) {
        let bestDist = Infinity;
        for (const it of representation.items) {
          if (it.kind !== 'thumbstick') continue;
          if (!pointInRect(localX, localY, it.hitRect)) continue;
          const d = distSqToCenter(localX, localY, it.frame);
          if (d < bestDist) {
            bestDist = d;
            matchedStick = it;
          }
        }
      }
    }

    if (matchedStick) {
      e.preventDefault();
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignorer
      }
      activePointersRef.current.set(e.pointerId, {
        kind: 'thumbstick',
        item: matchedStick,
      });
      updateStickFromPointer(matchedStick, localX, localY);
      syncAggregateInputs();
      onPressPulse?.();
      return;
    }

    // 3) D-Pad directionnel (principal ou C-Buttons N64 en croix)
    for (const it of representation.items) {
      if (it.kind !== 'dpad') continue;
      if (!pointInRect(localX, localY, it.hitRect)) continue;
      e.preventDefault();
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignorer
      }
      const dirs = computeDpadDirections(localX, localY, it.frame);
      activePointersRef.current.set(e.pointerId, {
        kind: 'dpad',
        item: it,
        activeDirs: new Set(dirs),
      });
      syncAggregateInputs();
      if (dirs.size > 0) onPressPulse?.();
      return;
    }

    // 4) Boutons simples, combos et actions spéciales (les actions spéciales s'exécutent au relâchement pour éviter tout clic fantôme)
    const btn = pickBestButtonAt(localX, localY);
    if (btn) {
      e.preventDefault();
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignorer
      }
      if (btn.specialAction) {
        activePointersRef.current.set(e.pointerId, {
          kind: 'special',
          itemId: btn.id,
          action: btn.specialAction,
        });
        syncAggregateInputs();
        onPressPulse?.();
        return;
      }
      activePointersRef.current.set(e.pointerId, {
        kind: 'button',
        itemId: btn.id,
        buttons: btn.gameButtons,
        n64C: btn.n64CButtons,
      });
      syncAggregateInputs();
      onPressPulse?.();
    }
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (disabled) return;
    const role = activePointersRef.current.get(e.pointerId);
    if (!role) return;

    e.preventDefault();
    const { localX, localY, viewX, viewY } = toMapCoords(e.clientX, e.clientY);

    if (role.kind === 'touchscreen') {
      if (projection.dsTouchRect && onDsTouch) {
        const r = projection.dsTouchRect;
        const u = Math.max(0, Math.min(1, (viewX - r.left) / Math.max(1, r.width)));
        const v = Math.max(0, Math.min(1, (viewY - r.top) / Math.max(1, r.height)));
        onDsTouch(u, v, true);
        setStylusDot({
          x: Math.max(r.left, Math.min(r.left + r.width, viewX)),
          y: Math.max(r.top, Math.min(r.top + r.height, viewY)),
        });
      }
      return;
    }

    if (role.kind === 'thumbstick') {
      updateStickFromPointer(role.item, localX, localY);
      return;
    }

    if (role.kind === 'dpad') {
      const nextDirs = computeDpadDirections(localX, localY, role.item.frame);
      const changed =
        nextDirs.size !== role.activeDirs.size ||
        Array.from(nextDirs).some((d) => !role.activeDirs.has(d));
      if (changed) {
        role.activeDirs = new Set(nextDirs);
        syncAggregateInputs();
        if (nextDirs.size > 0) onPressPulse?.();
      }
      return;
    }

    if (role.kind === 'button') {
      const hovered = pickBestButtonAt(localX, localY);
      if (hovered && !hovered.specialAction && hovered.id !== role.itemId) {
        role.itemId = hovered.id;
        role.buttons = hovered.gameButtons;
        role.n64C = hovered.n64CButtons;
        syncAggregateInputs();
        onPressPulse?.();
      }
    }
  };

  const handlePointerUpOrCancel = (
    e: ReactPointerEvent<HTMLDivElement>,
    isCancel = false
  ) => {
    const role = activePointersRef.current.get(e.pointerId);
    if (!role) return;
    e.preventDefault();
    e.stopPropagation();
    activePointersRef.current.delete(e.pointerId);

    if (role.kind === 'touchscreen') {
      onDsTouch?.(0, 0, false);
      setStylusDot(null);
      return;
    }

    if (role.kind === 'special') {
      syncAggregateInputs();
      if (!isCancel) {
        const actionToRun = role.action;
        // Exécute après le cycle pointerUp courant afin qu'aucun clic synthétique ne tombe sur la modale ouverte
        window.setTimeout(() => {
          onSpecialAction(actionToRun);
        }, 0);
      }
      return;
    }

    if (role.kind === 'thumbstick') {
      const stickId: AnalogStickId = role.item.target === 'left' ? 'left' : 'right';
      const ref = stickId === 'left' ? lastLeftStickRef : lastRightStickRef;
      ref.current = { x: 0, y: 0 };
      onAnalogChange(stickId, 0, 0);
      setStickOffsets((prev) => {
        const next = { ...prev };
        delete next[role.item.id];
        return next;
      });
    }

    syncAggregateInputs();
  };

  const holeLeft = Math.max(0, projection.holeRect.left);
  const holeTop = Math.max(0, projection.holeRect.top);
  const holeRight = Math.min(
    effectiveW,
    projection.holeRect.left + projection.holeRect.width
  );
  const holeBottom = Math.min(
    effectiveH,
    projection.holeRect.top + projection.holeRect.height
  );

  const stageStyle = {
    '--skin-hole-left': `${holeLeft.toFixed(1)}px`,
    '--skin-hole-top': `${holeTop.toFixed(1)}px`,
    '--skin-hole-right': `${holeRight.toFixed(1)}px`,
    '--skin-hole-bottom': `${holeBottom.toFixed(1)}px`,
  } as CSSProperties;

  return (
    <div
      ref={rootRef}
      className={`delta-skin-stage ${isNativePlaying ? 'is-native-playing' : ''} ${
        representation.translucent ? 'is-translucent' : ''
      }`}
      style={stageStyle}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={(e) => handlePointerUpOrCancel(e, false)}
      onPointerCancel={(e) => handlePointerUpOrCancel(e, true)}
      onContextMenu={(e) => e.preventDefault()}
    >
      {/* Image de fond principale du skin (le canal alpha transparent révèle GLRetroView dessous) */}
      {representation.bgImageUrl && (
        <img
          src={representation.bgImageUrl}
          alt=""
          draggable={false}
          className="delta-skin-bg-img"
          style={{
            left: `${projection.offsetX}px`,
            top: `${projection.offsetY}px`,
            width: `${projection.skinW}px`,
            height: `${projection.skinH}px`,
            opacity: representation.translucent ? 0.78 : 1,
          }}
        />
      )}

      {/* Calques individuels (Manic) + retour visuel discret d'enfoncement sur les boutons statiques (Delta/Gamma) */}
      {representation.items.map((item) => {
        if (item.kind === 'button') {
          const isPressed = pressedItemIds.has(item.id);
          const left = projection.offsetX + item.frame.x * projection.scale;
          const top = projection.offsetY + item.frame.y * projection.scale;
          const width = item.frame.width * projection.scale;
          const height = item.frame.height * projection.scale;

          if (item.assetUrl) {
            return (
              <img
                key={item.id}
                src={item.assetUrl}
                alt=""
                draggable={false}
                className={`delta-skin-item-img ${isPressed ? 'is-pressed' : ''}`}
                style={{
                  left: `${left}px`,
                  top: `${top}px`,
                  width: `${width}px`,
                  height: `${height}px`,
                }}
              />
            );
          }

          if (!isPressed) return null;
          const aspect = width / Math.max(1, height);
          const isRound = aspect >= 0.78 && aspect <= 1.28;
          return (
            <span
              key={item.id}
              className={`delta-skin-press-fx ${isRound ? 'is-round' : 'is-pill'}`}
              style={{
                left: `${left}px`,
                top: `${top}px`,
                width: `${width}px`,
                height: `${height}px`,
              }}
              aria-hidden="true"
            />
          );
        }

        if (item.kind === 'dpad') {
          const left = projection.offsetX + item.frame.x * projection.scale;
          const top = projection.offsetY + item.frame.y * projection.scale;
          const width = item.frame.width * projection.scale;
          const height = item.frame.height * projection.scale;
          const dirs = pressedDpadDirs[item.id] ?? [];

          if (item.assetUrl) {
            return (
              <img
                key={item.id}
                src={item.assetUrl}
                alt=""
                draggable={false}
                className={`delta-skin-item-img ${dirs.length > 0 ? 'is-pressed' : ''}`}
                style={{
                  left: `${left}px`,
                  top: `${top}px`,
                  width: `${width}px`,
                  height: `${height}px`,
                }}
              />
            );
          }

          if (dirs.length === 0) return null;
          return (
            <div
              key={item.id}
              className="delta-skin-dpad-fx-box"
              style={{
                left: `${left}px`,
                top: `${top}px`,
                width: `${width}px`,
                height: `${height}px`,
              }}
              aria-hidden="true"
            >
              {dirs.map((dir) => (
                <span key={dir} className={`delta-skin-dpad-branch is-${dir}`} />
              ))}
            </div>
          );
        }

        if (item.kind === 'thumbstick') {
          const offset = stickOffsets[item.id] ?? { dx: 0, dy: 0 };
          const drawW = item.thumbstickWidth * projection.scale;
          const drawH = item.thumbstickHeight * projection.scale;
          const centerX =
            projection.offsetX +
            (item.frame.x + item.frame.width / 2) * projection.scale;
          const centerY =
            projection.offsetY +
            (item.frame.y + item.frame.height / 2) * projection.scale;

          return (
            <div key={item.id} className="delta-skin-stick-layer" aria-hidden="true">
              {item.backgroundImageUrl && (
                <img
                  src={item.backgroundImageUrl}
                  alt=""
                  draggable={false}
                  className="delta-skin-stick-bg"
                  style={{
                    left: `${centerX - ((item.backgroundWidth ?? item.frame.width) * projection.scale) / 2}px`,
                    top: `${centerY - ((item.backgroundHeight ?? item.frame.height) * projection.scale) / 2}px`,
                    width: `${(item.backgroundWidth ?? item.frame.width) * projection.scale}px`,
                    height: `${(item.backgroundHeight ?? item.frame.height) * projection.scale}px`,
                  }}
                />
              )}
              {item.thumbstickImageUrl ? (
                <img
                  src={item.thumbstickImageUrl}
                  alt=""
                  draggable={false}
                  className="delta-skin-stick-cap"
                  style={{
                    left: `${centerX - drawW / 2}px`,
                    top: `${centerY - drawH / 2}px`,
                    width: `${drawW}px`,
                    height: `${drawH}px`,
                    transform: `translate3d(${offset.dx.toFixed(1)}px, ${offset.dy.toFixed(1)}px, 0)`,
                  }}
                />
              ) : (
                <span
                  className="delta-skin-stick-fallback"
                  style={{
                    left: `${centerX - drawW / 2}px`,
                    top: `${centerY - drawH / 2}px`,
                    width: `${drawW}px`,
                    height: `${drawH}px`,
                    transform: `translate3d(${offset.dx.toFixed(1)}px, ${offset.dy.toFixed(1)}px, 0)`,
                  }}
                />
              )}
            </div>
          );
        }

        return null;
      })}

      {/* Indicateur lumineux du stylet sur l'écran tactile DS */}
      {stylusDot && (
        <span
          className="ds-stylus-dot"
          style={{
            left: `${stylusDot.x}px`,
            top: `${stylusDot.y}px`,
          }}
          aria-hidden="true"
        />
      )}

      {/* Bouton Pause discret de secours si le skin ne définit aucun bouton menu */}
      {!representation.hasMenuButton && (
        <button
          type="button"
          className="delta-skin-fallback-menu"
          aria-label={menuButtonAriaLabel}
          onPointerDown={(e) => {
            e.stopPropagation();
          }}
          onPointerUp={(e) => {
            e.stopPropagation();
            e.preventDefault();
            onPressPulse?.();
            window.setTimeout(() => onSpecialAction('menu'), 0);
          }}
        >
          <Menu size={18} />
        </button>
      )}
    </div>
  );
}
