import type { Item } from '@link/core';
import { describe, expect, it } from 'vitest';

import { movementDelta, stockAfter, stockLevel } from './stock';

const item = (id: string, stockQuantity: number, stockAlertThreshold: number | null = null) =>
  ({ id, stockQuantity, stockAlertThreshold, isStockTracked: true, isArchived: false }) as Item;

describe('stock', () => {
  it('niveau : normal, bas (seuil compris), rupture, négatif', () => {
    expect(stockLevel(item('a', 10, 5))).toBe('OK');
    expect(stockLevel(item('a', 5, 5))).toBe('LOW');
    expect(stockLevel(item('a', 3))).toBe('OK');
    expect(stockLevel(item('a', 0, 5))).toBe('OUT');
    expect(stockLevel(item('a', -2))).toBe('NEGATIVE');
  });

  it('présente les mouvements et l’aperçu', () => {
    expect(movementDelta({ type: 'ENTRY', quantityDelta: 5, countedQuantity: null })).toBe('+5');
    expect(movementDelta({ type: 'SALE', quantityDelta: -2, countedQuantity: null })).toBe('−2');
    expect(movementDelta({ type: 'INVENTORY', quantityDelta: null, countedQuantity: 12 })).toBe('= 12');
    expect(stockAfter(10, 'ENTRY', 5)).toBe(15);
    expect(stockAfter(10, 'LOSS', 12)).toBe(-2);
    expect(stockAfter(10, 'INVENTORY', 7)).toBe(7);
  });
});
