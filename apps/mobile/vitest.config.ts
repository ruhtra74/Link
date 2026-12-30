import { defineConfig } from 'vitest/config';

// Tests unitaires des utilitaires purs de l'application (sans React Native).
export default defineConfig({
  test: {
    include: ['src/**/*.test.ts'],
    environment: 'node',
    // @material/material-color-utilities importe un fichier sans extension (« ./dynamic_color »),
    // refusé par Node en ESM strict : on laisse Vite le transformer (Metro, lui, l'accepte).
    server: { deps: { inline: ['@material/material-color-utilities'] } },
  },
});
