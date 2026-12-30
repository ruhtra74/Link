/**
 * Accès aux textes de l'interface. Français seulement pour l'instant ; l'anglais (phase 6)
 * ajoutera un second fichier de même structure et un choix de langue.
 */
import { fr } from './fr';

export const texts = fr;

/** Remplace les {{variables}} d'un texte : fill(texts.dashboard.hello, { name: 'Awa' }). */
export function fill(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key: string) => String(vars[key] ?? ''));
}
