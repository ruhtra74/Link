import type { Clock, Sale } from '@link/core';
import { describe, expect, it } from 'vitest';

import { correctionCount, groupByDay, historyFilter, saleSummary } from './history';

// Douala : UTC+1, le 15 janvier 2026 à 10 h.
const clock: Clock = { now: () => Date.parse('2026-01-15T09:00:00.000Z'), utcOffsetMinutes: () => 60 };

const line = (itemName: string, quantity = 1) => ({ itemName, quantity }) as Sale['lines'][number];
// Midi UTC : même jour local quel que soit le fuseau de la machine de test (±11 h).
const sale = (id: string, day: string, totalAmount: number, status: Sale['status'] = 'ACTIVE') =>
  ({ id, occurredAt: `${day}T12:00:00.000Z`, totalAmount, status, lines: [] }) as unknown as Sale;

describe('historique des ventes', () => {
  it('traduit la période et le statut en filtre', () => {
    expect(historyFilter(clock, 'TODAY', 'ALL', null)).toEqual({ from: '2026-01-14T23:00:00.000Z', to: '2026-01-15T23:00:00.000Z' });
    expect(historyFilter(clock, 'MONTH', 'CANCELLED', null)).toEqual({ from: '2025-12-31T23:00:00.000Z', to: '2026-01-31T23:00:00.000Z', status: 'CANCELLED' });
    expect(historyFilter(clock, 'YEAR', 'ACTIVE', 'fy1')).toEqual({ fiscalYearId: 'fy1', status: 'ACTIVE' });
    expect(historyFilter(clock, 'YEAR', 'ALL', null)).toEqual({});
    expect(historyFilter(clock, 'ALL', 'ALL', 'fy1')).toEqual({});
  });

  it('regroupe par jour ; le total du jour ignore les ventes annulées', () => {
    const days = groupByDay([sale('a', '2026-01-15', 2000), sale('b', '2026-01-15', 500, 'CANCELLED'), sale('c', '2026-01-14', 3000)]);
    expect(days.map((d) => [d.key, d.sales.map((s) => s.id), d.total])).toEqual([
      ['2026-01-15', ['a', 'b'], 2000],
      ['2026-01-14', ['c'], 3000],
    ]);
  });

  it('résume les articles', () => {
    expect(saleSummary({ lines: [line('Coupe', 2), line('Shampoing')] })).toBe('Coupe ×2 · Shampoing');
    expect(saleSummary({ lines: [line('A'), line('B'), line('C'), line('D'), line('E')] })).toBe('A · B · C · +2');
  });

  it('compte les corrections (sans la saisie ni l’annulation)', () => {
    expect(correctionCount({ version: 1, status: 'ACTIVE' })).toBe(0);
    expect(correctionCount({ version: 3, status: 'ACTIVE' })).toBe(2);
    expect(correctionCount({ version: 2, status: 'CANCELLED' })).toBe(0);
  });
});
