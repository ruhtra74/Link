import { describe, expect, it } from 'vitest';

import { texts } from '../i18n';
import { dayPart, pickGreeting } from './greeting';

describe("salutation selon l'heure", () => {
  it('découpe la journée en cinq moments', () => {
    expect([4, 5, 11, 12, 13, 14, 17, 18, 21, 22, 0].map(dayPart)).toEqual([
      'night', 'morning', 'morning', 'noon', 'noon', 'afternoon', 'afternoon', 'evening', 'evening', 'night', 'night',
    ]);
  });

  it('tire une salutation du bon moment, contenant le prénom', () => {
    expect(pickGreeting('night', () => 0)).toBe(texts.greetings.night[0]);
    expect(pickGreeting('night', () => 0.9999)).toBe(texts.greetings.night.at(-1));
    for (const options of Object.values(texts.greetings)) for (const g of options) expect(g).toContain('{{name}}');
  });

  it("ne souhaite pas « bonsoir » le matin ni « bonjour » la nuit", () => {
    expect(texts.greetings.morning.some((g) => g.startsWith('Bonsoir'))).toBe(false);
    expect(texts.greetings.night.some((g) => g.startsWith('Bonjour'))).toBe(false);
  });
});
