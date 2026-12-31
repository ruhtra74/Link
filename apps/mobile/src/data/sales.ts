/**
 * Lectures des ventes : historique par pages (avec décompte et totaux des jours), détail d'une vente, et
 * invalidations après une saisie, une correction ou une annulation.
 */
import { countSales, getSale, listSales, resolvePeriod, type SaleFilter } from '@link/core';
import { keepPreviousData, useQuery, type QueryClient } from '@tanstack/react-query';

import { useCore } from '../providers/CoreProvider';
import { useSignedIn } from '../providers/SessionProvider';
import { catalogKeys } from './catalog';
import { PAGE_SIZE } from './paging';

export const salesKeys = {
  all: ['sales'] as const,
  page: (filter: SaleFilter, page: number) => ['sales', 'page', filter, page] as const,
  count: (filter: SaleFilter) => ['sales', 'count', filter] as const,
  dayTotals: (filter: SaleFilter, days: string[]) => ['sales', 'day-totals', filter, days] as const,
  detail: (id: string) => ['sales', 'detail', id] as const,
};

/** Même taille de page que les autres listes. */
export const HISTORY_PAGE_SIZE = PAGE_SIZE;

/** Une page de l'historique (`page` commence à 0). Pendant le changement de page, la précédente reste affichée. */
export function useSalesPage(filter: SaleFilter, page: number) {
  const ctx = useCore();
  const { actor } = useSignedIn();
  return useQuery({
    queryKey: salesKeys.page(filter, page),
    queryFn: () => listSales(ctx, actor, { ...filter, limit: HISTORY_PAGE_SIZE, offset: page * HISTORY_PAGE_SIZE }),
    placeholderData: keepPreviousData,
  });
}

/** Nombre de ventes et total encaissé du filtre (toutes pages). */
export function useSalesCount(filter: SaleFilter) {
  const ctx = useCore();
  const { actor } = useSignedIn();
  return useQuery({ queryKey: salesKeys.count(filter), queryFn: () => countSales(ctx, actor, filter), placeholderData: keepPreviousData });
}

/**
 * Totaux exacts des jours affichés (AAAA-MM-JJ, jour local), même quand un jour est coupé entre
 * deux pages. Les filtres de période sont alignés sur des jours entiers : on remplace leurs
 * bornes par celles du jour, en gardant les autres critères.
 */
export function useDayTotals(filter: SaleFilter, days: string[]) {
  const ctx = useCore();
  const { actor } = useSignedIn();
  return useQuery({
    queryKey: salesKeys.dayTotals(filter, days),
    queryFn: async () => {
      const entries = await Promise.all(
        days.map(async (day) => {
          const p = resolvePeriod(ctx.clock, { from: day, to: day });
          return [day, await countSales(ctx, actor, { ...filter, from: p.fromUtc, to: p.toUtc })] as const;
        }),
      );
      return new Map(entries);
    },
    enabled: days.length > 0,
    placeholderData: keepPreviousData,
  });
}

export function useSale(id: string | undefined) {
  const ctx = useCore();
  const { actor } = useSignedIn();
  return useQuery({ queryKey: salesKeys.detail(id ?? ''), queryFn: () => getSale(ctx, actor, id!), enabled: !!id });
}

/** Après une vente, une correction ou une annulation : historique, tableau de bord, stock et alertes. */
export const refreshSales = (client: QueryClient) =>
  Promise.all([
    client.invalidateQueries({ queryKey: salesKeys.all }),
    client.invalidateQueries({ queryKey: ['dashboard'] }),
    client.invalidateQueries({ queryKey: catalogKeys.items }),
    // Une vente peut faire passer un produit en stock bas (nouvelle alerte) ou changer ses mouvements.
    client.invalidateQueries({ queryKey: ['alerts'] }),
    client.invalidateQueries({ queryKey: ['stock-movements'] }),
  ]);
