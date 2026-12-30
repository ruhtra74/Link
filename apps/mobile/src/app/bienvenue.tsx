/**
 * Premier lancement : créer son entreprise (boss) ou rejoindre une entreprise (employé, phase 3).
 */
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { texts } from '../i18n';
import { SPACE } from '../theme/tokens';
import { AppText } from '../ui/AppText';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Badge } from '../ui/controls';
import { Icon } from '../ui/Icon';
import { IconBubble, Screen, showComingSoon } from '../ui/layout';
import { LinkLogo } from '../ui/LinkLogo';

export default function Bienvenue() {
  return (
    <Screen topInset>
      <View style={styles.hero}>
        <LinkLogo size={88} />
        <AppText variant="bodyLg" color="onSurfaceVariant" align="center">
          {texts.welcome.tagline}
        </AppText>
      </View>

      <Card onPress={showComingSoon} accessibilityLabel={texts.welcome.createCompany}>
        <View style={styles.row}>
          <IconBubble name="storefront" tone="action" />
          <View style={{ flex: 1, gap: SPACE['2xs'] }}>
            <AppText variant="headlineSm">{texts.welcome.createCompany}</AppText>
            <AppText variant="bodyMd" color="onSurfaceVariant">
              {texts.welcome.createCompanyDetail}
            </AppText>
            <Badge label="Étape 2.2" />
          </View>
          <Icon name="chevron-right" color="actionInk" />
        </View>
      </Card>

      <Card accessibilityLabel={texts.welcome.joinCompany}>
        <View style={styles.row}>
          <IconBubble name="qr-code-scanner" tone="neutral" />
          <View style={{ flex: 1, gap: SPACE['2xs'] }}>
            <AppText variant="headlineSm">{texts.welcome.joinCompany}</AppText>
            <AppText variant="bodyMd" color="onSurfaceVariant">
              {texts.welcome.joinCompanyDetail}
            </AppText>
            <Badge label={texts.common.comingSoon} />
          </View>
        </View>
      </Card>

      <Button label={texts.welcome.preview} variant="outline" icon="visibility" onPress={() => router.push('/(tabs)')} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', gap: SPACE.md, paddingVertical: SPACE.xl },
  row: { flexDirection: 'row', gap: SPACE.md, alignItems: 'flex-start' },
});
