/**
 * Lectures du stock et des alertes (boss), et invalidations après un mouvement.
 * Les quantités viennent des articles (`stockQuantity`, recalculé par le cœur à chaque mouvement).
 */
import { countAlerts, countItems, countStockMovements, getStockSummary, listAlerts, listItems, listStockMovements, type ItemFilter } from '@link/core';
import { useQuery, type QueryClient } from '@tanstack/react-query';

import { useCore } from '../providers/CoreProvider';
import { useSignedIn } from '../providers/SessionProvider';
import { catalogKeys } from './catalog';
import { usePaged } from './paging';

export const stockKeys = {
  movements: (itemId: string) => ['stock-movements', itemId] as const,
  allMovements: ['stock-movements'] as const,
  alerts: ['alerts'] as const,
  unreadAlerts: ['alerts', 'unread'] as const,
};


/** Mouvements d'un produit, par pages (les plus récents d'abord). */
export function usePagedStockMovements(itemId: string) {
  const ctx = useCore();
  const { actor } = useSignedIn();
  return usePaged({
    key: [...stockKeys.movements(itemId), 'paged'],
    list: (limit, offset) => listStockMovements(ctx, actor, itemId, limit, offset),
    count: () => countStockMovements(ctx, actor, itemId),
  });
}

/** Produits de l'écran Stock (suivis, à réapprovisionner ou non suivis), par pages. */
export function usePagedStockItems(filter: ItemFilter) {
  const ctx = useCore();
  const { actor } = useSignedIn();
  const full: ItemFilter = { ...filter, type: 'PRODUCT' };
  return usePaged({
    key: [...catalogKeys.items, 'stock', full],
    list: (limit, offset) => listItems(ctx, actor, { ...full, limit, offset }),
    count: () => countItems(ctx, actor, full),
  });
}

/** Valeur du stock et compteurs (calculés par la base). Clé sous « items » : à jour après chaque mouvement ou prix d'achat. */
export function useStockSummary(enabled = true) {
  const ctx = useCore();
  const { actor } = useSignedIn();
  return useQuery({ queryKey: [...catalogKeys.items, 'stock-summary'], queryFn: () => getStockSummary(ctx, actor), enabled: enabled && actor.role === 'BOSS' });
}

/** Nombre de produits dont le stock n'est pas suivi (écran Stock vide ou non). */
export function useUntrackedProductCount() {
  const ctx = useCore();
  const { actor } = useSignedIn();
  return useQuery({ queryKey: [...catalogKeys.items, 'untracked-count'], queryFn: () => countItems(ctx, actor, { type: 'PRODUCT', stockTracked: false }) });
}

/** Alertes par pages, les plus récentes d'abord (boss seulement). */
export function usePagedAlerts() {
  const ctx = useCore();
  const { actor } = useSignedIn();
  const boss = actor.role === 'BOSS';
  return usePaged({
    key: [...stockKeys.alerts, 'paged'],
    list: (limit, offset) => (boss ? listAlerts(ctx, actor, { limit, offset }) : Promise.resolve([])),
    count: () => (boss ? countAlerts(ctx, actor) : Promise.resolve(0)),
  });
}

/** Les dernières alertes non lues (Dashboard). */
export function useLatestUnreadAlerts(limit: number) {
  const ctx = useCore();
  const { actor } = useSignedIn();
  return useQuery({ queryKey: [...stockKeys.alerts, 'latest-unread', limit], queryFn: () => (actor.role === 'BOSS' ? listAlerts(ctx, actor, { unreadOnly: true, limit }) : []) });
}

/** Nombre d'alertes non lues (compteur de la cloche, Dashboard). */
export function useUnreadAlertCount() {
  const ctx = useCore();
  const { actor } = useSignedIn();
  return useQuery({ queryKey: stockKeys.unreadAlerts, queryFn: () => (actor.role === 'BOSS' ? countAlerts(ctx, actor, { unreadOnly: true }) : 0) });
}

/** Après un mouvement de stock, une activation ou un seuil : quantités, mouvements, alertes, tableau de bord. */
export const refreshStock = (client: QueryClient) =>
  Promise.all([
    client.invalidateQueries({ queryKey: catalogKeys.items }),
    client.invalidateQueries({ queryKey: stockKeys.allMovements }),
    client.invalidateQueries({ queryKey: stockKeys.alerts }),
    client.invalidateQueries({ queryKey: ['dashboard'] }),
  ]);
