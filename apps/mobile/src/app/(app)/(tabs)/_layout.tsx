/**
 * Les 3 onglets de la maquette : Dashboard · Activités · Paramètres, sous un en-tête commun.
 * Onglet actif : icône et libellé en couleur d'action, plus une pastille de fond (repérable sans la couleur).
 */
import { Tabs } from 'expo-router';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useCompany } from '../../../data/queries';
import { texts } from '../../../i18n';
import { useSignedIn } from '../../../providers/SessionProvider';
import { useTheme } from '../../../theme/ThemeProvider';
import { FONT, RADIUS } from '../../../theme/tokens';
import { AppHeader } from '../../../ui/AppHeader';
import { Icon, type IconName } from '../../../ui/Icon';
import { showComingSoon } from '../../../ui/layout';

export default function TabsLayout() {
  const { theme } = useTheme();
  const c = theme.colors;
  const insets = useSafeAreaInsets();
  const { user } = useSignedIn();
  const companyName = useCompany().data?.name ?? '';

  const tabIcon =
    (name: IconName) =>
    ({ focused }: { focused: boolean }) => (
      <View style={{ paddingHorizontal: 18, paddingVertical: 4, borderRadius: RADIUS.full, backgroundColor: focused ? c.actionContainer : 'transparent' }}>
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
        sceneStyle: { backgroundColor: c.background },
      }}
    >
      <Tabs.Screen name="index" options={{ title: texts.tabs.dashboard, tabBarIcon: tabIcon('grid-view') }} />
      <Tabs.Screen name="activites" options={{ title: texts.tabs.activities, tabBarIcon: tabIcon('receipt-long') }} />
      <Tabs.Screen name="parametres" options={{ title: texts.tabs.settings, tabBarIcon: tabIcon('settings') }} />
      </Tabs>
    </View>
  );
}
