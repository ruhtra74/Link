/**
 * Les règles de docs/design/couleurs.md, vérifiées pour chaque couleur proposée
 * (4 préréglages + 20 couleurs personnalisées), en mode clair et en mode sombre.
 */
import { describe, expect, it } from 'vitest';

import { argbFromHex, Hct } from '@material/material-color-utilities';
import { buildTheme, contrast } from './palette';
import { ACCENT_PRESETS, CUSTOM_ACCENT_GRID } from './presets';

const ALL_ACCENTS = [...ACCENT_PRESETS.map((p) => p.hex), ...CUSTOM_ACCENT_GRID];
const MODES = ['light', 'dark'] as const;

describe('format', () => {
  it.each(MODES)('mode %s : toutes les couleurs sont au format #RRGGBB', (mode) => {
    for (const value of Object.values(buildTheme('#FC6018', mode).colors)) expect(value).toMatch(/^#[0-9A-F]{6}$/);
  });

  it('mode clair : fond clair ; mode sombre : fond sombre', () => {
    expect(contrast(buildTheme('#FC6018', 'light').colors.background, '#000000')).toBeGreaterThan(15);
    expect(contrast(buildTheme('#FC6018', 'dark').colors.background, '#FFFFFF')).toBeGreaterThan(12);
  });
});

describe('ajustement de la couleur choisie', () => {
  it('garde la couleur exacte quand elle est déjà lisible', () => {
    expect(buildTheme('#8B3A0F', 'light')).toMatchObject({ accentAdjusted: false, colors: { action: '#8B3A0F' } });
    expect(buildTheme('#FC6018', 'dark')).toMatchObject({ accentAdjusted: false, colors: { action: '#FC6018' } });
  });

  it('ajuste une couleur foncée en mode sombre et une couleur claire en mode clair, en gardant la teinte', () => {
    const noirDark = buildTheme('#33302D', 'dark');
    expect(noirDark.accentAdjusted).toBe(true);
    expect(contrast(noirDark.colors.action, noirDark.colors.background)).toBeGreaterThanOrEqual(3);
    const jauneLight = buildTheme('#F9A825', 'light');
    expect(jauneLight.accentAdjusted).toBe(true);
    expect(contrast(jauneLight.colors.action, jauneLight.colors.background)).toBeGreaterThanOrEqual(3);
  });
});

describe.each(MODES)('règles en mode %s, pour chaque couleur proposée', (mode) => {
  it.each(ALL_ACCENTS)('%s', (accent) => {
    const c = buildTheme(accent, mode).colors;

    // Neutres : texte lisible partout.
    for (const surface of [c.background, c.card, c.surfaceLow]) {
      expect(contrast(c.onSurface, surface)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(c.onSurfaceVariant, surface)).toBeGreaterThanOrEqual(4.5);
    }
    // Contour des champs : repérable (≥ 3:1).
    expect(contrast(c.outline, c.card)).toBeGreaterThanOrEqual(3);

    // Action : le bouton se voit sur le fond, les cartes et la carte héros ; son texte se lit.
    for (const surface of [c.background, c.card, c.hero]) expect(contrast(c.action, surface)).toBeGreaterThanOrEqual(3);
    expect(contrast(c.onAction, c.action)).toBeGreaterThanOrEqual(4.5);
    // Liens et icônes d'action.
    for (const surface of [c.background, c.card]) expect(contrast(c.actionInk, surface)).toBeGreaterThanOrEqual(4.5);
    // Bouton tonal et élément sélectionné : texte lisible.
    expect(contrast(c.onActionContainer, c.actionContainer)).toBeGreaterThanOrEqual(4.5);
    // Bouton sur la carte héros.
    expect(contrast(c.actionOnHero, c.hero)).toBeGreaterThanOrEqual(3);
    expect(contrast(c.onActionOnHero, c.actionOnHero)).toBeGreaterThanOrEqual(4.5);

    // Carte héros : texte lisible.
    expect(contrast(c.onHero, c.hero)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(c.onHeroVariant, c.hero)).toBeGreaterThanOrEqual(4.5);
  });
});

describe.each(MODES)('statuts en mode %s', (mode) => {
  const c = buildTheme('#FC6018', mode).colors;

  it('conserve des teintes distinctes entre les rôles de statut', () => {
    const hues = (['danger', 'warning', 'success', 'info'] as const).map((tone) => Hct.fromInt(argbFromHex(c[tone])).hue);
    for (let i = 0; i < hues.length; i++) {
      for (let j = i + 1; j < hues.length; j++) {
        const distance = Math.abs(hues[i]! - hues[j]!);
        expect(Math.min(distance, 360 - distance)).toBeGreaterThanOrEqual(40);
      }
    }
  });

  it.each(['danger', 'warning', 'success', 'info'] as const)('%s : lisible en plein et en fond doux', (tone) => {
    const on = `on${tone.charAt(0).toUpperCase()}${tone.slice(1)}` as const;
    expect(contrast(c[`${on}` as keyof typeof c], c[tone])).toBeGreaterThanOrEqual(4.5);
    expect(contrast(c[`${on}Container` as keyof typeof c], c[`${tone}Container` as keyof typeof c])).toBeGreaterThanOrEqual(4.5);
    // Texte de statut posé directement sur une carte.
    expect(contrast(c[tone], c.card)).toBeGreaterThanOrEqual(4.5);
  });

  it('les statuts ne dépendent pas de la couleur choisie', () => {
    const other = buildTheme('#283593', mode).colors;
    expect([other.danger, other.warning, other.success, other.info]).toEqual([c.danger, c.warning, c.success, c.info]);
  });
});
