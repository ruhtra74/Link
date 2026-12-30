/**
 * Thème de l'application : couleur d'accentuation (réglage de l'entreprise) et mode d'affichage
 * (réglage de ce téléphone : clair, sombre ou automatique selon le système).
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';

import { KEYS, readSecure, writeSecure } from '../platform/secure-storage';
import { buildTheme } from './palette';
import { DEFAULT_ACCENT, isHexColor } from './presets';
import type { AppTheme, DisplayMode } from './types';

interface ThemeContextValue {
  theme: AppTheme;
  displayMode: DisplayMode;
  setDisplayMode(mode: DisplayMode): void;
  /** Change la couleur d'accentuation affichée (aperçu immédiat ; l'enregistrement est fait par l'entreprise). */
  setAccent(hex: string): void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children, accent }: { children: ReactNode; accent?: string | null }) {
  const system = useColorScheme();
  const [displayMode, setDisplayModeState] = useState<DisplayMode>('auto');
  const [accentHex, setAccentHex] = useState(accent && isHexColor(accent) ? accent : DEFAULT_ACCENT);

  // Préférence d'affichage propre au téléphone.
  useEffect(() => {
    readSecure(KEYS.displayMode)
      .then((stored) => {
        if (stored === 'light' || stored === 'dark' || stored === 'auto') setDisplayModeState(stored);
      })
      .catch(() => undefined);
  }, []);

  // Couleur de l'entreprise, dès qu'elle est connue.
  useEffect(() => {
    if (accent && isHexColor(accent)) setAccentHex(accent);
  }, [accent]);

  const setDisplayMode = useCallback((mode: DisplayMode) => {
    setDisplayModeState(mode);
    writeSecure(KEYS.displayMode, mode).catch(() => undefined);
  }, []);

  const setAccent = useCallback((hex: string) => {
    if (isHexColor(hex)) setAccentHex(hex.toUpperCase());
  }, []);

  const mode = displayMode === 'auto' ? (system === 'dark' ? 'dark' : 'light') : displayMode;
  const theme = useMemo(() => buildTheme(accentHex, mode), [accentHex, mode]);
  const value = useMemo(() => ({ theme, displayMode, setDisplayMode, setAccent }), [theme, displayMode, setDisplayMode, setAccent]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const value = useContext(ThemeContext);
  if (!value) throw new Error('useTheme doit être utilisé dans <ThemeProvider>.');
  return value;
}

/** Raccourci : les couleurs du thème courant. */
export const useColors = () => useTheme().theme.colors;
