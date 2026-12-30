/**
 * Vérifications des formulaires, avant d'appeler le cœur métier : toutes les erreurs
 * s'affichent d'un coup, à côté des champs, avec des messages adaptés à chaque champ.
 * Les règles sont celles du cœur métier (packages/core/src/shared/validation.ts), qui reste
 * le juge final.
 */
import { PASSWORD_MIN_LENGTH } from '@link/core';

export type FieldErrors<K extends string> = Partial<Record<K, string>>;

export function required(value: string, message: string): string | null {
  return value.trim() ? null : message;
}

export function maxLength(value: string, max: number): string | null {
  return value.trim().length > max ? `${max} caractères au maximum.` : null;
}

export const LOGIN_PATTERN = /^[a-z0-9._-]{3,30}$/;

export function loginError(value: string): string | null {
  const v = value.trim().toLowerCase();
  if (!v) return 'Choisissez un identifiant.';
  return LOGIN_PATTERN.test(v) ? null : 'De 3 à 30 caractères : lettres sans accent, chiffres, point, tiret ou souligné.';
}

export function passwordError(value: string): string | null {
  if (value.length < PASSWORD_MIN_LENGTH) return `Au moins ${PASSWORD_MIN_LENGTH} caractères.`;
  if (value.length > 128) return '128 caractères au maximum.';
  return null;
}

export function confirmError(password: string, confirmation: string): string | null {
  if (!confirmation) return 'Saisissez à nouveau le mot de passe.';
  return password === confirmation ? null : 'Les deux mots de passe ne sont pas identiques.';
}

/** Identifiant proposé à partir du prénom : « Aïcha » → « aicha ». */
export function suggestLogin(firstName: string): string {
  return firstName
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9._-]/g, '')
    .slice(0, 30);
}

/** Garde uniquement les erreurs présentes ; `null` si le formulaire est valide. */
export function collectErrors<K extends string>(checks: Record<K, string | null>): FieldErrors<K> | null {
  const errors: FieldErrors<K> = {};
  for (const key of Object.keys(checks) as K[]) {
    const message = checks[key];
    if (message) errors[key] = message;
  }
  return Object.keys(errors).length > 0 ? errors : null;
}
