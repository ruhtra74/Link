/** Modèles de rafale de l'utilisateur connecté (réglages locaux à ce téléphone). */
import { countBurstTemplates, getBurstTemplate, listBurstTemplates, type Item } from '@link/core';
import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';

import { useCore } from '../providers/CoreProvider';
import { useSignedIn } from '../providers/SessionProvider';
import { useItems } from './catalog';
import { usePaged } from './paging';

export const burstKeys = {
  all: ['burst-templates'] as const,
  detail: (id: string) => ['burst-templates', id] as const,
};

export function usePagedBurstTemplates() {
  const ctx = useCore();
  const { actor } = useSignedIn();
  return usePaged({
    key: [...burstKeys.all, 'paged'],
    list: (limit, offset) => listBurstTemplates(ctx, actor, { limit, offset }),
    count: () => countBurstTemplates(ctx, actor),
  });
}

export function useBurstTemplate(id: string | undefined) {
  const ctx = useCore();
  const { actor } = useSignedIn();
  return useQuery({ queryKey: burstKeys.detail(id ?? ''), queryFn: () => getBurstTemplate(ctx, actor, id!), enabled: !!id });
}

/** Tout le catalogue (archivés compris) indexé par identifiant, pour afficher les modèles. */
export function useItemIndex() {
  const items = useItems({ includeArchived: true });
  const index = useMemo(() => new Map<string, Item>((items.data ?? []).map((i) => [i.id, i])), [items.data]);
  return { ...items, index };
}
