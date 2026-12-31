/**
 * Affiche une liste par pages (voir `usePaged`) : squelette au premier chargement, erreur avec
 * « Réessayer », message si la liste est vide, puis la page et « Précédente / Suivante ».
 * Pendant le chargement d'une autre page, la page précédente reste affichée (estompée).
 */
import type { ReactNode } from 'react';
import { View } from 'react-native';

import type { Paged } from '../data/paging';
import { SPACE } from '../theme/tokens';
import { ErrorState, ListSkeleton } from './loading';
import { Pager } from './Pager';

export function PagedList<T>({ paged, empty, loading, children }: { paged: Paged<T>; empty: ReactNode; loading?: ReactNode; children: (rows: T[]) => ReactNode }) {
  const { rows } = paged;
  if (rows.isPending) return <>{loading ?? <ListSkeleton />}</>;
  if (rows.isError) return <ErrorState error={rows.error} onRetry={() => void rows.refetch()} />;
  if (rows.data.length === 0) return <>{empty}</>;
  return (
    <View style={{ gap: SPACE.md, opacity: rows.isPlaceholderData ? 0.6 : 1 }}>
      {children(rows.data)}
      <Pager page={paged.page} pageCount={paged.pageCount} onChange={paged.goTo} />
    </View>
  );
}
