/**
 * Salutation d'accueil, pour un peu de bonne humeur : tirée au hasard parmi celles qui
 * conviennent au moment de la journée, selon l'heure du téléphone.
 */
import { texts } from '../i18n';

export type DayPart = keyof typeof texts.greetings;

/** Matin 5 h–12 h · midi 12 h–14 h · après-midi 14 h–18 h · soir 18 h–22 h · nuit 22 h–5 h. */
export function dayPart(hour: number): DayPart {
  if (hour >= 5 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 14) return 'noon';
  if (hour >= 14 && hour < 18) return 'afternoon';
  if (hour >= 18 && hour < 22) return 'evening';
  return 'night';
}

/** Un modèle de salutation (avec {{name}}) pour ce moment ; `random` renvoie un nombre dans [0, 1[. */
export function pickGreeting(part: DayPart, random: () => number = Math.random): string {
  const options = texts.greetings[part];
  return options[Math.min(options.length - 1, Math.floor(random() * options.length))]!;
}
