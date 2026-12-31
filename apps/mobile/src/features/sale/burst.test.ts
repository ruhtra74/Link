import type { Item } from '@link/core';
import { describe, expect, it } from 'vitest';

import { archivedItems, cartFromTemplate, templateAmount, templateSummary, toTemplateInput } from './burst';
import { cartReducer } from './cart';

const item = (id: string, referencePrice: number, isArchived = false) => ({ id, name: id, type: 'SERVICE', referencePrice, isArchived }) as Item;
const items = new Map([
  ['coupe', item('coupe', 2000)],
  ['barbe', item('barbe', 1000)],
  ['vieux', item('vieux', 500, true)],
]);

describe('modèles de rafale', () => {
  const template = {
    lines: [
      { id: '1', itemId: 'coupe', quantity: 1, unitPrice: null },
      { id: '2', itemId: 'barbe', quantity: 2, unitPrice: 800 },
    ],
  };

  it('construit le panier : prix du catalogue ou prix fixé', () => {
    const cart = cartFromTemplate(template, items);
    expect(cart.lines.map((l) => [l.itemId, l.quantity, l.unitPrice, l.referencePrice])).toEqual([
      ['coupe', 1, 2000, 2000],
      ['barbe', 2, 800, 1000],
    ]);
    expect(templateAmount(template, items)).toBe(3600);
    expect(templateSummary(template, items)).toBe('coupe · barbe ×2');
  });

  it('ne fixe que les prix modifiés', () => {
    let cart = cartFromTemplate(template, items);
    cart = cartReducer(cart, { type: 'setUnitPrice', itemId: 'barbe', unitPrice: 1000 });
    cart = cartReducer(cart, { type: 'setUnitPrice', itemId: 'coupe', unitPrice: 2500 });
    expect(toTemplateInput('  Coupe + barbe ', 'especes', cart)).toEqual({
      name: 'Coupe + barbe',
      paymentMethodId: 'especes',
      lines: [
        { itemId: 'coupe', quantity: 1, unitPrice: 2500 },
        { itemId: 'barbe', quantity: 2, unitPrice: null },
      ],
    });
  });

  it('signale les articles archivés et ignore les articles inconnus', () => {
    const t = { lines: [...template.lines, { id: '3', itemId: 'vieux', quantity: 1, unitPrice: null }, { id: '4', itemId: 'perdu', quantity: 1, unitPrice: null }] };
    expect(archivedItems(t, items).map((i) => i.id)).toEqual(['vieux']);
    expect(cartFromTemplate(t, items).lines).toHaveLength(3);
  });
});
