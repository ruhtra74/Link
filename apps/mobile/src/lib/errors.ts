/**
 * Message à afficher pour une erreur. Les erreurs métier (@link/core) portent déjà un message
 * en français et, pour les erreurs de saisie, le champ concerné.
 */
import { isDomainError } from '@link/core';

export interface DisplayError {
  message: string;
  /** Champ du formulaire concerné, s'il y en a un. */
  field?: string;
}

export function toDisplayError(error: unknown): DisplayError {
  if (isDomainError(error)) {
    const field = typeof error.details?.field === 'string' ? error.details.field : undefined;
    return { message: error.message, field };
  }
  if (__DEV__) console.error(error);
  return { message: 'Une erreur inattendue est survenue. Réessayez ; si le problème continue, redémarrez l’application.' };
}
