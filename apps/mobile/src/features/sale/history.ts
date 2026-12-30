/**
 * Historique des ventes : filtres de période, regroupement par jour, résumé d'une vente.
 * Logique pure (testée).
 */
import { resolvePeriod, type Clock, type Sale, type SaleFilter } from '@link/core';

export type HistoryPeriod = 'TODAY' | 'WEEK' | 'MONTH' | 'YEAR' | 'ALL';
export type HistoryStatus = 'ALL' | 'ACTIVE' | 'CANCELLED';

/** Filtre transmis à `listSales` (sans pagination). `YEAR` : l'exercice ouvert, s'il y en a un. */
export function historyFilter(clock: Clock, period: HistoryPeriod, status: HistoryStatus, openYearId: string | null): SaleFilter {
  const filter: SaleFilter = {};
  if (period === 'TODAY' || period === 'WEEK' || period === 'MONTH') {
    const p = resolvePeriod(clock, { preset: period });
    filter.from = p.fromUtc;
    filter.to = p.toUtc;
  } else if (period === 'YEAR' && openYearId) {
    filter.fiscalYearId = openYearId;
  }
  if (status !== 'ALL') filter.status = status;
  return filter;
}

/** Jour local de l'appareil (AAAA-MM-JJ). */
export function dayKey(iso: string): string {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export interface SaleDay {
  key: string;
  /** Une vente de ce jour, pour afficher la date. */
  firstAt: string;
  sales: Sale[];
  /** Total encaissé des ventes non annulées. */
  total: number;
}

/** Regroupe les ventes (déjà triées, la plus récente d'abord) par jour local. */
export function groupByDay(sales: Sale[]): SaleDay[] {
  const days: SaleDay[] = [];
  for (const sale of sales) {
    const key = dayKey(sale.occurredAt);
    let day = days[days.length - 1];
    if (!day || day.key !== key) {
      day = { key, firstAt: sale.occurredAt, sales: [], total: 0 };
      days.push(day);
    }
    day.sales.push(sale);
    if (sale.status === 'ACTIVE') day.total += sale.totalAmount;
  }
  return days;
}

/** « Coupe ×2 · Shampoing » ; au-delà de `max` articles : « … +2 ». */
export function saleSummary(sale: Pick<Sale, 'lines'>, max = 3): string {
  const parts = sale.lines.slice(0, max).map((l) => (l.quantity > 1 ? `${l.itemName} ×${l.quantity}` : l.itemName));
  const rest = sale.lines.length - max;
  return rest > 0 ? `${parts.join(' · ')} · +${rest}` : parts.join(' · ');
}

/** Nombre de corrections (la version 1 est la saisie d'origine ; l'annulation compte aussi). */
export function correctionCount(sale: Pick<Sale, 'version' | 'status'>): number {
  return Math.max(0, sale.version - 1 - (sale.status === 'CANCELLED' ? 1 : 0));
}
