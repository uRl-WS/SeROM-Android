/**
 * @author Thomas Perrot <thomas.perrot35@gmail.com>
 * @copyright Copyright (c) 2026 Thomas Perrot.
 * @license GPL-3.0-or-later
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { Gamepad2, RotateCcw, X } from 'lucide-react';
import { CONSOLES, CONSOLE_LIST } from '../data/shells';
import { useConnectedGamepads } from '../hooks/useConnectedGamepads';
import { useI18n } from '../i18n';
import { isNativeAndroid } from '../platform/nativeBridge';
import type {
  ConsoleId,
  GamepadConfig,
  GamepadConsoleAction,
  GamepadInputBinding,
  GamepadPlayerSlot,
  GamepadPresetId,
  GamepadShortcutAction,
} from '../types/serom';
import {
  CONSOLE_MAPPABLE_ACTIONS,
  MAX_GAMEPAD_DEADZONE,
  MIN_GAMEPAD_DEADZONE,
  formatGamepadBinding,
  isMultiplayerConsole,
  resolveConsoleMappings,
  resolveGamepadPlayerSlots,
} from '../utils/gamepadMapping';

interface GamepadConfigPanelProps {
  config: GamepadConfig;
  onChange: (next: GamepadConfig) => void;
  initialConsoleId?: ConsoleId;
  /** Verrouille l'éditeur de remapping sur la console de la partie en cours (Menu Pause) */
  lockedConsoleId?: ConsoleId;
  variant?: 'settings' | 'glass';
  onNotify?: (message: string) => void;
}

type ListeningTarget =
  | {
      type: 'console';
      consoleId: ConsoleId;
      action: GamepadConsoleAction;
      label: string;
    }
  | {
      type: 'shortcut';
      shortcut: GamepadShortcutAction;
      label: string;
    };

