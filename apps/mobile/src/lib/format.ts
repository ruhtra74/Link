/**
 * Formatage des montants et des dates, en français.
 * Écrit à la main plutôt qu'avec Intl : la prise en charge d'Intl par Hermes (le moteur JS
 * de l'app) varie selon les appareils, et le résultat doit être identique partout.
 */

/** Espace fine insécable : séparateur des milliers en français (« 14 850 »). */
const THIN_NBSP = ' ';
/** Espace insécable : entre le nombre et l'unité (« 14 850 FCFA »). */
const NBSP = ' ';

/** 14850 → « 14 850 ». Entiers uniquement (FCFA). */
export function formatNumber(value: number): string {
  const rounded = Math.round(value);
  const digits = Math.abs(rounded).toString().replace(/\B(?=(\d{3})+(?!\d))/g, THIN_NBSP);
  return rounded < 0 ? `−${digits}` : digits;
}

/** 14850 → « 14 850 FCFA ». */
export function formatFCFA(value: number): string {
  return `${formatNumber(value)}${NBSP}FCFA`;
}

/** Montant signé, pour l'activité récente : « +185 FCFA », « −1 400 FCFA ». */
export function formatSignedFCFA(value: number): string {
  return value > 0 ? `+${formatFCFA(value)}` : formatFCFA(value);
}

/** 57.3 → « 57 % » ; 66.7 avec 1 décimale → « 66,7 % ». */
export function formatPercent(value: number, decimals = 0): string {
  const factor = 10 ** decimals;
  const rounded = Math.round(value * factor) / factor;
  const text = Math.abs(rounded).toFixed(decimals).replace('.', ',');
  return `${rounded < 0 ? '−' : ''}${text}${NBSP}%`;
}

const MONTHS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
const pad = (n: number) => n.toString().padStart(2, '0');

/** Date locale de l'appareil : « 5 janv. 2026 ». */
export function formatDate(iso: string): string {
  const d = new Date(iso);
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

/** Heure locale : « 14:30 ». */
export function formatTime(iso: string): string {
  const d = new Date(iso);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** « il y a 5 min », « il y a 2 h », « hier », sinon la date. */
export function formatRelative(iso: string, nowMs: number): string {
  const diff = Math.max(0, nowMs - Date.parse(iso));
  const minutes = Math.floor(diff / 60_000);
  if (minutes < 1) return "à l'instant";
  if (minutes < 60) return `il y a ${minutes}${NBSP}min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `il y a ${hours}${NBSP}h`;
  if (hours < 48) return 'hier';
  return formatDate(iso);
}

/** Initiales pour un avatar : « Awa Diallo » → « AD ». */
export function initials(firstName: string, lastName = ''): string {
  return `${firstName.trim().charAt(0)}${lastName.trim().charAt(0)}`.toUpperCase() || '?';
}

/**
 * Saisie d'un montant ou d'une quantité entière : garde les chiffres seulement.
 * « 12 500 » → 12500 ; « » → null. Plafonné à 1 milliard (même limite que le cœur métier).
 */
export function parseAmount(text: string): number | null {
  const digits = text.replace(/\D/g, '').replace(/^0+(?=\d)/, '');
  if (!digits) return null;
  return Math.min(Number(digits.slice(0, 10)), 1_000_000_000);
}
