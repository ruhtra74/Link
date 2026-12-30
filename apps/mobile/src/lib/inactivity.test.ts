import { describe, expect, it } from 'vitest';

import { DEFAULT_LOCK_DELAY, isLocked, lockDelayLabel, parseLockDelay, parseStoredSession } from './inactivity';

describe('verrouillage après inactivité', () => {
  it('verrouille une fois le délai écoulé, pas avant', () => {
    expect(isLocked(0, 4 * 60_000 + 59_999, 5)).toBe(false);
    expect(isLocked(0, 5 * 60_000, 5)).toBe(true);
  });

  it("verrouille si l'horloge du téléphone a reculé", () => {
    expect(isLocked(10_000, 5_000, 5)).toBe(true);
  });

  it('lit le délai enregistré, avec une valeur par défaut', () => {
    expect(parseLockDelay('15')).toBe(15);
    expect(parseLockDelay('7')).toBe(DEFAULT_LOCK_DELAY);
    expect(parseLockDelay(null)).toBe(DEFAULT_LOCK_DELAY);
    expect(lockDelayLabel(60)).toBe('1 h');
    expect(lockDelayLabel(5)).toBe('5 min');
  });

  it('ignore une session enregistrée illisible', () => {
    expect(parseStoredSession('{"userId":"u1","lastActivity":42}')).toEqual({ userId: 'u1', lastActivity: 42 });
    expect(parseStoredSession('{"userId":"u1"}')).toBeNull();
    expect(parseStoredSession('pas du json')).toBeNull();
    expect(parseStoredSession(null)).toBeNull();
  });
});
