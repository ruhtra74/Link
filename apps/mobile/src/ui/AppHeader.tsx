import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { texts } from '../i18n';
import { initials } from '../lib/format';
import { useColors } from '../theme/ThemeProvider';
import { RADIUS, SPACE } from '../theme/tokens';
import { AppText } from './AppText';
import { Badge, CountBadge } from './controls';
import { Icon } from './Icon';

export interface AppHeaderProps {
  companyName: string;
  roleLabel: string;
  firstName: string;
  lastName?: string;
  /** Nombre d'alertes non lues (compteur sur la cloche). */
  unreadAlerts?: number;
  onPressAlerts?: () => void;
  onPressProfile?: () => void;
}

/**
 * En-tête commun aux onglets : « LINK » (couleur de marque), entreprise et rôle,
 * cloche avec compteur d'alertes (statut), avatar (cliquable : fond doux d'action).
 */
export function AppHeader({ companyName, roleLabel, firstName, lastName, unreadAlerts = 0, onPressAlerts, onPressProfile }: AppHeaderProps) {
  const c = useColors();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.bar, { paddingTop: insets.top + SPACE.xs, backgroundColor: c.card, borderBottomColor: c.outlineVariant }]}>
      <View style={{ flex: 1 }}>
        <View style={styles.row}>
          <AppText variant="headlineSm" color="brand" style={{ letterSpacing: 0.5 }}>
            {texts.common.appName}
          </AppText>
          <Badge label={texts.common.tpe} />
        </View>
        <AppText variant="bodySm" color="onSurfaceVariant" numberOfLines={1}>
          {companyName} · {roleLabel}
        </AppText>
      </View>
      <Pressable
        onPress={onPressAlerts}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel={`Alertes (${unreadAlerts} non lues)`}
        android_ripple={{ color: `${c.onSurface}22`, borderless: true }}
        style={styles.iconButton}
      >
        <Icon name="notifications-none" size={26} color="onSurface" />
        {unreadAlerts > 0 ? (
          <View style={styles.counter}>
            <CountBadge count={unreadAlerts} tone="danger" />
          </View>
        ) : null}
      </Pressable>
      <Pressable
        onPress={onPressProfile}
        accessibilityRole="button"
        accessibilityLabel="Mon profil"
        style={[styles.avatar, { backgroundColor: c.actionContainer }]}
      >
        <AppText variant="labelLg" color="onActionContainer">
          {initials(firstName, lastName)}
        </AppText>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', gap: SPACE.sm, paddingHorizontal: SPACE.md, paddingBottom: SPACE.sm, borderBottomWidth: StyleSheet.hairlineWidth },
  row: { flexDirection: 'row', alignItems: 'center', gap: SPACE.xs },
  iconButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  counter: { position: 'absolute', top: 2, right: 0 },
  avatar: { width: 40, height: 40, borderRadius: RADIUS.full, alignItems: 'center', justifyContent: 'center' },
});
