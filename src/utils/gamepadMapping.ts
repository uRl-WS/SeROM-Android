/**
 * @author Thomas Perrot <thomas.perrot35@gmail.com>
 * @copyright Copyright (c) 2026 Thomas Perrot.
 * @license GPL-3.0-or-later
 */

import type {
  ConsoleId,
  GamepadConfig,
  GamepadConsoleAction,
  GamepadInputBinding,
  GamepadPlayerSlot,
  GamepadPresetId,
  GamepadShortcutAction,
  RetroButton,
} from '../types/serom';

export const DEFAULT_GAMEPAD_DEADZONE = 0.12;
export const MIN_GAMEPAD_DEADZONE = 0.05;
export const MAX_GAMEPAD_DEADZONE = 0.35;

export const DEFAULT_GAMEPAD_CONFIG: GamepadConfig = {
  preset: 'standard',
  deadzone: DEFAULT_GAMEPAD_DEADZONE,
  consoleMappings: {},
  shortcuts: {
    menu: null,
    fastForward: null,
    quickSave: null,
    comboLR: null,
    hold: null,
  },
  playerAssignments: {},
};

/** Consoles de salon prenant en charge 2 joueurs simultanés (J1 + J2) */
export const MULTIPLAYER_CONSOLES: ReadonlySet<ConsoleId> = new Set<ConsoleId>([
  'nes',
  'snes',
  'md',
  'n64',
  'ps1',
]);

export function isMultiplayerConsole(consoleId: ConsoleId): boolean {
  return MULTIPLAYER_CONSOLES.has(consoleId);
}

export interface ConsoleActionMeta {
  action: GamepadConsoleAction;
  label: string;
}

const DPAD_ACTIONS: ConsoleActionMeta[] = [
  { action: 'up', label: '↑' },
  { action: 'down', label: '↓' },
  { action: 'left', label: '←' },
  { action: 'right', label: '→' },
];

/** Actions remappables par console avec leurs libellés fidèles */
export const CONSOLE_MAPPABLE_ACTIONS: Record<ConsoleId, ConsoleActionMeta[]> = {
  gb: [
    ...DPAD_ACTIONS,
    { action: 'a', label: 'A' },
    { action: 'b', label: 'B' },
    { action: 'start', label: 'START' },
    { action: 'select', label: 'SELECT' },
  ],
  gbc: [
    ...DPAD_ACTIONS,
    { action: 'a', label: 'A' },
    { action: 'b', label: 'B' },
    { action: 'start', label: 'START' },
    { action: 'select', label: 'SELECT' },
  ],
  nes: [
    ...DPAD_ACTIONS,
    { action: 'a', label: 'A' },
    { action: 'b', label: 'B' },
    { action: 'start', label: 'START' },
    { action: 'select', label: 'SELECT' },
  ],
  gg: [
    ...DPAD_ACTIONS,
    { action: 'b', label: '1' },
    { action: 'a', label: '2' },
    { action: 'start', label: 'START' },
  ],
  gba: [
    ...DPAD_ACTIONS,
    { action: 'a', label: 'A' },
    { action: 'b', label: 'B' },
    { action: 'l', label: 'L' },
    { action: 'r', label: 'R' },
    { action: 'start', label: 'START' },
    { action: 'select', label: 'SELECT' },
  ],
  snes: [
    ...DPAD_ACTIONS,
    { action: 'a', label: 'A' },
    { action: 'b', label: 'B' },
    { action: 'x', label: 'X' },
    { action: 'y', label: 'Y' },
    { action: 'l', label: 'L' },
    { action: 'r', label: 'R' },
    { action: 'start', label: 'START' },
    { action: 'select', label: 'SELECT' },
  ],
  ds: [
    ...DPAD_ACTIONS,
    { action: 'a', label: 'A' },
    { action: 'b', label: 'B' },
    { action: 'x', label: 'X' },
    { action: 'y', label: 'Y' },
    { action: 'l', label: 'L' },
    { action: 'r', label: 'R' },
    { action: 'start', label: 'START' },
    { action: 'select', label: 'SELECT' },
  ],
  md: [
    ...DPAD_ACTIONS,
    { action: 'y', label: 'A' },
    { action: 'b', label: 'B' },
    { action: 'a', label: 'C' },
    { action: 'l', label: 'X' },
    { action: 'x', label: 'Y' },
    { action: 'r', label: 'Z' },
    { action: 'start', label: 'START' },
  ],
  n64: [
    ...DPAD_ACTIONS,
    { action: 'b', label: 'A' },
    { action: 'y', label: 'B' },
    { action: 'l2', label: 'Z' },
    { action: 'l', label: 'L' },
    { action: 'r', label: 'R' },
    { action: 'cUp', label: 'C ▲' },
    { action: 'cDown', label: 'C ▼' },
    { action: 'cLeft', label: 'C ◄' },
    { action: 'cRight', label: 'C ►' },
    { action: 'start', label: 'START' },
  ],
  ps1: [
    ...DPAD_ACTIONS,
    { action: 'b', label: '×' },
    { action: 'a', label: '○' },
    { action: 'y', label: '□' },
    { action: 'x', label: '△' },
    { action: 'l', label: 'L1' },
    { action: 'r', label: 'R1' },
    { action: 'l2', label: 'L2' },
    { action: 'r2', label: 'R2' },
    { action: 'start', label: 'START' },
    { action: 'select', label: 'SELECT' },
  ],
  psp: [
    ...DPAD_ACTIONS,
    { action: 'b', label: '×' },
    { action: 'a', label: '○' },
    { action: 'y', label: '□' },
    { action: 'x', label: '△' },
    { action: 'l', label: 'L' },
    { action: 'r', label: 'R' },
    { action: 'start', label: 'START' },
    { action: 'select', label: 'SELECT' },
  ],
};

