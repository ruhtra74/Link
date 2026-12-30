/**
 * Jetons de design repris de la maquette (docs/maquettes, « Warm Connected Flow » / DESIGN.md) :
 * typographie Plus Jakarta Sans, espacements sur une base de 4 px, arrondis.
 */
import type { TextStyle } from 'react-native';

/** Noms des fichiers de police chargés au démarrage (une famille par graisse). */
export const FONT = {
  regular: 'PlusJakartaSans_400Regular',
  medium: 'PlusJakartaSans_500Medium',
  semibold: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
  extrabold: 'PlusJakartaSans_800ExtraBold',
} as const;

const t = (fontFamily: string, fontSize: number, lineHeight: number, letterSpacing = 0): TextStyle => ({
  fontFamily,
  fontSize,
  lineHeight,
  letterSpacing,
});

/** Échelle typographique de la maquette. */
export const TYPOGRAPHY = {
  display: t(FONT.extrabold, 36, 44, -0.5),
  headlineLg: t(FONT.bold, 26, 34, -0.3),
  headlineMd: t(FONT.bold, 22, 28),
  headlineSm: t(FONT.semibold, 18, 24),
  titleMd: t(FONT.semibold, 16, 22),
  bodyLg: t(FONT.regular, 16, 24),
  bodyMd: t(FONT.regular, 14, 20),
  bodySm: t(FONT.regular, 12, 16),
  labelLg: t(FONT.semibold, 14, 18),
  labelMd: t(FONT.semibold, 12, 16),
  labelSm: t(FONT.medium, 11, 14, 0.2),
  /** Petites capitales d'en-tête de section (« CONFIGURATION & PRÉFÉRENCES »). */
  overline: t(FONT.bold, 11, 14, 1),
} satisfies Record<string, TextStyle>;

export type TypographyVariant = keyof typeof TYPOGRAPHY;

/** Espacements (px). */
export const SPACE = {
  '2xs': 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 24,
  xl: 32,
  '2xl': 40,
} as const;

/** Arrondis (px). */
export const RADIUS = {
  sm: 4,
  md: 8,
  /** Champs de saisie. */
  input: 12,
  lg: 16,
  xl: 24,
  full: 9999,
} as const;

/** Hauteur minimale d'une zone touchable (accessibilité). */
export const TOUCH_MIN = 44;
