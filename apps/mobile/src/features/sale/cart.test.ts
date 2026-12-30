import { describe, expect, it } from 'vitest';

import { cartFromSale, cartReducer, cartTotals, emptyCart, quantityOf, toCorrectionInput, toSaleInput, type Cart, type CartAction } from './cart';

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

describe('correction d’une vente', () => {
  const line = (itemId: string, quantity: number, unitPrice: number, referencePrice = unitPrice) => ({
    id: `l-${itemId}`,
    itemId,
    itemName: itemId,
    itemType: 'SERVICE' as const,
    quantity,
    referencePrice,
    unitPrice,
    lineTotal: quantity * unitPrice,
    priceGap: (unitPrice - referencePrice) * quantity,
    unitCost: null,
  });
  const sale = {
    lines: [line('coupe', 1, 2000), line('shampoing', 2, 3000, 3500)],
    adjustment: -500,
    totalAmount: 7500,
    customerId: null,
    paymentMethodId: 'especes',
    note: null,
  };
  const extra = { customerId: null, paymentMethodId: 'especes', note: '' };

  it('pré-remplit le panier avec les lignes figées et le total ajusté', () => {
    const cart = cartFromSale(sale);
    expect(cart.lines.map((l) => [l.itemId, l.quantity, l.unitPrice, l.referencePrice])).toEqual([
      ['coupe', 1, 2000, 2000],
      ['shampoing', 2, 3000, 3500],
    ]);
    expect(cart.totalOverride).toBe(7500);
    expect(cartFromSale({ ...sale, adjustment: 0, totalAmount: 8000 }).totalOverride).toBeNull();
  });

  it('sans changement : rien à envoyer (l’ordre des lignes ne compte pas)', () => {
    const cart = cartFromSale(sale);
    expect(toCorrectionInput(sale, { ...cart, lines: [...cart.lines].reverse() }, extra)).toEqual({ input: {}, financial: false, changed: false });
  });

  it('lignes modifiées : nouvelles lignes, et le total ajusté s’il est gardé', () => {
    const cart = cartReducer(cartFromSale(sale), { type: 'setQuantity', itemId: 'coupe', quantity: 2 });
    const draft = toCorrectionInput(sale, cart, extra);
    expect(draft.financial).toBe(true);
    expect(draft.input.lines).toHaveLength(2);
    expect(draft.input.totalAmount).toBe(7500);
    // Ajustement retiré : le cœur recalcule le total à partir des lignes.
    expect(toCorrectionInput(sale, { ...cart, totalOverride: null }, extra).input.totalAmount).toBeUndefined();
  });

  it('total seul modifié, ou ajustement retiré', () => {
    const cart = cartFromSale(sale);
    expect(toCorrectionInput(sale, { ...cart, totalOverride: 7000 }, extra).input).toEqual({ totalAmount: 7000 });
    expect(toCorrectionInput(sale, { ...cart, totalOverride: null }, extra).input).toEqual({ totalAmount: 8000 });
  });

  it('client, paiement et note : pas de motif nécessaire', () => {
    const draft = toCorrectionInput(sale, cartFromSale(sale), { customerId: 'awa', paymentMethodId: null, note: ' Payé demain ' });
    expect(draft).toEqual({ input: { customerId: 'awa', paymentMethodId: null, note: 'Payé demain' }, financial: false, changed: true });
  });
});
