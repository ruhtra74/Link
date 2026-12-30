import { describe, expect, it } from 'vitest';

import { cartReducer, cartTotals, emptyCart, quantityOf, toSaleInput, type Cart, type CartAction } from './cart';

const coupe = { id: 'coupe', name: 'Coupe', type: 'SERVICE' as const, referencePrice: 2000 };
const shampoing = { id: 'shampoing', name: 'Shampoing', type: 'PRODUCT' as const, referencePrice: 3500 };
const run = (...actions: CartAction[]): Cart => actions.reduce(cartReducer, emptyCart);

describe('panier de vente', () => {
  it('ajoute un article, puis augmente sa quantité ; mélange produits et services', () => {
    const cart = run({ type: 'add', item: coupe }, { type: 'add', item: shampoing }, { type: 'add', item: coupe });
    expect(cart.lines.map((l) => [l.itemId, l.quantity])).toEqual([
      ['coupe', 2],
      ['shampoing', 1],
    ]);
    expect(quantityOf(cart, 'coupe')).toBe(2);
    expect(cartTotals(cart)).toEqual({ count: 3, linesTotal: 7500, referenceTotal: 7500, total: 7500, adjustment: 0 });
  });

  it('prend en compte un prix négocié et un total encaissé ajusté', () => {
    const cart = run(
      { type: 'add', item: coupe },
      { type: 'add', item: shampoing },
      { type: 'setUnitPrice', itemId: 'shampoing', unitPrice: 3000 },
      { type: 'setTotal', total: 4500 },
    );
    expect(cartTotals(cart)).toEqual({ count: 2, linesTotal: 5000, referenceTotal: 5500, total: 4500, adjustment: -500 });
  });

  it('retire une ligne à quantité 0 ; panier vide = plus d’ajustement', () => {
    const cart = run({ type: 'add', item: coupe }, { type: 'setTotal', total: 1500 }, { type: 'setQuantity', itemId: 'coupe', quantity: 0 });
    expect(cart).toEqual(emptyCart);
  });

  it("n'envoie le total que s'il diffère de la somme des lignes", () => {
    const extra = { customerId: null, paymentMethodId: 'especes', note: '  ' };
    const plain = run({ type: 'add', item: coupe }, { type: 'setTotal', total: 2000 });
    expect(toSaleInput(plain, extra)).toEqual({
      lines: [{ itemId: 'coupe', quantity: 1, unitPrice: 2000 }],
      totalAmount: undefined,
      customerId: null,
      paymentMethodId: 'especes',
      note: null,
    });
    const adjusted = run({ type: 'add', item: coupe }, { type: 'setTotal', total: 1800 });
    expect(toSaleInput(adjusted, { ...extra, note: 'Client fidèle' })).toMatchObject({ totalAmount: 1800, note: 'Client fidèle' });
  });
});
