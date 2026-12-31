/**
 * Modèles de rafale ↔ panier : l'éditeur de modèle réutilise le panier de la saisie.
 * Un prix laissé au prix du catalogue n'est pas fixé (`unitPrice: null`) : il suivra les
 * changements de prix ; un prix modifié est fixé et appliqué à chaque clic.
 * Logique pure (testée).
 */
import type { BurstTemplate, BurstTemplateInput, Item } from '@link/core';

import { cartTotals, type Cart } from './cart';

/** Panier construit à partir d'un modèle et du catalogue (articles archivés compris). */
export function cartFromTemplate(template: Pick<BurstTemplate, 'lines'>, items: ReadonlyMap<string, Item>): Cart {
  const lines = template.lines.flatMap((l) => {
    const item = items.get(l.itemId);
    if (!item) return [];
    return [{ itemId: item.id, name: item.name, type: item.type, referencePrice: item.referencePrice, quantity: l.quantity, unitPrice: l.unitPrice ?? item.referencePrice }];
  });
  return { lines, totalOverride: null };
}

export function toTemplateInput(name: string, paymentMethodId: string | null, cart: Cart): BurstTemplateInput {
  return {
    name: name.trim(),
    paymentMethodId,
    lines: cart.lines.map((l) => ({ itemId: l.itemId, quantity: l.quantity, unitPrice: l.unitPrice === l.referencePrice ? null : l.unitPrice })),
  };
}

/** Montant de chaque vente du modèle, aux prix actuels. */
export const templateAmount = (template: Pick<BurstTemplate, 'lines'>, items: ReadonlyMap<string, Item>) => cartTotals(cartFromTemplate(template, items)).linesTotal;

/** Articles du modèle archivés depuis : la rafale ne peut plus être lancée tant qu'ils y sont. */
export const archivedItems = (template: Pick<BurstTemplate, 'lines'>, items: ReadonlyMap<string, Item>) =>
  template.lines.map((l) => items.get(l.itemId)).filter((i): i is Item => !!i && i.isArchived);

/** « Coupe ×2 · Shampoing » à partir des lignes du modèle. */
export function templateSummary(template: Pick<BurstTemplate, 'lines'>, items: ReadonlyMap<string, Item>): string {
  return template.lines
    .map((l) => {
      const name = items.get(l.itemId)?.name ?? '?';
      return l.quantity > 1 ? `${name} ×${l.quantity}` : name;
    })
    .join(' · ');
}