function btn(index: number): GamepadInputBinding {
  return { kind: 'button', index };
}

function axis(index: number, direction: -1 | 1): GamepadInputBinding {
  return { kind: 'axis', index, direction };
}

/** Retourne le mapping par défaut d'une action selon la console et le préréglage choisi */
export function getDefaultBindingForAction(
  consoleId: ConsoleId,
  action: GamepadConsoleAction,
  preset: GamepadPresetId
): GamepadInputBinding | null {
  const isNintendo = preset === 'nintendo';

  if (consoleId === 'n64') {
    switch (action) {
      case 'b': // Bouton A N64
        return isNintendo ? btn(1) : btn(0);
      case 'y': // Bouton B N64
        return isNintendo ? btn(0) : btn(2);
      case 'l2': // Gâchette Z N64
        return btn(6);
      case 'l':
        return btn(4);
      case 'r':
        return btn(5);
      case 'cUp':
        return axis(3, -1);
      case 'cDown':
        return axis(3, 1);
      case 'cLeft':
        return axis(2, -1);
      case 'cRight':
        return axis(2, 1);
      case 'start':
        return btn(9);
      case 'up':
        return btn(12);
      case 'down':
        return btn(13);
      case 'left':
        return btn(14);
      case 'right':
        return btn(15);
      default:
        return null;
    }
  }

  switch (action) {
    case 'b':
      return isNintendo ? btn(1) : btn(0);
    case 'a':
      return isNintendo ? btn(0) : btn(1);
    case 'y':
      return isNintendo ? btn(3) : btn(2);
    case 'x':
      return isNintendo ? btn(2) : btn(3);
    case 'l':
      return btn(4);
    case 'r':
      return btn(5);
    case 'l2':
      return btn(6);
    case 'r2':
      return btn(7);
    case 'select':
      return btn(8);
    case 'start':
      return btn(9);
    case 'up':
      return btn(12);
    case 'down':
      return btn(13);
    case 'left':
      return btn(14);
    case 'right':
      return btn(15);
    default:
      return null;
  }
}

/** Retourne le mapping effectif complet pour une console (préréglage + surcharges utilisateur) */
export function resolveConsoleMappings(
  consoleId: ConsoleId,
  config: GamepadConfig
): Partial<Record<GamepadConsoleAction, GamepadInputBinding | null>> {
  const overrides = config.consoleMappings[consoleId] ?? {};
  const result: Partial<Record<GamepadConsoleAction, GamepadInputBinding | null>> =
    {};
  for (const meta of CONSOLE_MAPPABLE_ACTIONS[consoleId]) {
    if (Object.prototype.hasOwnProperty.call(overrides, meta.action)) {
      result[meta.action] = overrides[meta.action] ?? null;
    } else {
      result[meta.action] = getDefaultBindingForAction(
        consoleId,
        meta.action,
        config.preset
      );
    }
  }
  return result;
}

/** Teste si une entrée physique (bouton numérique/analogique ou axe) est active sur une manette */
export function isGamepadBindingActive(
  pad: Gamepad,
  binding: GamepadInputBinding | null | undefined,
  axisThreshold = 0.45
): boolean {
  if (!binding) return false;
  if (binding.kind === 'button') {
    const b = pad.buttons[binding.index];
    if (!b) return false;
    return Boolean(b.pressed || b.value > 0.35);
  }
  const v = pad.axes[binding.index] ?? 0;
  return binding.direction < 0 ? v < -axisThreshold : v > axisThreshold;
}

