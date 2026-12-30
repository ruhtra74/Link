/**
 * Verrouillage après inactivité : le mot de passe est redemandé quand le téléphone n'a pas été
 * utilisé dans Link pendant le délai choisi (dans l'application ou en arrière-plan, et même si
 * Android a fermé l'application entre-temps).
 */

/** Délais proposés, en minutes. */
export const LOCK_DELAY_OPTIONS = [1, 5, 15, 60] as const;
export type LockDelay = (typeof LOCK_DELAY_OPTIONS)[number];
export const DEFAULT_LOCK_DELAY: LockDelay = 5;

export function parseLockDelay(stored: string | null): LockDelay {
  const value = Number(stored);
  return (LOCK_DELAY_OPTIONS as readonly number[]).includes(value) ? (value as LockDelay) : DEFAULT_LOCK_DELAY;
}

export function lockDelayLabel(minutes: LockDelay): string {
  return minutes >= 60 ? `${minutes / 60} h` : `${minutes} min`;
}

/** Vrai quand le délai est écoulé depuis la dernière activité (ou si l'horloge a reculé). */
export function isLocked(lastActivity: number, now: number, delayMinutes: number): boolean {
  const elapsed = now - lastActivity;
  return elapsed < 0 || elapsed >= delayMinutes * 60_000;
}

export interface StoredSession {
  userId: string;
  lastActivity: number;
}

export function parseStoredSession(stored: string | null): StoredSession | null {
  if (!stored) return null;
  try {
    const value = JSON.parse(stored) as Partial<StoredSession>;
    return typeof value.userId === 'string' && typeof value.lastActivity === 'number' ? { userId: value.userId, lastActivity: value.lastActivity } : null;
  } catch {
    return null;
  }
}
