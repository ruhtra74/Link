/**
 * Les 3 onglets de la maquette : Dashboard · Activités · Paramètres, sous un en-tête commun.
 * Onglet actif : icône et libellé en couleur d'action, plus une pastille de fond (repérable sans la couleur).
 * Au toucher : pas d'onde Android (elle débordait en grand cercle sombre) ; la pastille se pose sur
 * l'icône puis s'étire jusqu'à sa largeur normale.
 */
import { router, Tabs } from 'expo-router';
import { PlatformPressable } from 'expo-router/react-navigation';
import { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useCompany } from '../../../data/queries';
import { useUnreadAlertCount } from '../../../data/stock';
import { texts } from '../../../i18n';
import { useSignedIn } from '../../../providers/SessionProvider';
import { useTheme } from '../../../theme/ThemeProvider';
import { FONT, RADIUS } from '../../../theme/tokens';
import { AppHeader } from '../../../ui/AppHeader';
import { Icon, type IconName } from '../../../ui/Icon';
import { showComingSoon } from '../../../ui/layout';

/** Pastille de l'onglet actif, autour de l'icône. */
const PILL = { width: 60, height: 32, borderRadius: RADIUS.full, alignItems: 'center', justifyContent: 'center' } as const;

/**
 * Icône d'onglet. La barre dessine l'icône deux fois (version active et inactive superposées,
 * l'une visible selon l'onglet choisi) : `focused` dit quelle version on dessine, `selected` si
 * l'onglet est vraiment celui affiché — c'est lui qui déclenche l'animation de la pastille.
 */
function TabIcon({ name, focused, selected, reduceMotion }: { name: IconName; focused: boolean; selected: boolean; reduceMotion: boolean }) {
  const { theme } = useTheme();
  const c = theme.colors;
  const progress = useRef(new Animated.Value(selected ? 1 : 0)).current;
  const first = useRef(true);

  useEffect(() => {
    // Au premier affichage, la pastille de l'onglet courant est déjà en place.
    if (first.current) {
      first.current = false;
      return;
    }
    progress.stopAnimation();
    if (!selected || reduceMotion) {
      progress.setValue(selected ? 1 : 0);
      return;
    }
    progress.setValue(0);
    // La largeur n'est pas animable par le pilote natif ; l'élément est minuscule, c'est sans coût.
    Animated.timing(progress, { toValue: 1, duration: 240, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
  }, [selected, reduceMotion, progress]);

  return (
    <View style={PILL}>
      {focused ? (
        <Animated.View
          style={[
            styles.pill,
            {
              backgroundColor: c.actionContainer,
              // Se pose sur l'icône (cercle de 32 px), puis s'étire vers l'extérieur jusqu'à 60 px.
              opacity: progress.interpolate({ inputRange: [0, 0.25, 1], outputRange: [0, 1, 1] }),
              width: progress.interpolate({ inputRange: [0, 0.25, 1], outputRange: [PILL.height, PILL.height, PILL.width] }),
            },
          ]}
        />
      ) : null}
      <Icon name={name} size={24} rawColor={focused ? c.onActionContainer : c.onSurfaceVariant} />
    </View>
  );
}

export default function TabsLayout() {
  const { theme } = useTheme();
  const c = theme.colors;
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  const { user } = useSignedIn();
  const companyName = useCompany().data?.name ?? '';
  const unreadAlerts = useUnreadAlertCount().data ?? 0;

  // Onglet choisi dans la barre (et non « écran au premier plan ») : une page ouverte par-dessus
  // les onglets ne doit pas retirer la pastille de l'onglet actif.
  const tabOptions =
    (title: string, name: IconName) =>
    ({ route, navigation }: { route: { name: string }; navigation: { getState(): { index: number; routes: { name: string }[] } } }) => ({
      title,
      // Lu au moment où l'icône se dessine (la barre se redessine à chaque changement d'onglet) :
      // calculé plus tôt, avec les réglages de l'onglet, il resterait figé.
      tabBarIcon: ({ focused }: { focused: boolean }) => {
        const state = navigation.getState();
        const selected = state.routes[state.index]?.name === route.name;
        return <TabIcon name={name} focused={focused} selected={selected} reduceMotion={reduceMotion} />;
      },
    });

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <AppHeader
        companyName={companyName}
        roleLabel={user.role === 'BOSS' ? texts.session.roleBoss : texts.session.roleEmployee}
        firstName={user.firstName}
        lastName={user.lastName}
        unreadAlerts={unreadAlerts}
        onPressAlerts={() => router.push('/alertes')}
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
        // Bouton d'onglet sans onde Android (elle s'étalait en grand cercle sombre au toucher).
        tabBarButton: (props) => <PlatformPressable {...props} pressColor="transparent" />,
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
      <Tabs.Screen name="index" options={tabOptions(texts.tabs.dashboard, 'grid-view')} />
      <Tabs.Screen name="activites" options={tabOptions(texts.tabs.activities, 'receipt-long')} />
      <Tabs.Screen name="parametres" options={tabOptions(texts.tabs.settings, 'settings')} />
      </Tabs>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: { position: 'absolute', height: PILL.height, borderRadius: RADIUS.full },
});
