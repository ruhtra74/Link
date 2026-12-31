/**
 * Listes par pages (« Précédente · Page n sur N · Suivante ») : la base ne renvoie que la page
 * affichée (LIMIT / OFFSET), plus un décompte pour le nombre de pages. Une page n'est lue
 * qu'au moment où on l'ouvre ; une page déjà vue s'affiche aussitôt, puis se met à jour.
 */
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import type { ScrollViewInstance } from 'react-native';

export const PAGE_SIZE = 10;

export interface PagedOptions<T> {
  /** Clé de la liste (filtres compris) : un changement ramène à la page 1. Doit commencer par la clé invalidée après une modification. */
  key: readonly unknown[];
  list: (limit: number, offset: number) => Promise<T[]>;
  count: () => Promise<number>;
  enabled?: boolean;
}

export function usePaged<T>({ key, list, count, enabled = true }: PagedOptions<T>) {
  const keyText = JSON.stringify(key);
  const [state, setState] = useState({ key: keyText, page: 0 });
  const page = state.key === keyText ? state.page : 0;
  // Défilement de l'écran : retour en haut à chaque changement de page.
  const scrollRef = useRef<ScrollViewInstance>(null);

  const rows = useQuery({
    queryKey: [...key, 'page', page],
    queryFn: () => list(PAGE_SIZE, page * PAGE_SIZE),
    placeholderData: keepPreviousData,
    enabled,
  });
  const total = useQuery({ queryKey: [...key, 'count'], queryFn: count, placeholderData: keepPreviousData, enabled });
  const pageCount = Math.max(1, Math.ceil((total.data ?? 0) / PAGE_SIZE));

  // Moins de pages qu'avant (élément supprimé, archivé…) : rester sur une page qui existe.
  useEffect(() => {
    if (total.data != null && page > pageCount - 1) setState({ key: keyText, page: pageCount - 1 });
  }, [total.data, page, pageCount, keyText]);

  const goTo = (next: number) => {
    setState({ key: keyText, page: next });
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  };

  return { rows, total, page, pageCount, goTo, scrollRef };
}

export type Paged<T> = ReturnType<typeof usePaged<T>>;
