import { describe, expect, it } from 'vitest';

import { formatFCFA, formatNumber, formatPercent, formatRelative, formatSignedFCFA, initials } from './format';

describe('formatage', () => {
  it('sépare les milliers par une espace fine insécable', () => {
    expect(formatNumber(14850)).toBe('14 850');
    expect(formatNumber(1_000_000)).toBe('1 000 000');
    expect(formatNumber(999)).toBe('999');
    expect(formatNumber(-2500)).toBe('−2 500');
  });

  it('affiche les montants en FCFA', () => {
    expect(formatFCFA(14850)).toBe('14 850 FCFA');
    expect(formatSignedFCFA(185)).toBe('+185 FCFA');
    expect(formatSignedFCFA(-1400)).toBe('−1 400 FCFA');
  });

  it('affiche les pourcentages à la française', () => {
    expect(formatPercent(57)).toBe('57 %');
    expect(formatPercent(-66.66, 1)).toBe('−66,7 %');
  });

  it('donne une durée relative lisible', () => {
    const now = Date.parse('2026-01-05T12:00:00Z');
    expect(formatRelative('2026-01-05T11:59:40Z', now)).toBe("à l'instant");
    expect(formatRelative('2026-01-05T11:38:00Z', now)).toBe('il y a 22 min');
    expect(formatRelative('2026-01-05T10:00:00Z', now)).toBe('il y a 2 h');
    expect(formatRelative('2026-01-04T10:00:00Z', now)).toBe('hier');
  });

  it('calcule les initiales', () => {
    expect(initials('Awa', 'Diallo')).toBe('AD');
    expect(initials('  ')).toBe('?');
  });
});
