/** Pagination des listes (écrans « Page n sur N ») : la base ne renvoie que la page demandée. */
import type { SqlValue } from '../db/types';

export interface PageOptions {
  /** Nombre de lignes au plus ; sans limite par défaut (listes des sélecteurs). */
  limit?: number;
  offset?: number;
}

/** « LIMIT ? OFFSET ? » à ajouter en fin de requête (LIMIT -1 = sans limite pour SQLite). */
export function pageClause(page: PageOptions = {}): { sql: string; params: SqlValue[] } {
  return { sql: ' LIMIT ? OFFSET ?', params: [page.limit ?? -1, page.offset ?? 0] };
}
