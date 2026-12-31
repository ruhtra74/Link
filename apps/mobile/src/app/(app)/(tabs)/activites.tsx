/**
 * Activités — raccourcis de gestion (maquette « Gestion & Services »).
 * Catalogue, clients et modes de paiement : 2.3 ; historique des ventes : 2.5 ; rafale : 2.6. Dépenses : 2.8 ;
 * Employés en phase 3.
 */
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { texts } from '../../../i18n';
import { formatFCFA } from '../../../lib/format';
import { useColors } from '../../../theme/ThemeProvider';
import { RADIUS, SPACE } from '../../../theme/tokens';
import { AppText } from '../../../ui/AppText';
import { Button } from '../../../ui/Button';
import { Card } from '../../../ui/Card';
import { Icon } from '../../../ui/Icon';
import { HubCard, IconBubble, PageTitle, Screen, SectionHeader, showComingSoon } from '../../../ui/layout';
import { Deferred, ScreenSkeleton } from '../../../ui/loading';

/** Squelette affiché le temps de construire l'écran (premier passage sur l'onglet). */
export default function ActivitesScreen() {
  return (
    <Deferred fallback={<ScreenSkeleton blocks={['title', 'field', 'pair', 'card', 'card']} />}>
      <Activites />
    </Deferred>
  );
}

function Activites() {
  const c = useColors();
  const a = texts.activities;
  return (
    <Screen>
      <PageTitle overline={a.overline} title={a.title} subtitle={a.subtitle} />

      {/* Recherche : présentée comme un champ de saisie (contour), pas comme une carte. */}
      <Pressable
        onPress={showComingSoon}
        accessibilityRole="search"
        accessibilityLabel={a.search}
        style={[styles.search, { backgroundColor: c.field, borderColor: c.outline }]}
      >
        <Icon name="search" color="onSurfaceVariant" />
        <AppText variant="bodyMd" color="onSurfaceVariant" numberOfLines={1} style={{ flex: 1 }}>
          {a.search}
        </AppText>
      </Pressable>

      <View style={{ gap: SPACE.xs }}>
        <AppText variant="overline" color="onSurfaceVariant">
          {a.instantActions.toUpperCase()}
        </AppText>
        {/* Deux actions de même rang : deux boutons tonaux identiques. */}
        <View style={styles.row}>
          <Button label={a.newProduct} icon="add-box" variant="tonal" onPress={() => router.push({ pathname: '/article', params: { type: 'PRODUCT' } })} style={{ flex: 1 }} size="lg" />
          <Button label={a.newService} icon="add-task" variant="tonal" onPress={() => router.push({ pathname: '/article', params: { type: 'SERVICE' } })} style={{ flex: 1 }} size="lg" />
        </View>
      </View>

      <SectionHeader title={a.hubs} />
      <View style={{ gap: SPACE.sm }}>
        <HubCard icon="inventory-2" title={a.products} description={a.productsDetail} onPress={() => router.push('/articles/produits')} />
        <HubCard icon="category" title={a.categories} description={a.categoriesDetail} onPress={() => router.push('/categories')} />
        <HubCard icon="home-repair-service" title={a.services} description={a.servicesDetail} onPress={() => router.push('/articles/services')} />
        <HubCard icon="history" title={a.sales} description={a.salesDetail} onPress={() => router.push('/ventes')} />
        <HubCard icon="bolt" title={a.burstTemplates} description={a.burstTemplatesDetail} onPress={() => router.push('/rafales')} />
        <HubCard icon="payments" title={a.expenses} description={a.expensesDetail} onPress={showComingSoon} />
        <HubCard icon="people-outline" title={a.customers} description={a.customersDetail} onPress={() => router.push('/clients')} />
        <HubCard icon="account-balance-wallet" title={a.paymentMethods} description={a.paymentMethodsDetail} onPress={() => router.push('/paiements')} />
        <HubCard icon="badge" title={a.employees} description={a.employeesDetail} comingSoon />
      </View>

      {/* Indicateur : carte neutre, chiffre mis en avant par la typographie (non cliquable). */}
      <Card>
        <View style={[styles.row, { alignItems: 'center' }]}>
          <IconBubble name="savings" tone="neutral" />
          <View style={{ flex: 1 }}>
            <AppText variant="overline" color="onSurfaceVariant">
              {a.stockValue.toUpperCase()}
            </AppText>
            <AppText variant="headlineMd">{formatFCFA(243_500)}</AppText>
          </View>
        </View>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: SPACE.sm },
  search: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: SPACE.xs, paddingHorizontal: SPACE.md, borderRadius: RADIUS.input, borderWidth: 1 },
});
