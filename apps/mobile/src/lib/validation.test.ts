import { describe, expect, it } from 'vitest';

import { collectErrors, confirmError, loginError, passwordError, suggestLogin } from './validation';

describe('validation des formulaires', () => {
  it("propose un identifiant valide à partir d'un prénom accentué", () => {
    expect(suggestLogin('Aïcha')).toBe('aicha');
    expect(suggestLogin('Jean Éric')).toBe('jeaneric');
    expect(loginError(suggestLogin('Aïcha'))).toBeNull();
  });

  it("refuse un identifiant trop court ou avec des caractères interdits", () => {
    expect(loginError('ab')).not.toBeNull();
    expect(loginError('awa diallo')).not.toBeNull();
    expect(loginError('Awa.Diallo')).toBeNull();
  });

  it('vérifie la longueur et la confirmation du mot de passe', () => {
    expect(passwordError('12345')).not.toBeNull();
    expect(passwordError('123456')).toBeNull();
    expect(confirmError('123456', '123457')).not.toBeNull();
    expect(confirmError('123456', '123456')).toBeNull();
  });

  it('ne garde que les erreurs présentes', () => {
    expect(collectErrors({ a: null, b: 'Erreur' })).toEqual({ b: 'Erreur' });
    expect(collectErrors({ a: null })).toBeNull();
  });
});
