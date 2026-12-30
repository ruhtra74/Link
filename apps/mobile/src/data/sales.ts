/**
 * Lectures des ventes : historique paginé (« Voir plus »), détail d'une vente, et
 * invalidations après une saisie, une correction ou une annulation.
 */
import { getSale, listSales, type SaleFilter } from '@link/core';
import { keepPreviousData, useInfiniteQuery, useQuery, type QueryClient } from '@tanstack/react-query';

import { useCore } from '../providers/CoreProvider';
import { useSignedIn } from '../providers/SessionProvider';
import { catalogKeys } from './catalog';

export const salesKeys = {
  all: ['sales'] as const,
  history: (filter: SaleFilter) => ['sales', 'history', filter] as const,
  detail: (id: string) => ['sales', 'detail', id] as const,
};

export const HISTORY_PAGE_SIZE = 30;

export function useSalesHistory(filter: SaleFilter) {
  const ctx = useCore();
  const { actor } = useSignedIn();
  return useInfiniteQuery({
    queryKey: salesKeys.history(filter),
    queryFn: ({ pageParam }) => listSales(ctx, actor, { ...filter, limit: HISTORY_PAGE_SIZE, offset: pageParam }),
    initialPageParam: 0,
    getNextPageParam: (last, pages) => (last.length < HISTORY_PAGE_SIZE ? undefined : pages.length * HISTORY_PAGE_SIZE),
    // Pendant le changement de filtre, la liste précédente reste affichée.
    placeholderData: keepPreviousData,
  });
}

export function useSale(id: string | undefined) {
  const ctx = useCore();
  const { actor } = useSignedIn();
  return useQuery({ queryKey: salesKeys.detail(id ?? ''), queryFn: () => getSale(ctx, actor, id!), enabled: !!id });
}

/** Après une vente, une correction ou une annulation : historique, tableau de bord, stock des articles. */
export const refreshSales = (client: QueryClient) =>
  Promise.all([
    client.invalidateQueries({ queryKey: salesKeys.all }),
    client.invalidateQueries({ queryKey: ['dashboard'] }),
    client.invalidateQueries({ queryKey: catalogKeys.items }),
  ]);
