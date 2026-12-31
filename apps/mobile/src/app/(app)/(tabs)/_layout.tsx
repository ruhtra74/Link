/**
 * Les 3 onglets de la maquette : Dashboard · Activités · Paramètres, sous un en-tête commun.
 * Onglet actif : icône et libellé en couleur d'action, plus une pastille de fond (repérable sans la couleur).
 */
import { Tabs } from 'expo-router';
import { Animated, Easing, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useCompany } from '../../../data/queries';
import { texts } from '../../../i18n';
import { useSignedIn } from '../../../providers/SessionProvider';
import { useTheme } from '../../../theme/ThemeProvider';
import { FONT, RADIUS } from '../../../theme/tokens';
import { AppHeader } from '../../../ui/AppHeader';
import { Icon, type IconName } from '../../../ui/Icon';
import { showComingSoon } from '../../../ui/layout';

/** Pastille de l'onglet actif, autour de l'icône. */
const PILL = { width: 60, height: 32, borderRadius: RADIUS.full, alignItems: 'center', justifyContent: 'center' } as const;

export default function TabsLayout() {
  const { theme } = useTheme();
  const c = theme.colors;
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  const { user } = useSignedIn();
  const companyName = useCompany().data?.name ?? '';

  const tabIcon =
    (name: IconName) =>
    ({ focused }: { focused: boolean }) => (
      <View style={[PILL, { backgroundColor: focused ? c.actionContainer : 'transparent' }]}>
        <Icon name={name} size={24} rawColor={focused ? c.onActionContainer : c.onSurfaceVariant} />
      </View>
    );

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <AppHeader
        companyName={companyName}
        roleLabel={user.role === 'BOSS' ? texts.session.roleBoss : texts.session.roleEmployee}
        firstName={user.firstName}
        lastName={user.lastName}
        onPressAlerts={showComingSoon}
        onPressProfile={showComingSoon}
      />
      <Tabs
      screenOptions={{
        // En-tête commun affiché au-dessus des onglets (une seule instance, il ne se reconstruit pas
        // à chaque changement d'onglet).
        headerShown: false,
        tabBarActiveTintColor: c.actionInk,
        tabBarInactiveTintColor: c.onSurfaceVariant,
        // La hauteur fixe doit inclure la zone de la barre de navigation du téléphone (gestes, boutons),
        // sinon les onglets se retrouvent collés à cette barre.
        tabBarStyle: {
          backgroundColor: c.card,
          borderTopColor: c.outlineVariant,
          height: 68 + insets.bottom,
          paddingTop: 8,
          paddingBottom: insets.bottom + 8,
        },
        tabBarLabelStyle: { fontFamily: FONT.semibold, fontSize: 12, marginTop: 2 },
        // La barre place l'icône dans une boîte de 24 × 24 : on l'agrandit à la taille de la pastille,
        // sinon la pastille (plus large) écrase l'icône, qui disparaît.
        tabBarIconStyle: { width: PILL.width, height: PILL.height },
        sceneStyle: { backgroundColor: c.background },
        // Transition légère entre onglets : l'écran situé à droite apparaît (ou disparaît) en fondu avec un
        // petit glissement de 12 px, PAR-DESSUS l'autre qui reste opaque. Un seul écran est translucide à la
        // fois : on ne voit jamais le fond à travers deux écrans à moitié transparents.
        // Désactivée si le téléphone demande de réduire les animations.
        ...(reduceMotion
          ? { animation: 'none' as const }
          : {
              transitionSpec: { animation: 'timing' as const, config: { duration: 180, easing: Easing.out(Easing.cubic) } },
              sceneStyleInterpolator: ({ current }: { current: { progress: Animated.AnimatedInterpolation<number> } }) => ({
                sceneStyle: {
                  opacity: current.progress.interpolate({ inputRange: [-1, 0, 1], outputRange: [1, 1, 0] }),
                  transform: [{ translateX: current.progress.interpolate({ inputRange: [-1, 0, 1], outputRange: [0, 0, 12] }) }],
                },
              }),
            }),
      }}
    >
      <Tabs.Screen name="index" options={{ title: texts.tabs.dashboard, tabBarIcon: tabIcon('grid-view') }} />
      <Tabs.Screen name="activites" options={{ title: texts.tabs.activities, tabBarIcon: tabIcon('receipt-long') }} />
      <Tabs.Screen name="parametres" options={{ title: texts.tabs.settings, tabBarIcon: tabIcon('settings') }} />
      </Tabs>
    </View>
  );
}
