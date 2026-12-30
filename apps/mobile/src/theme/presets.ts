/**
 * Couleurs d'accentuation proposées dans Paramètres (maquette : Orange, Caramel, Atelier Noir, Ambre),
 * et la grille de couleurs pour « Couleur personnalisée ».
 */
export interface AccentPreset {
  id: 'orange' | 'caramel' | 'noir' | 'ambre';
  label: string;
  hex: string;
}

export const ACCENT_PRESETS: readonly AccentPreset[] = [
  { id: 'orange', label: 'Orange', hex: '#FC6018' },
  { id: 'caramel', label: 'Caramel', hex: '#8B3A0F' },
  { id: 'noir', label: 'Atelier Noir', hex: '#33302D' },
  { id: 'ambre', label: 'Ambre', hex: '#8A3C00' },
];

/** Couleur d'accentuation par défaut, avant que le boss en choisisse une. */
export const DEFAULT_ACCENT = ACCENT_PRESETS[0]!.hex;

/** Couleur de la marque LINK (logo), fixe. */
export const BRAND_COLOR = '#8B3A0F';

/** Grille de la couleur personnalisée : des teintes variées, assez soutenues pour un bouton. */
export const CUSTOM_ACCENT_GRID: readonly string[] = [
  '#B3261E', '#D81B60', '#8E24AA', '#5E35B1',
  '#3949AB', '#1E88E5', '#039BE5', '#00897B',
  '#43A047', '#7CB342', '#C0CA33', '#F9A825',
  '#FB8C00', '#F4511E', '#6D4C41', '#546E7A',
  '#2E7D32', '#00695C', '#283593', '#4A148C',
];

export const isHexColor = (value: string) => /^#[0-9a-fA-F]{6}$/.test(value);