export function GamepadConfigPanel({
  config,
  onChange,
  initialConsoleId,
  lockedConsoleId,
  variant = 'settings',
  onNotify,
}: GamepadConfigPanelProps) {
  const { lang, t } = useI18n();
  const isAndroid = isNativeAndroid();
  const { gamepads } = useConnectedGamepads({ trackLiveInput: false });

  const availableConsoles = useMemo(
    () =>
      isAndroid
        ? CONSOLE_LIST
        : CONSOLE_LIST.filter((c) => !c.androidOnly),
    [isAndroid]
  );

  const [selectedConsole, setSelectedConsole] = useState<ConsoleId>(
    lockedConsoleId ?? initialConsoleId ?? 'psp'
  );
  const [listening, setListening] = useState<ListeningTarget | null>(null);
  const configRef = useRef(config);
  configRef.current = config;

  const activeConsole: ConsoleId = lockedConsoleId ?? selectedConsole;

  // S'assurer que la console sélectionnée existe sur la plateforme courante (Web sans N64/PS1/PSP)
  useEffect(() => {
    if (
      !lockedConsoleId &&
      !availableConsoles.some((c) => c.id === selectedConsole)
    ) {
      setSelectedConsole(availableConsoles[0]?.id ?? 'gba');
    }
  }, [availableConsoles, lockedConsoleId, selectedConsole]);

  const resolvedSlots = useMemo(
    () => resolveGamepadPlayerSlots(gamepads, config.playerAssignments),
    [gamepads, config.playerAssignments]
  );

  const resolvedConsoleMap = useMemo(
    () => resolveConsoleMappings(activeConsole, config),
    [activeConsole, config]
  );

  const consoleOverrides = config.consoleMappings[activeConsole] ?? {};
  const hasConsoleOverrides = Object.keys(consoleOverrides).length > 0;

  const applyCapturedBinding = (
    target: ListeningTarget,
    binding: GamepadInputBinding
  ) => {
    const cur = configRef.current;
    if (target.type === 'shortcut') {
      onChange({
        ...cur,
        shortcuts: {
          ...cur.shortcuts,
          [target.shortcut]: binding,
        },
      });
    } else {
      const existing = cur.consoleMappings[target.consoleId] ?? {};
      onChange({
        ...cur,
        consoleMappings: {
          ...cur.consoleMappings,
          [target.consoleId]: {
            ...existing,
            [target.action]: binding,
          },
        },
      });
    }
    setListening(null);
    onNotify?.(
      t.controlsAdvanced.boundToast(
        target.label,
        formatGamepadBinding(binding, lang)
      )
    );
  };

  // Capture temps réel (boutons 0..N y compris L3/R3/Capture/palettes + axes)
  useEffect(() => {
    if (!listening) return;

    const baselineButtons = new Map<number, Set<number>>();
    const baselineAxes = new Map<number, number[]>();

    const snapshotBaseline = () => {
      const pads = navigator.getGamepads ? navigator.getGamepads() : [];
      for (const pad of pads) {
        if (!pad || !pad.connected) continue;
        const pressed = new Set<number>();
        for (let i = 0; i < pad.buttons.length; i += 1) {
          const b = pad.buttons[i];
          if (b && (b.pressed || b.value > 0.45)) pressed.add(i);
        }
        baselineButtons.set(pad.index, pressed);
        baselineAxes.set(pad.index, Array.from(pad.axes));
      }
    };
    snapshotBaseline();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        setListening(null);
      }
    };
    window.addEventListener('keydown', onKeyDown, true);

    let rafId = 0;
    const poll = () => {
      try {
        const pads = navigator.getGamepads ? navigator.getGamepads() : [];
        for (const pad of pads) {
          if (!pad || !pad.connected) continue;
          const prevPressed =
            baselineButtons.get(pad.index) ?? new Set<number>();
          const prevAxes = baselineAxes.get(pad.index) ?? [];

          // 1) Vérifier tous les boutons exposés (0..31+)
          for (let i = 0; i < pad.buttons.length; i += 1) {
            const b = pad.buttons[i];
            const isDown = Boolean(b && (b.pressed || b.value > 0.45));
            if (isDown && !prevPressed.has(i)) {
              applyCapturedBinding(listening, { kind: 'button', index: i });
              return;
            }
            if (!isDown && prevPressed.has(i)) {
              prevPressed.delete(i);
            }
          }
          baselineButtons.set(pad.index, prevPressed);

          // 2) Vérifier les axes (stick / gâchettes analogiques sur axe)
          for (let a = 0; a < pad.axes.length; a += 1) {
            const val = pad.axes[a] ?? 0;
            const base = prevAxes[a] ?? 0;
            if (Math.abs(val) > 0.68 && Math.abs(val - base) > 0.45) {
              applyCapturedBinding(listening, {
                kind: 'axis',
                index: a,
                direction: val < 0 ? -1 : 1,
              });
              return;
            }
          }
        }
      } catch {
        // Ignorer si Gamepad API indisponible
      }
      rafId = window.requestAnimationFrame(poll);
    };

    rafId = window.requestAnimationFrame(poll);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKeyDown, true);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listening, lang]);

  const handleSetPlayerSlot = (padId: string, slot: GamepadPlayerSlot) => {
    onChange({
      ...config,
      playerAssignments: {
        ...config.playerAssignments,
        [padId]: slot,
      },
    });
  };

  const handleSetPreset = (preset: GamepadPresetId) => {
    if (preset === config.preset) return;
    onChange({ ...config, preset });
  };

  const handleClearShortcut = (
    shortcut: GamepadShortcutAction,
    label: string
  ) => {
    onChange({
      ...config,
      shortcuts: {
        ...config.shortcuts,
        [shortcut]: null,
      },
    });
    onNotify?.(t.controlsAdvanced.clearedToast(label));
  };

  const handleClearConsoleAction = (
    consoleId: ConsoleId,
    action: GamepadConsoleAction,
    label: string
  ) => {
    const existing = config.consoleMappings[consoleId] ?? {};
    onChange({
      ...config,
      consoleMappings: {
        ...config.consoleMappings,
        [consoleId]: {
          ...existing,
          [action]: null,
        },
      },
    });
    onNotify?.(t.controlsAdvanced.clearedToast(label));
  };

  const handleResetConsole = () => {
    const nextMappings = { ...config.consoleMappings };
    delete nextMappings[activeConsole];
    onChange({
      ...config,
      consoleMappings: nextMappings,
    });
    onNotify?.(
      t.controlsAdvanced.resetConsoleToast(CONSOLES[activeConsole].shortName)
    );
  };

  const shortcutItems: Array<{
    key: GamepadShortcutAction;
    label: string;
  }> = [
    { key: 'menu', label: t.controlsAdvanced.shortcutMenu },
    { key: 'fastForward', label: t.controlsAdvanced.shortcutFastForward },
    { key: 'quickSave', label: t.controlsAdvanced.shortcutQuickSave },
    { key: 'comboLR', label: t.controlsAdvanced.shortcutComboLR },
    { key: 'hold', label: t.controlsAdvanced.shortcutHold },
  ];

  const cardClass =
    variant === 'glass' ? 'glass-card-section' : 'settings-detail-card';
  const segClass =
    variant === 'glass'
      ? 'segmented-control glass-segmented'
      : 'segmented-control';
  const deadzonePct = Math.round(config.deadzone * 100);
  const actionsList = CONSOLE_MAPPABLE_ACTIONS[activeConsole];

  return (
    <div
      className={`gamepad-config-stack ${
        variant === 'glass' ? 'is-glass' : 'is-settings'
      }`}
    >
      {/* Bandeau de capture active */}
      {listening && (
        <div
          className="gamepad-listen-banner"
          role="status"
          aria-live="assertive"
        >
          <div className="gamepad-listen-copy">
            <strong>{t.controlsAdvanced.listeningTitle(listening.label)}</strong>
            <span>
              {gamepads.length > 0
                ? t.controlsAdvanced.listeningHint
                : t.controlsAdvanced.listeningNoPadHint}
            </span>
          </div>
          <button
            type="button"
            className="gamepad-listen-cancel"
            onClick={() => setListening(null)}
          >
            {t.controlsAdvanced.cancelListenBtn}
          </button>
        </div>
      )}

      {/* 1. Profils multi-manettes (J1 / J2) */}
      {gamepads.length > 0 && (
        <section className={cardClass}>
          <h3 className="gamepad-sub-title">
            {t.controlsAdvanced.playersTitle}
          </h3>
          <p className="gamepad-sub-desc">
            {isMultiplayerConsole(activeConsole)
              ? t.controlsAdvanced.playersHintMulti
              : t.controlsAdvanced.playersHintSolo}
          </p>
          <div className="gamepad-slots-list">
            {gamepads.map((pad) => {
              const currentSlot = resolvedSlots.get(pad.index) ?? 0;
              return (
                <div key={`${pad.index}-${pad.id}`} className="gamepad-slot-row">
                  <div className="gamepad-slot-meta">
                    <Gamepad2 size={15} />
                    <span className="gamepad-slot-name">{pad.shortName}</span>
                  </div>
                  <div
                    className={`${segClass} gamepad-slot-seg`}
                    role="group"
                    aria-label={pad.shortName}
                  >
                    {(
                      [
                        { value: 0, label: t.controlsAdvanced.playerSlotP1 },
                        { value: 1, label: t.controlsAdvanced.playerSlotP2 },
                        {
                          value: 'ignored',
                          label: t.controlsAdvanced.playerSlotIgnored,
                        },
                      ] as Array<{ value: GamepadPlayerSlot; label: string }>
                    ).map((opt) => (
                      <button
                        key={String(opt.value)}
                        type="button"
                        className="segmented-option"
                        aria-pressed={currentSlot === opt.value}
                        onClick={() => handleSetPlayerSlot(pad.id, opt.value)}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* 2. Préréglage Xbox/PS vs Nintendo/Switch & Zone morte sticks */}
      <section className={cardClass}>
        <div className="gamepad-row-block">
          <div className="gamepad-row-copy">
            <span className="gamepad-row-title">
              {t.controlsAdvanced.presetTitle}
            </span>
            <span className="gamepad-sub-desc">
              {t.controlsAdvanced.presetDesc}
            </span>
          </div>
          <div
            className={segClass}
            role="group"
            aria-label={t.controlsAdvanced.presetTitle}
          >
            <button
              type="button"
              className="segmented-option"
              aria-pressed={config.preset === 'standard'}
              onClick={() => handleSetPreset('standard')}
            >
              {t.controlsAdvanced.presetStandard}
            </button>
            <button
              type="button"
              className="segmented-option"
              aria-pressed={config.preset === 'nintendo'}
              onClick={() => handleSetPreset('nintendo')}
            >
              {t.controlsAdvanced.presetNintendo}
            </button>
          </div>
        </div>

        <div className="gamepad-row-block is-slider">
          <div className="gamepad-slider-head">
            <span className="gamepad-row-title">
              {t.controlsAdvanced.deadzoneTitle}
            </span>
            <span className="settings-slider-badge tabular-nums">
              {deadzonePct} %
            </span>
          </div>
          <span className="gamepad-sub-desc">
            {t.controlsAdvanced.deadzoneDesc}
          </span>
          <input
            type="range"
            min={Math.round(MIN_GAMEPAD_DEADZONE * 100)}
            max={Math.round(MAX_GAMEPAD_DEADZONE * 100)}
            step={1}
            value={deadzonePct}
            aria-label={t.controlsAdvanced.deadzoneTitle}
            className="settings-range-slider"
            onChange={(e) =>
              onChange({
                ...config,
                deadzone: Number(e.target.value) / 100,
              })
            }
          />
        </div>
      </section>

      {/* 3. Raccourcis manette (boutons bonus : Menu, Avance x2, Save, Combo L+R, Hold) */}
      <section className={cardClass}>
        <h3 className="gamepad-sub-title">
          {t.controlsAdvanced.shortcutsTitle}
        </h3>
        <p className="gamepad-sub-desc">{t.controlsAdvanced.shortcutsHint}</p>

        <div className="gamepad-bind-list">
          {shortcutItems.map((item) => {
            const binding = config.shortcuts[item.key];
            const isListening =
              listening?.type === 'shortcut' &&
              listening.shortcut === item.key;
            return (
              <div key={item.key} className="gamepad-bind-row">
                <span className="gamepad-bind-action">{item.label}</span>
                <div className="gamepad-bind-controls">
                  <button
                    type="button"
                    className={`gamepad-bind-pill ${
                      isListening ? 'is-listening' : ''
                    } ${binding ? 'is-bound' : ''}`}
                    onClick={() =>
                      setListening(
                        isListening
                          ? null
                          : {
                              type: 'shortcut',
                              shortcut: item.key,
                              label: item.label,
                            }
                      )
                    }
                  >
                    {isListening
                      ? '…'
                      : formatGamepadBinding(binding, lang)}
                  </button>
                  {binding && (
                    <button
                      type="button"
                      className="gamepad-bind-clear"
                      aria-label={t.controlsAdvanced.clearBindingAria(
                        item.label
                      )}
                      onClick={() => handleClearShortcut(item.key, item.label)}
                    >
                      <X size={13} />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
        <p className="gamepad-hold-help">
          {t.controlsAdvanced.holdShortcutHelp}
        </p>
      </section>

      {/* 4. Remapping complet des touches par console */}
      <section className={cardClass}>
        <div className="gamepad-remap-head">
          <div>
            <h3 className="gamepad-sub-title">
              {t.controlsAdvanced.remapTitle}
            </h3>
            <p className="gamepad-sub-desc">{t.controlsAdvanced.remapHint}</p>
          </div>
          {hasConsoleOverrides && (
            <button
              type="button"
              className="gamepad-reset-btn"
              onClick={handleResetConsole}
              title={t.controlsAdvanced.resetConsoleBtn}
            >
              <RotateCcw size={13} />
              <span>{t.controlsAdvanced.resetConsoleBtn}</span>
            </button>
          )}
        </div>

        {!lockedConsoleId && (
          <div
            className="gamepad-console-strip no-scrollbar"
            role="tablist"
            aria-label={t.controlsAdvanced.remapTitle}
          >
            {availableConsoles.map((consoleSpec) => {
              const isCustomized =
                Object.keys(config.consoleMappings[consoleSpec.id] ?? {})
                  .length > 0;
              return (
                <button
                  key={consoleSpec.id}
                  type="button"
                  role="tab"
                  aria-selected={activeConsole === consoleSpec.id}
                  className={`gamepad-console-chip ${
                    activeConsole === consoleSpec.id ? 'is-active' : ''
                  }`}
                  onClick={() => {
                    setListening(null);
                    setSelectedConsole(consoleSpec.id);
                  }}
                >
                  <span>{consoleSpec.shortName}</span>
                  {isCustomized && (
                    <span className="gamepad-console-dot" aria-hidden="true" />
                  )}
                </button>
              );
            })}
          </div>
        )}

        {activeConsole === 'n64' && (
          <p className="gamepad-hold-help">
            {t.controlsAdvanced.remapN64StickNote}
          </p>
        )}

        <div className="gamepad-remap-grid">
          {actionsList.map((meta) => {
            const binding = resolvedConsoleMap[meta.action] ?? null;
            const isOverridden = Object.prototype.hasOwnProperty.call(
              consoleOverrides,
              meta.action
            );
            const isListening =
              listening?.type === 'console' &&
              listening.consoleId === activeConsole &&
              listening.action === meta.action;
            return (
              <div key={meta.action} className="gamepad-remap-cell">
                <span className="gamepad-remap-label">
                  {meta.label}
                  {isOverridden && (
                    <span className="gamepad-custom-dot" aria-hidden="true" />
                  )}
                </span>
                <div className="gamepad-bind-controls">
                  <button
                    type="button"
                    className={`gamepad-bind-pill ${
                      isListening ? 'is-listening' : ''
                    } ${binding ? 'is-bound' : ''}`}
                    onClick={() =>
                      setListening(
                        isListening
                          ? null
                          : {
                              type: 'console',
                              consoleId: activeConsole,
                              action: meta.action,
                              label: `${CONSOLES[activeConsole].shortName} · ${meta.label}`,
                            }
                      )
                    }
                  >
                    {isListening
                      ? '…'
                      : formatGamepadBinding(binding, lang)}
                  </button>
                  {binding && (
                    <button
                      type="button"
                      className="gamepad-bind-clear"
                      aria-label={t.controlsAdvanced.clearBindingAria(
                        meta.label
                      )}
                      onClick={() =>
                        handleClearConsoleAction(
                          activeConsole,
                          meta.action,
                          meta.label
                        )
                      }
                    >
                      <X size={13} />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
