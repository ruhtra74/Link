/**
 * Dashboard — aperçu de la maquette avec des données d'exemple.
 * Les vraies données (indicateurs du cœur métier) arrivent à l'étape 2.9 ; les alertes sont réelles (2.7).
 */
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useOpenFiscalYear } from '../../../data/queries';
import { useLatestUnreadAlerts, useUnreadAlertCount } from '../../../data/stock';
import { AlertRow } from '../../../features/stock/AlertRow';
import { fill, texts } from '../../../i18n';
import { formatFCFA, formatPercent } from '../../../lib/format';
import { useGreeting } from '../../../lib/useGreeting';
import { useSignedIn } from '../../../providers/SessionProvider';
import { useColors } from '../../../theme/ThemeProvider';
import { RADIUS, SPACE } from '../../../theme/tokens';
import { AppText } from '../../../ui/AppText';
import { Button } from '../../../ui/Button';
import { Card } from '../../../ui/Card';
import { Badge, Chip } from '../../../ui/controls';
import { Icon, type IconName } from '../../../ui/Icon';
import { IconBubble, Screen, SectionHeader, showComingSoon } from '../../../ui/layout';
import { Deferred, ScreenSkeleton } from '../../../ui/loading';

const DEMO = { revenue: 148_500, products: 84_200, services: 64_300 };

/** Squelette affiché le temps de construire l'écran (premier passage sur l'onglet). */
export default function DashboardScreen() {
  return (
    <Deferred fallback={<ScreenSkeleton blocks={['title', 'chips', 'hero', 'pair', 'card']} />}>
      <Dashboard />
    </Deferred>
  );
}

function Dashboard() {
  const c = useColors();
  const { user } = useSignedIn();
  const greeting = useGreeting(user.firstName);
  const openYear = useOpenFiscalYear();
  const [period, setPeriod] = useState<'today' | 'month' | 'year'>('month');
  const productShare = (DEMO.products / DEMO.revenue) * 100;

  return (
    <Screen>
      <AppText variant="headlineLg">{greeting}</AppText>

      {/* Sans exercice ouvert, rien ne peut être vendu : on le rappelle en tête d'écran. */}
      {openYear.data === null ? <NoFiscalYearCard /> : null}

      <View style={styles.chips}>
        <Chip label={texts.dashboard.periodToday} selected={period === 'today'} onPress={() => setPeriod('today')} />
        <Chip label={texts.dashboard.periodMonth} selected={period === 'month'} onPress={() => setPeriod('month')} />
        <Chip label={texts.dashboard.periodYear} selected={period === 'year'} onPress={() => setPeriod('year')} />
      </View>

      {/* Carte héros : chiffres clés, non cliquable. */}
      <Card hero>
        <View style={{ gap: SPACE.md }}>
          <AppText variant="overline" color="onHeroVariant">
            {texts.dashboard.revenue.toUpperCase()}
          </AppText>
          <AppText variant="display" color="onHero">
            {formatFCFA(DEMO.revenue)}
          </AppText>
          <View style={[styles.bar, { backgroundColor: c.heroTrack }]}>
            <View style={{ width: `${productShare}%`, backgroundColor: c.onHero, borderRadius: RADIUS.full }} />
          </View>
          <View style={{ gap: SPACE.xs }}>
            <SplitRow label={texts.dashboard.products} amount={DEMO.products} share={productShare} marker="solid" />
            <SplitRow label={texts.dashboard.services} amount={DEMO.services} share={100 - productShare} marker="track" />
          </View>
        </View>
      </Card>

      <SectionHeader title={texts.dashboard.quickActions} />
      <View style={styles.actions}>
        <QuickAction icon="point-of-sale" title={texts.dashboard.newSale} detail={texts.dashboard.newSaleDetail} onPress={() => router.push({ pathname: '/vente', params: { type: 'PRODUCT' } })} />
        <QuickAction icon="content-cut" title={texts.dashboard.newService} detail={texts.dashboard.newServiceDetail} onPress={() => router.push({ pathname: '/vente', params: { type: 'SERVICE' } })} />
      </View>

      {/* Synchronisation : carte neutre avec un vrai bouton (fonction à venir). */}
      <Card>
        <View style={{ gap: SPACE.sm }}>
          <View style={styles.row}>
            <IconBubble name="sync" tone="neutral" />
            <View style={{ flex: 1, gap: 2 }}>
              <AppText variant="titleMd">{texts.dashboard.sync}</AppText>
              <AppText variant="bodySm" color="onSurfaceVariant">
                {texts.dashboard.neverSynced}
              </AppText>
            </View>
            <Badge label={texts.common.comingSoon} icon="schedule" />
          </View>
          <Button label="Synchroniser" icon="sync" variant="outline" onPress={showComingSoon} block />
        </View>
      </Card>

      <DashboardAlerts />
    </Screen>
  );
}

