/**
 * Génération des couleurs de l'interface à partir de la couleur d'accentuation choisie.
 * Règles : docs/design/couleurs.md.
 *
 * - Neutres : schéma Material 3 « Fidelity » (gris chauds légèrement teintés par la couleur choisie).
 * - Action : on garde la TEINTE choisie, mais on fonce (mode clair) ou éclaircit (mode sombre)
 *   juste ce qu'il faut pour respecter les contrastes : bouton ≥ 3:1 sur le fond, les cartes et
 *   la carte héros ; texte du bouton ≥ 4,5:1 ; liens ≥ 4,5:1.
 * - Statuts : teintes fixes (rouge, ambre, vert, bleu), indépendantes de la couleur choisie.
 */
import { argbFromHex, Hct, hexFromArgb, MaterialDynamicColors, SchemeFidelity, TonalPalette, type DynamicColor, type DynamicScheme } from '@material/material-color-utilities';

import { BRAND_COLOR } from './presets';
import type { AppTheme, ColorMode, ThemeColors } from './types';

// ---------------------------------------------------------------------------
// Contraste (WCAG 2.x)
// ---------------------------------------------------------------------------

function luminance(color: string): number {
  const channel = (i: number) => {
    const v = parseInt(color.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
}

export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

const INK_DARK = '#1E1B19';
const INK_LIGHT = '#FFFFFF';

/** Texte le plus lisible (blanc ou presque noir) sur un fond. */
function readableOn(background: string): string {
  return contrast(INK_LIGHT, background) >= contrast(INK_DARK, background) ? INK_LIGHT : INK_DARK;
}

const bestTextContrast = (background: string) => contrast(readableOn(background), background);

// ---------------------------------------------------------------------------
// Outils de teinte (HCT : teinte, chroma, ton — l'espace de couleur de Material 3)
// ---------------------------------------------------------------------------

const toHex = (argb: number) => hexFromArgb(argb).toUpperCase();
const hexOf = (scheme: DynamicScheme, color: DynamicColor) => toHex(color.getArgb(scheme));

/**
 * Cherche, en gardant la teinte et la saturation, le premier ton qui satisfait `ok`,
 * en partant du ton de départ et en allant vers le plus foncé (-1) ou le plus clair (+1).
 */
function searchTone(seed: Hct, startTone: number, direction: -1 | 1, ok: (hex: string) => boolean): string {
  for (let tone = Math.round(startTone); tone >= 0 && tone <= 100; tone += direction) {
    const candidate = toHex(Hct.from(seed.hue, seed.chroma, tone).toInt());
    if (ok(candidate)) return candidate;
  }
  return direction < 0 ? '#000000' : '#FFFFFF';
}

const tone = (hue: number, chroma: number, t: number) => toHex(TonalPalette.fromHueAndChroma(hue, chroma).tone(t));

/** Couleurs d'un statut, à partir d'une teinte fixe. */
function status(hue: number, chroma: number, isDark: boolean) {
  const main = tone(hue, chroma, isDark ? 80 : 40);
  return {
    main,
    onMain: readableOn(main),
    container: tone(hue, chroma, isDark ? 30 : 90),
    onContainer: tone(hue, chroma, isDark ? 90 : 30),
  };
}

// ---------------------------------------------------------------------------
// Thème
// ---------------------------------------------------------------------------

export function buildTheme(accentHex: string, mode: ColorMode): AppTheme {
  const isDark = mode === 'dark';
  const accent = accentHex.toUpperCase();
  const seed = Hct.fromInt(argbFromHex(accent));
  const scheme = new SchemeFidelity(seed, isDark, 0);
  const D = MaterialDynamicColors;

  // Neutres
  const background = hexOf(scheme, D.surface);
  const card = hexOf(scheme, isDark ? D.surfaceContainer : D.surfaceContainerLowest);
  const onSurface = hexOf(scheme, D.onSurface);
  const darkHero = hexOf(scheme, D.inverseSurface);
  const lightHero = hexOf(scheme, D.surfaceContainerHighest);
  const darkModeHero = hexOf(scheme, D.surfaceContainerHighest);

  // Action : visible sur le fond et les cartes (et la carte héros en mode sombre), texte lisible dessus.
  const visibleOn = (hex: string, surfaces: string[]) => surfaces.every((s) => contrast(hex, s) >= 3) && bestTextContrast(hex) >= 4.5;
  const direction = isDark ? 1 : -1;
  const exactIfOk = (ok: (hex: string) => boolean) => (ok(accent) ? accent : searchTone(seed, seed.tone, direction, ok));

  let hero: string;
  let action: string;
  if (isDark) {
    hero = darkModeHero;
    action = exactIfOk((h) => visibleOn(h, [background, card, hero]));
  } else {
    action = exactIfOk((h) => visibleOn(h, [background, card]));
    // Carte héros sombre, sauf si le bouton s'y confondrait (couleurs foncées) : carte héros claire.
    if (contrast(action, darkHero) >= 3) {
      hero = darkHero;
    } else {
      hero = lightHero;
      if (!visibleOn(action, [background, card, hero])) action = searchTone(seed, seed.tone, -1, (h) => visibleOn(h, [background, card, hero]));
    }
  }
  const onHero = readableOn(hero);
  const heroIsDark = onHero === INK_LIGHT;

  // Texte d'action (liens, icônes actives) : ≥ 4,5:1 sur le fond et les cartes.
  const inkOk = (h: string) => contrast(h, background) >= 4.5 && contrast(h, card) >= 4.5;
  const actionInk = inkOk(accent) ? accent : searchTone(seed, seed.tone, direction, inkOk);

  // Fond doux d'action (sélection, bouton tonal). Un minimum de saturation pour rester teinté.
  const containerChroma = Math.max(seed.chroma, 16);
  const actionContainer = tone(seed.hue, containerChroma, isDark ? 30 : 90);
  const onActionContainer = tone(seed.hue, containerChroma, isDark ? 90 : 20);

  // Bouton sur la carte héros.
  const actionOnHero = heroIsDark
    ? searchTone(seed, Math.max(seed.tone, 60), 1, (h) => contrast(h, hero) >= 3 && bestTextContrast(h) >= 4.5)
    : action;

  const danger = status(25, 84, isDark);
  const warning = status(75, 64, isDark);
  const success = status(145, 48, isDark);
  const info = status(255, 48, isDark);
  const brandSeed = Hct.fromInt(argbFromHex(BRAND_COLOR));

  const colors: ThemeColors = {
    background,
    card,
    field: isDark ? hexOf(scheme, D.surfaceContainerHigh) : hexOf(scheme, D.surfaceContainerLowest),
    surfaceLow: hexOf(scheme, D.surfaceContainerLow),
    surface: hexOf(scheme, D.surfaceContainer),
    surfaceHigh: hexOf(scheme, D.surfaceContainerHigh),
    surfaceHighest: hexOf(scheme, D.surfaceContainerHighest),
    onSurface,
    onSurfaceVariant: hexOf(scheme, D.onSurfaceVariant),
    outline: hexOf(scheme, D.outline),
    outlineVariant: hexOf(scheme, D.outlineVariant),

    action,
    onAction: readableOn(action),
    actionInk,
    actionContainer,
    onActionContainer,
    actionOnHero,
    onActionOnHero: readableOn(actionOnHero),

    hero,
    onHero,
    // Carte héros sombre sur fond clair : textes « inversés ». En mode sombre, la carte héros est une
    // surface plus claire que le fond : textes normaux du mode sombre.
    onHeroVariant: heroIsDark && !isDark ? hexOf(scheme, D.inverseOnSurface) : hexOf(scheme, D.onSurfaceVariant),
    heroTrack: mix(hero, onHero, 0.22),

    danger: danger.main,
    onDanger: danger.onMain,
    dangerContainer: danger.container,
    onDangerContainer: danger.onContainer,
    warning: warning.main,
    onWarning: warning.onMain,
    warningContainer: warning.container,
    onWarningContainer: warning.onContainer,
    success: success.main,
    onSuccess: success.onMain,
    successContainer: success.container,
    onSuccessContainer: success.onContainer,
    info: info.main,
    onInfo: info.onMain,
    infoContainer: info.container,
    onInfoContainer: info.onContainer,

    brand: isDark ? tone(brandSeed.hue, brandSeed.chroma, 80) : BRAND_COLOR,
  };

  return { mode, accentHex: accent, accentAdjusted: action !== accent, colors };
}

/** Mélange deux couleurs #RRGGBB (`amount` = part de `b`). */
function mix(a: string, b: string, amount: number): string {
  const ch = (c: string, i: number) => parseInt(c.slice(i, i + 2), 16);
  const out = [1, 3, 5].map((i) => Math.round(ch(a, i) * (1 - amount) + ch(b, i) * amount).toString(16).padStart(2, '0'));
  return `#${out.join('')}`.toUpperCase();
}