/** Normalise une configuration chargée depuis IndexedDB pour garantir sa validité */
export function normalizeGamepadConfig(
  raw: Partial<GamepadConfig> | null | undefined
): GamepadConfig {
  if (!raw) {
    return {
      ...DEFAULT_GAMEPAD_CONFIG,
      shortcuts: { ...DEFAULT_GAMEPAD_CONFIG.shortcuts },
      consoleMappings: {},
      playerAssignments: {},
    };
  }
  const preset: GamepadPresetId =
    raw.preset === 'nintendo' ? 'nintendo' : 'standard';
  const deadzoneRaw = Number(raw.deadzone);
  const deadzone = Number.isFinite(deadzoneRaw)
    ? Math.max(
        MIN_GAMEPAD_DEADZONE,
        Math.min(MAX_GAMEPAD_DEADZONE, Math.round(deadzoneRaw * 100) / 100)
      )
    : DEFAULT_GAMEPAD_DEADZONE;

  const shortcuts: Record<GamepadShortcutAction, GamepadInputBinding | null> = {
    menu: raw.shortcuts?.menu ?? null,
    fastForward: raw.shortcuts?.fastForward ?? null,
    quickSave: raw.shortcuts?.quickSave ?? null,
    comboLR: raw.shortcuts?.comboLR ?? null,
    hold: raw.shortcuts?.hold ?? null,
  };

  return {
    preset,
    deadzone,
    consoleMappings: raw.consoleMappings ?? {},
    shortcuts,
    playerAssignments: raw.playerAssignments ?? {},
  };
}

/** Résout l'affectation effective (port 0 = J1, port 1 = J2, ou 'ignored') d'une liste de manettes connectées */
export function resolveGamepadPlayerSlots(
  pads: Array<{ index: number; id: string }>,
  assignments: Record<string, GamepadPlayerSlot>
): Map<number, GamepadPlayerSlot> {
  const result = new Map<number, GamepadPlayerSlot>();
  const usedPorts = new Set<0 | 1>();

  // 1) Honorer d'abord les choix explicites de l'utilisateur
  for (const pad of pads) {
    const explicit = assignments[pad.id];
    if (explicit === 'ignored') {
      result.set(pad.index, 'ignored');
    } else if (explicit === 0 || explicit === 1) {
      result.set(pad.index, explicit);
      usedPorts.add(explicit);
    }
  }

  // 2) Auto-attribution propre pour les manettes non configurées (1re -> J1, 2e -> J2)
  for (const pad of pads) {
    if (result.has(pad.index)) continue;
    if (!usedPorts.has(0)) {
      result.set(pad.index, 0);
      usedPorts.add(0);
    } else if (!usedPorts.has(1)) {
      result.set(pad.index, 1);
      usedPorts.add(1);
    } else {
      result.set(pad.index, 'ignored');
    }
  }

  return result;
}

/** Formate lisiblement une entrée physique capturée (boutons standards + bonus + axes) */
export function formatGamepadBinding(
  binding: GamepadInputBinding | null | undefined,
  lang: 'fr' | 'en'
): string {
  if (!binding) {
    return lang === 'fr' ? 'Libre' : 'None';
  }
  if (binding.kind === 'button') {
    const standardNames: Record<number, string> = {
      0: lang === 'fr' ? 'Sud (B0)' : 'South (B0)',
      1: lang === 'fr' ? 'Est (B1)' : 'East (B1)',
      2: lang === 'fr' ? 'Ouest (B2)' : 'West (B2)',
      3: lang === 'fr' ? 'Nord (B3)' : 'North (B3)',
      4: 'L1',
      5: 'R1',
      6: 'L2',
      7: 'R2',
      8: 'SEL / −',
      9: 'START / +',
      10: 'L3',
      11: 'R3',
      12: 'D-Pad ↑',
      13: 'D-Pad ↓',
      14: 'D-Pad ←',
      15: 'D-Pad →',
      16: 'Home',
      17: 'Capture',
    };
    return (
      standardNames[binding.index] ??
      (lang === 'fr' ? `Bonus #${binding.index}` : `Extra #${binding.index}`)
    );
  }

  const dir = binding.direction;
  if (binding.index === 0) return lang === 'fr' ? `Stick G ${dir < 0 ? '←' : '→'}` : `L-Stick ${dir < 0 ? '←' : '→'}`;
  if (binding.index === 1) return lang === 'fr' ? `Stick G ${dir < 0 ? '↑' : '↓'}` : `L-Stick ${dir < 0 ? '↑' : '↓'}`;
  if (binding.index === 2) return lang === 'fr' ? `Stick D ${dir < 0 ? '←' : '→'}` : `R-Stick ${dir < 0 ? '←' : '→'}`;
  if (binding.index === 3) return lang === 'fr' ? `Stick D ${dir < 0 ? '↑' : '↓'}` : `R-Stick ${dir < 0 ? '↑' : '↓'}`;
  return `${lang === 'fr' ? 'Axe' : 'Axis'} ${binding.index} ${dir < 0 ? '−' : '+'}`;
}

/** Retourne le nom lisible d'une touche rétro pour une console donnée (utilisé dans les toasts Hold) */
export function getRetroButtonDisplayName(
  consoleId: ConsoleId,
  button: RetroButton
): string {
  const match = CONSOLE_MAPPABLE_ACTIONS[consoleId].find(
    (item) => item.action === button
  );
  return match ? match.label : button.toUpperCase();
}