/** Alertes non lues (3 au plus), « Voir tout » vers l'écran des alertes. */
function DashboardAlerts() {
  const unread = useLatestUnreadAlerts(3).data ?? [];
  const unreadCount = useUnreadAlertCount().data ?? 0;
  return (
    <>
      <SectionHeader title={texts.dashboard.alerts} count={unreadCount} countTone="warning" action={{ label: texts.common.seeAll, onPress: () => router.push('/alertes') }} />
      <Card style={unread.length ? { paddingVertical: SPACE.xs } : undefined}>
        {unread.length === 0 ? (
          <View style={[styles.row, { gap: SPACE.sm }]}>
            <Icon name="notifications-none" color="onSurfaceVariant" />
            <AppText variant="bodyMd" color="onSurfaceVariant">
              {texts.alerts.none}
            </AppText>
          </View>
        ) : (
          unread.map((alert, i) => <AlertRow key={alert.id} alert={alert} first={i === 0} />)
        )}
      </Card>
    </>
  );
}

/** Rappel : aucun exercice ouvert (information + action principale de la zone). */
function NoFiscalYearCard() {
  const f = texts.fiscalYear;
  return (
    <Card>
      <View style={{ gap: SPACE.sm }}>
        <View style={[styles.row, { alignItems: 'flex-start', gap: SPACE.sm }]}>
          <IconBubble name="event-busy" tone="info" />
          <View style={{ flex: 1, gap: 2 }}>
            <AppText variant="titleMd">{f.noneTitle}</AppText>
            <AppText variant="bodySm" color="onSurfaceVariant">
              {f.noneDetail}
            </AppText>
          </View>
        </View>
        <Button label={f.open} icon="event-available" onPress={() => router.push('/nouvel-exercice')} block />
      </View>
    </Card>
  );
}

/** Ligne de répartition sur la carte héros : repère plein (produits) ou creux (services), libellé, part, montant. */
function SplitRow({ label, amount, share, marker }: { label: string; amount: number; share: number; marker: 'solid' | 'track' }) {
  const c = useColors();
  return (
    <View style={styles.between}>
      <View style={styles.row}>
        <View style={[styles.marker, marker === 'solid' ? { backgroundColor: c.onHero } : { borderWidth: 2, borderColor: c.onHeroVariant }]} />
        <AppText variant="bodyMd" color="onHero">
          {label}
        </AppText>
        <AppText variant="labelMd" color="onHeroVariant">
          {formatPercent(share)}
        </AppText>
      </View>
      <AppText variant="labelLg" color="onHero">
        {formatFCFA(amount)}
      </AppText>
    </View>
  );
}

/** Action rapide : carte cliquable, icône d'action, chevron. */
function QuickAction({ icon, title, detail, onPress }: { icon: IconName; title: string; detail: string; onPress: () => void }) {
  return (
    <Card onPress={onPress} style={{ flex: 1 }} accessibilityLabel={title}>
      <View style={{ gap: SPACE.sm }}>
        <View style={styles.between}>
          <IconBubble name={icon} tone="action" size={44} />
          <Icon name="arrow-forward" color="actionInk" />
        </View>
        <View>
          <AppText variant="titleMd">{title}</AppText>
          <AppText variant="bodySm" color="onSurfaceVariant" numberOfLines={1}>
            {detail}
          </AppText>
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', gap: SPACE.xs, flexWrap: 'wrap' },
  row: { flexDirection: 'row', alignItems: 'center', gap: SPACE.xs },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  bar: { height: 8, borderRadius: RADIUS.full, flexDirection: 'row', overflow: 'hidden' },
  marker: { width: 10, height: 10, borderRadius: 5 },
  actions: { flexDirection: 'row', gap: SPACE.sm },
});
