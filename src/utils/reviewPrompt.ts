/**
 * @author Thomas Perrot <thomas.perrot35@gmail.com>
 * @copyright Copyright (c) 2026 Thomas Perrot.
 * @license GPL-3.0-or-later
 */

import {
  isNativeAndroid,
  requestNativeInAppReview,
} from '../platform/nativeBridge';

const STORAGE_KEY = 'serom-review-state-v1';

/** Durée minimale d'une vraie session de jeu (3 min) pour être comptabilisée */
export const MIN_SESSION_SECONDS_FOR_REVIEW = 180;
/** Nombre minimal de vraies sessions réussies avant la première invitation */
export const MIN_COMPLETED_SESSIONS_FOR_REVIEW = 3;
/** Temps de jeu cumulé minimal (10 min) avant la première invitation */
export const MIN_TOTAL_PLAY_SECONDS_FOR_REVIEW = 600;
/** Délai minimal entre deux sollicitations Google Play In-App Review (90 jours) */
export const REVIEW_COOLDOWN_MS = 90 * 24 * 60 * 60 * 1000;

export interface ReviewPromptState {
  completedSessions: number;
  totalPlaySeconds: number;
  lastPromptedAt: number | null;
}

const DEFAULT_REVIEW_STATE: ReviewPromptState = {
  completedSessions: 0,
  totalPlaySeconds: 0,
  lastPromptedAt: null,
};

export function readReviewState(
  storage?: Pick<Storage, 'getItem'> | null
): ReviewPromptState {
  const target =
    storage !== undefined
      ? storage
      : typeof localStorage !== 'undefined'
        ? localStorage
        : null;
  if (!target) return { ...DEFAULT_REVIEW_STATE };

  try {
    const raw = target.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_REVIEW_STATE };
    const parsed = JSON.parse(raw) as Partial<ReviewPromptState>;
    return {
      completedSessions:
        typeof parsed.completedSessions === 'number' &&
        Number.isFinite(parsed.completedSessions) &&
        parsed.completedSessions >= 0
          ? Math.floor(parsed.completedSessions)
          : 0,
      totalPlaySeconds:
        typeof parsed.totalPlaySeconds === 'number' &&
        Number.isFinite(parsed.totalPlaySeconds) &&
        parsed.totalPlaySeconds >= 0
          ? Math.floor(parsed.totalPlaySeconds)
          : 0,
      lastPromptedAt:
        typeof parsed.lastPromptedAt === 'number' &&
        Number.isFinite(parsed.lastPromptedAt)
          ? parsed.lastPromptedAt
          : null,
    };
  } catch {
    return { ...DEFAULT_REVIEW_STATE };
  }
}

export function writeReviewState(
  state: ReviewPromptState,
  storage?: Pick<Storage, 'setItem'> | null
): void {
  const target =
    storage !== undefined
      ? storage
      : typeof localStorage !== 'undefined'
        ? localStorage
        : null;
  if (!target) return;
  try {
    target.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignorer si le stockage local est indisponible
  }
}

/**
 * Évalue de façon pure si une session terminée doit déclencher l'invitation
 * Google Play In-App Review et retourne le nouvel état persistable.
 */
export function evaluateReviewAfterSession(
  current: ReviewPromptState,
  sessionSeconds: number,
  now = Date.now()
): { nextState: ReviewPromptState; shouldPrompt: boolean } {
  const safeSeconds = Math.max(0, Math.floor(sessionSeconds));
  if (safeSeconds < MIN_SESSION_SECONDS_FOR_REVIEW) {
    return { nextState: current, shouldPrompt: false };
  }

  const nextState: ReviewPromptState = {
    completedSessions: current.completedSessions + 1,
    totalPlaySeconds: current.totalPlaySeconds + safeSeconds,
    lastPromptedAt: current.lastPromptedAt,
  };

  const meetsUsage =
    nextState.completedSessions >= MIN_COMPLETED_SESSIONS_FOR_REVIEW &&
    nextState.totalPlaySeconds >= MIN_TOTAL_PLAY_SECONDS_FOR_REVIEW;
  const cooldownElapsed =
    nextState.lastPromptedAt === null ||
    now - nextState.lastPromptedAt >= REVIEW_COOLDOWN_MS;

  if (meetsUsage && cooldownElapsed) {
    return {
      nextState: { ...nextState, lastPromptedAt: now },
      shouldPrompt: true,
    };
  }

  return { nextState, shouldPrompt: false };
}

/**
 * Enregistre la fin d'une partie réussie et demande discrètement le flux
 * Google Play In-App Review si les seuils de confort sont atteints.
 */
export async function recordSessionAndMaybePromptReview(
  sessionSeconds: number
): Promise<boolean> {
  if (!isNativeAndroid()) return false;
  const current = readReviewState();
  const { nextState, shouldPrompt } = evaluateReviewAfterSession(
    current,
    sessionSeconds
  );
  writeReviewState(nextState);
  if (!shouldPrompt) return false;
  return requestNativeInAppReview();
}
