/**
 * Stock côté écran : niveau d'un produit, présentation des mouvements,
 * aperçu d'un mouvement avant de l'enregistrer. Logique pure (testée) ; les règles et le
 * calcul du stock restent dans le cœur métier.
 */
import type { Item, StockMovement, StockMovementType } from '@link/core';

/** Même règle que les alertes du cœur : bas = à zéro ou sous le seuil ; rupture = 0 ; négatif = moins de 0. */
export type StockLevel = 'OK' | 'LOW' | 'OUT' | 'NEGATIVE';

export function stockLevel(item: Pick<Item, 'stockQuantity' | 'stockAlertThreshold'>): StockLevel {
  const q = item.stockQuantity;
  if (q < 0) return 'NEGATIVE';
  if (q === 0) return 'OUT';
  if (item.stockAlertThreshold != null && q <= item.stockAlertThreshold) return 'LOW';
  return 'OK';
}

/** Variation affichée : « +5 », « −2 », « = 12 » (comptage). */
export function movementDelta(m: Pick<StockMovement, 'type' | 'quantityDelta' | 'countedQuantity'>): string {
  if (m.type === 'INVENTORY') return `= ${m.countedQuantity ?? 0}`;
  const d = m.quantityDelta ?? 0;
  return d > 0 ? `+${d}` : d < 0 ? `−${-d}` : '0';
}

export type ManualMovement = Extract<StockMovementType, 'ENTRY' | 'LOSS' | 'INVENTORY'>;

/** Stock après le mouvement saisi (aperçu avant l'enregistrement). */
export function stockAfter(current: number, type: ManualMovement, quantity: number): number {
  if (type === 'ENTRY') return current + quantity;
  if (type === 'LOSS') return current - quantity;
  return quantity;
}
