/**
 * Lectures du catalogue (articles, catégories, modes de paiement, clients) et invalidations
 * après une modification.
 */
import {
  countCategories,
  countCustomers,
  countItems,
  countPaymentMethods,
  getCustomer,
  getItem,
  getPurchasePrices,
  listCategories,
  listItems,
  listPaymentMethods,
  searchCustomers,
  type ItemFilter,
} from '@link/core';
import { keepPreviousData, useQuery, type QueryClient } from '@tanstack/react-query';

import { useCore } from '../providers/CoreProvider';
import { useSignedIn } from '../providers/SessionProvider';
import { usePaged } from './paging';

export const catalogKeys = {
  items: ['items'] as const,
  itemList: (filter: ItemFilter) => ['items', 'list', filter] as const,
  item: (id: string) => ['items', 'detail', id] as const,
  purchasePrices: ['purchase-prices'] as const,
  categories: ['categories'] as const,
  paymentMethods: ['payment-methods'] as const,
  customers: ['customers'] as const,
};

export function useItems(filter: ItemFilter) {
  const ctx = useCore();
  const { actor } = useSignedIn();
  // Pendant la frappe d'une recherche, la liste précédente reste affichée.
  return useQuery({ queryKey: catalogKeys.itemList(filter), queryFn: () => listItems(ctx, actor, filter), placeholderData: keepPreviousData });
}

export function useItem(id: string | undefined) {
  const ctx = useCore();
  const { actor } = useSignedIn();
  return useQuery({ queryKey: catalogKeys.item(id ?? ''), queryFn: () => getItem(ctx, actor, id!), enabled: !!id });
}

/** Prix d'achat par article (boss seulement). */
export function usePurchasePrices() {
  const ctx = useCore();
  const { actor } = useSignedIn();
  return useQuery({ queryKey: catalogKeys.purchasePrices, queryFn: () => getPurchasePrices(ctx, actor), enabled: actor.role === 'BOSS' });
}

/** Catégories ; `includeInactive` pour la gestion. */
export function useCategories(includeInactive = false) {
  const ctx = useCore();
  const { actor } = useSignedIn();
  return useQuery({ queryKey: [...catalogKeys.categories, { includeInactive }], queryFn: () => listCategories(ctx, actor, { includeInactive }) });
}

export function usePaymentMethods(includeInactive = false) {
  const ctx = useCore();
  const { actor } = useSignedIn();
  return useQuery({ queryKey: [...catalogKeys.paymentMethods, { includeInactive }], queryFn: () => listPaymentMethods(ctx, actor, { includeInactive }) });
}

export function useCustomers(query: string) {
  const ctx = useCore();
  const { actor } = useSignedIn();
  return useQuery({
    queryKey: [...catalogKeys.customers, query.trim()],
    queryFn: () => searchCustomers(ctx, actor, query, 200),
    placeholderData: keepPreviousData,
  });
}

export function useCustomer(id: string | undefined) {
  const ctx = useCore();
  const { actor } = useSignedIn();
  return useQuery({ queryKey: [...catalogKeys.customers, 'detail', id ?? ''], queryFn: () => getCustomer(ctx, actor, id!), enabled: !!id });
}

// ---------------------------------------------------------------------------
// Listes par pages (écrans de gestion)
// ---------------------------------------------------------------------------

export function usePagedItems(filter: ItemFilter) {
  const ctx = useCore();
  const { actor } = useSignedIn();
  return usePaged({
    key: [...catalogKeys.items, 'paged', filter],
    list: (limit, offset) => listItems(ctx, actor, { ...filter, limit, offset }),
    count: () => countItems(ctx, actor, filter),
  });
}

export function usePagedCategories(includeInactive: boolean) {
  const ctx = useCore();
  const { actor } = useSignedIn();
  return usePaged({
    key: [...catalogKeys.categories, 'paged', { includeInactive }],
    list: (limit, offset) => listCategories(ctx, actor, { includeInactive, limit, offset }),
    count: () => countCategories(ctx, actor, { includeInactive }),
  });
}

export function usePagedPaymentMethods(includeInactive: boolean) {
  const ctx = useCore();
  const { actor } = useSignedIn();
  return usePaged({
    key: [...catalogKeys.paymentMethods, 'paged', { includeInactive }],
    list: (limit, offset) => listPaymentMethods(ctx, actor, { includeInactive, limit, offset }),
    count: () => countPaymentMethods(ctx, actor, { includeInactive }),
  });
}

export function usePagedCustomers(query: string) {
  const ctx = useCore();
  const { actor } = useSignedIn();
  const q = query.trim();
  return usePaged({
    key: [...catalogKeys.customers, 'paged', q],
    list: (limit, offset) => searchCustomers(ctx, actor, q, limit, offset),
    count: () => countCustomers(ctx, actor, q),
  });
}

/** Après la création ou la modification d'un article. */
export const refreshItems = (client: QueryClient) =>
  Promise.all([client.invalidateQueries({ queryKey: catalogKeys.items }), client.invalidateQueries({ queryKey: catalogKeys.purchasePrices })]);
