/**
 * Ouvre la base et met le contexte du cœur métier à disposition de tous les écrans.
 * Pendant l'ouverture : écran d'attente ; en cas d'échec : écran d'erreur avec « Réessayer ».
 */
import type { CoreContext } from '@link/core';
import * as SplashScreen from 'expo-splash-screen';
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { texts } from '../i18n';
import { createCoreContext } from '../platform/core-context';
import { useColors } from '../theme/ThemeProvider';
import { SPACE } from '../theme/tokens';
import { AppText } from '../ui/AppText';
import { Button } from '../ui/Button';

const CoreReactContext = createContext<CoreContext | null>(null);

type State = { status: 'loading' } | { status: 'ready'; ctx: CoreContext } | { status: 'error'; error: unknown };

export function CoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>({ status: 'loading' });

  const load = useCallback(() => {
    setState({ status: 'loading' });
    createCoreContext()
      .then((ctx) => setState({ status: 'ready', ctx }))
      .catch((error: unknown) => {
        if (__DEV__) console.error(error);
        setState({ status: 'error', error });
      });
  }, []);

  useEffect(load, [load]);

  // L'écran de démarrage reste affiché jusqu'à l'ouverture de la base : pas d'écran d'attente
  // intermédiaire à chaque lancement (il ne reste visible qu'après « Réessayer »).
  useEffect(() => {
    if (state.status !== 'loading') SplashScreen.hideAsync().catch(() => undefined);
  }, [state.status]);

  if (state.status === 'ready') return <CoreReactContext.Provider value={state.ctx}>{children}</CoreReactContext.Provider>;
  return <StartupScreen failed={state.status === 'error'} onRetry={load} />;
}

function StartupScreen({ failed, onRetry }: { failed: boolean; onRetry: () => void }) {
  const c = useColors();
  return (
    <View style={[styles.center, { backgroundColor: c.background }]}>
      {failed ? (
        <>
          <AppText variant="headlineSm" align="center">
            {texts.startup.failedTitle}
          </AppText>
          <AppText variant="bodyMd" color="onSurfaceVariant" align="center">
            {texts.startup.failedDetail}
          </AppText>
          <Button label={texts.common.retry} onPress={onRetry} icon="refresh" />
        </>
      ) : (
        <>
          <ActivityIndicator size="large" color={c.actionInk} />
          <AppText variant="bodyMd" color="onSurfaceVariant">
            {texts.startup.openingDatabase}
          </AppText>
        </>
      )}
    </View>
  );
}

/** Le contexte du cœur métier (base ouverte et migrée). */
export function useCore(): CoreContext {
  const ctx = useContext(CoreReactContext);
  if (!ctx) throw new Error('useCore doit être utilisé dans <CoreProvider>.');
  return ctx;
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: SPACE.md, padding: SPACE.xl },
});
