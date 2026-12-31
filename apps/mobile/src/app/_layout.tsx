/**
 * Racine de l'application : polices, thème, accès aux données, navigation.
 */
import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
  useFonts,
} from '@expo-google-fonts/plus-jakarta-sans';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { useCompany } from '../data/queries';
import { LockScreen } from '../features/account/LockScreen';
import { CoreProvider } from '../providers/CoreProvider';
import { SessionProvider, useSession } from '../providers/SessionProvider';
import { ThemeProvider, useTheme } from '../theme/ThemeProvider';
import { DialogHost } from '../ui/dialog';

export { ErrorBoundary } from 'expo-router';

SplashScreen.preventAutoHideAsync().catch(() => undefined);

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
  });
  // Les données sont locales : pas de nouvelle tentative automatique, pas de rafraîchissement au focus.
  const [queryClient] = useState(() => new QueryClient({ defaultOptions: { queries: { retry: false, refetchOnWindowFocus: false } } }));

  // L'écran de démarrage est masqué par CoreProvider, une fois la base ouverte.
  if (!fontsLoaded && !fontError) return null;

  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <CoreProvider>
            <SessionProvider>
              <CompanyThemeSync />
              <Navigation />
            </SessionProvider>
          </CoreProvider>
        </ThemeProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}

function Navigation() {
  const { theme } = useTheme();
  const { markActivity } = useSession();
  // Fond de la fenêtre native (visible pendant les transitions et derrière le clavier) :
  // suit le thème choisi, y compris quand l'utilisateur force Clair ou Sombre.
  useEffect(() => {
    SystemUI.setBackgroundColorAsync(theme.colors.background).catch(() => undefined);
  }, [theme.colors.background]);
  return (
    <>
      <StatusBar style={theme.mode === 'dark' ? 'light' : 'dark'} />
      {/* Chaque toucher repousse le verrouillage (sans intercepter le geste). */}
      <View style={{ flex: 1 }} onTouchStart={markActivity}>
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: theme.colors.background } }} />
      </View>
      {/* Verrouillage pour inactivité : par-dessus tout, les écrans restent ouverts derrière. */}
      <LockScreen />
      <DialogHost />
    </>
  );
}

/** Applique la couleur choisie par l'entreprise dès qu'elle est connue. */
function CompanyThemeSync() {
  const color = useCompany().data?.primaryColor;
  const { setAccent } = useTheme();
  useEffect(() => {
    if (color) setAccent(color);
  }, [color, setAccent]);
  return null;
}
