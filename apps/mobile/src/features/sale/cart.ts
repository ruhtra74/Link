/**
 * Panier d'une vente en cours de saisie : produits et services mélangés, quantités, prix
 * négociés, total encaissé ajusté. Logique pure (testée), utilisée avec `useReducer`.
 * Les montants définitifs sont recalculés par le cœur métier à l'enregistrement.
 */
import type { Item, Sale, SaleCorrectionInput, SaleInput } from '@link/core';

export interface CartLine {
  itemId: string;
  name: string;
  type: Item['type'];
  referencePrice: number;
  quantity: number;
  /** Prix pratiqué (négocié) ; par défaut le prix de référence. */
  unitPrice: number;
}

export interface Cart {
  lines: CartLine[];
  /** Total réellement encaissé, s'il diffère de la somme des lignes (remise ou arrondi global). */
  totalOverride: number | null;
}

export const emptyCart: Cart = { lines: [], totalOverride: null };

export type CartAction =
  | { type: 'add'; item: Pick<Item, 'id' | 'name' | 'type' | 'referencePrice'> }
  | { type: 'setQuantity'; itemId: string; quantity: number }
  | { type: 'setUnitPrice'; itemId: string; unitPrice: number }
  | { type: 'remove'; itemId: string }
  | { type: 'setTotal'; total: number | null }
  | { type: 'clear' };

const MAX_QUANTITY = 100_000;

export function cartReducer(cart: Cart, action: CartAction): Cart {
  switch (action.type) {
    case 'add': {
      const existing = cart.lines.find((l) => l.itemId === action.item.id);
      const lines = existing
        ? cart.lines.map((l) => (l.itemId === action.item.id ? { ...l, quantity: Math.min(MAX_QUANTITY, l.quantity + 1) } : l))
        : [...cart.lines, { itemId: action.item.id, name: action.item.name, type: action.item.type, referencePrice: action.item.referencePrice, quantity: 1, unitPrice: action.item.referencePrice }];
      return { ...cart, lines };
    }
    case 'setQuantity':
      if (action.quantity <= 0) return cartReducer(cart, { type: 'remove', itemId: action.itemId });
      return { ...cart, lines: cart.lines.map((l) => (l.itemId === action.itemId ? { ...l, quantity: Math.min(MAX_QUANTITY, Math.floor(action.quantity)) } : l)) };
    case 'setUnitPrice':
      return { ...cart, lines: cart.lines.map((l) => (l.itemId === action.itemId ? { ...l, unitPrice: Math.max(0, Math.floor(action.unitPrice)) } : l)) };
    case 'remove': {
      const lines = cart.lines.filter((l) => l.itemId !== action.itemId);
      return { lines, totalOverride: lines.length ? cart.totalOverride : null };
    }
    case 'setTotal':
      return { ...cart, totalOverride: action.total };
    case 'clear':
      return emptyCart;
  }
}

export interface CartTotals {
  /** Nombre d'articles (somme des quantités). */
  count: number;
  /** Somme des lignes aux prix pratiqués. */
  linesTotal: number;
  /** Somme aux prix de référence. */
  referenceTotal: number;
  /** Total encaissé (ajusté ou non). */
  total: number;
  /** Total encaissé − somme des lignes (négatif : remise globale). */
  adjustment: number;
}

export function cartTotals(cart: Cart): CartTotals {
  const count = cart.lines.reduce((s, l) => s + l.quantity, 0);
  const linesTotal = cart.lines.reduce((s, l) => s + l.quantity * l.unitPrice, 0);
  const referenceTotal = cart.lines.reduce((s, l) => s + l.quantity * l.referencePrice, 0);
  const total = cart.totalOverride ?? linesTotal;
  return { count, linesTotal, referenceTotal, total, adjustment: total - linesTotal };
}

/** Quantité d'un article dans le panier (0 s'il n'y est pas). */
export const quantityOf = (cart: Cart, itemId: string) => cart.lines.find((l) => l.itemId === itemId)?.quantity ?? 0;

/** Données à transmettre à `createSale`. Le total n'est envoyé que s'il a été ajusté. */
export function toSaleInput(cart: Cart, extra: { customerId: string | null; paymentMethodId: string | null; note: string }): SaleInput {
  const { linesTotal } = cartTotals(cart);
  return {
    lines: cart.lines.map((l) => ({ itemId: l.itemId, quantity: l.quantity, unitPrice: l.unitPrice })),
    totalAmount: cart.totalOverride != null && cart.totalOverride !== linesTotal ? cart.totalOverride : undefined,
    customerId: extra.customerId,
    paymentMethodId: extra.paymentMethodId,
    note: extra.note.trim() || null,
  };
}

// ---------------------------------------------------------------------------
// Correction d'une vente existante
// ---------------------------------------------------------------------------

/** Panier pré-rempli avec une vente enregistrée (informations figées des articles). */
export function cartFromSale(sale: Pick<Sale, 'lines' | 'adjustment' | 'totalAmount'>): Cart {
  return {
    lines: sale.lines.map((l) => ({ itemId: l.itemId, name: l.itemName, type: l.itemType, referencePrice: l.referencePrice, quantity: l.quantity, unitPrice: l.unitPrice })),
    totalOverride: sale.adjustment !== 0 ? sale.totalAmount : null,
  };
}

const lineKey = (l: { itemId: string; quantity: number; unitPrice: number }) => `${l.itemId}:${l.quantity}:${l.unitPrice}`;

export interface CorrectionDraft {
  /** Champs à transmettre à `correctSale` : seulement ceux qui ont changé. */
  input: SaleCorrectionInput;
  /** Articles ou montants modifiés : le motif est alors obligatoire. */
  financial: boolean;
  /** Au moins un changement. */
  changed: boolean;
}

/** Compare le panier corrigé à la vente d'origine. L'ordre des lignes n'est pas une modification. */
export function toCorrectionInput(
  sale: Pick<Sale, 'lines' | 'totalAmount' | 'customerId' | 'paymentMethodId' | 'note'>,
  cart: Cart,
  extra: { customerId: string | null; paymentMethodId: string | null; note: string },
): CorrectionDraft {
  const input: SaleCorrectionInput = {};
  const { linesTotal, total } = cartTotals(cart);
  const before = sale.lines.map(lineKey).sort().join('|');
  const after = cart.lines.map((l) => lineKey(l)).sort().join('|');
  if (before !== after) {
    input.lines = cart.lines.map((l) => ({ itemId: l.itemId, quantity: l.quantity, unitPrice: l.unitPrice }));
    // Sans total transmis, le cœur remet l'ajustement global à zéro.
    if (cart.totalOverride != null && cart.totalOverride !== linesTotal) input.totalAmount = cart.totalOverride;
  } else if (total !== sale.totalAmount) {
    input.totalAmount = total;
  }
  if (extra.customerId !== sale.customerId) input.customerId = extra.customerId;
  if (extra.paymentMethodId !== sale.paymentMethodId) input.paymentMethodId = extra.paymentMethodId;
  const note = extra.note.trim() || null;
  if (note !== (sale.note ?? null)) input.note = note;
  const financial = input.lines !== undefined || input.totalAmount !== undefined;
  return { input, financial, changed: Object.keys(input).length > 0 };
}
