/**
 * Rafale en cours : chaque toucher du gros bouton enregistre aussitôt une vente complète
 * (articles et mode de paiement du modèle, heure du toucher). Client facultatif, choisi avant
 * le toucher ou associé après coup à la dernière vente. « Annuler la dernière vente » rattrape
 * un double toucher. Le compteur et le total portent sur cette rafale.
 */
import { correctSale, recordBurstSale, undoLastBurstSale, type Customer } from '@link/core';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useBurstTemplate, useItemIndex } from '../../data/burst';
import { usePaymentMethods } from '../../data/catalog';
import { useOpenFiscalYear } from '../../data/queries';
import { refreshSales } from '../../data/sales';
import { archivedItems, templateAmount, templateSummary } from '../../features/sale/burst';
import { CustomerPicker } from '../../features/sale/components';
import { fill, texts } from '../../i18n';
import { toDisplayError } from '../../lib/errors';
import { formatFCFA, formatTime } from '../../lib/format';
import { useCore } from '../../providers/CoreProvider';
import { useSignedIn } from '../../providers/SessionProvider';
import { useColors } from '../../theme/ThemeProvider';
import { RADIUS, SPACE } from '../../theme/tokens';
import { AppText } from '../../ui/AppText';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { Badge } from '../../ui/controls';
import { confirm, showToast } from '../../ui/dialog';
import { Icon } from '../../ui/Icon';
import { EmptyState, ListRow, SectionHeader } from '../../ui/layout';
import { ErrorState, LoadingScreen } from '../../ui/loading';
import { FormError, Page } from '../../ui/Page';

const b = texts.burst;

interface SessionSale {
  id: string;
  totalAmount: number;
  occurredAt: string;
  customer: Customer | null;
}

export default function RafaleScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const template = useBurstTemplate(id);
  const items = useItemIndex();
  const openYear = useOpenFiscalYear();
  const failed = template.error ?? items.error ?? openYear.error;
  if (failed) {
    return (
      <Page title={b.title} onBack={() => router.back()} backIcon="close">
        <ErrorState error={failed} onRetry={() => void (template.refetch(), items.refetch(), openYear.refetch())} />
      </Page>
    );
  }
  if (!template.data || items.isPending || openYear.isPending) return <LoadingScreen />;
  if (openYear.data === null) {
    return (
      <Page title={template.data.name} onBack={() => router.back()} backIcon="close">
        <EmptyState
          icon="event-busy"
          title={texts.sale.noYearTitle}
          detail={texts.sale.noYearDetail}
          action={<Button label={texts.fiscalYear.open} icon="event-available" onPress={() => router.replace('/nouvel-exercice')} />}
        />
      </Page>
    );
  }
  return <Burst id={id} />;
}

function Burst({ id }: { id: string }) {
  const ctx = useCore();
  const { actor } = useSignedIn();
  const queryClient = useQueryClient();
  const c = useColors();
  // Le modèle peut être modifié pendant la rafale (« Modifier ») : on suit sa dernière version.
  const template = useBurstTemplate(id).data!;
  const { index: items } = useItemIndex();
  const methods = usePaymentMethods(true);
  const [sales, setSales] = useState<SessionSale[]>([]);
  const [nextCustomer, setNextCustomer] = useState<Customer | null>(null);
  const [attaching, setAttaching] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const amount = templateAmount(template, items);
  const blocked = archivedItems(template, items);
  const payment = methods.data?.find((m) => m.id === template.paymentMethodId)?.name;
  const total = sales.reduce((sum, s) => sum + s.totalAmount, 0);
  const last = sales[sales.length - 1];

  // En quittant la rafale : historique, tableau de bord et stock à jour (pas à chaque toucher, pour rester rapide).
  useEffect(() => () => void refreshSales(queryClient), [queryClient]);

  const record = useMutation({
    mutationFn: () => recordBurstSale(ctx, actor, template.id, { customerId: nextCustomer?.id ?? null }),
    onSuccess: (sale) => {
      setSales((list) => [...list, { id: sale.id, totalAmount: sale.totalAmount, occurredAt: sale.occurredAt, customer: nextCustomer }]);
      setNextCustomer(null);
      setAttaching(false);
      showToast({ message: fill(b.recorded, { count: sales.length + 1 }), icon: 'check-circle', tone: 'success' });
    },
    onError: (e) => setError(toDisplayError(e).message),
  });

  const undo = useMutation({
    mutationFn: () => undoLastBurstSale(ctx, actor),
    onSuccess: (cancelled) => {
      setSales((list) => list.filter((s) => s.id !== cancelled.id));
      setAttaching(false);
      showToast({ message: b.undone, icon: 'undo' });
    },
    onError: (e) => setError(toDisplayError(e).message),
  });

  const attach = useMutation({
    mutationFn: (customer: Customer) => correctSale(ctx, actor, last!.id, { customerId: customer.id }).then(() => customer),
    onSuccess: (customer) => {
      setSales((list) => list.map((s) => (s.id === last?.id ? { ...s, customer } : s)));
      setAttaching(false);
      showToast(fill(b.customerAttached, { name: customer.name }));
    },
    onError: (e) => setError(toDisplayError(e).message),
  });

  const askUndo = async () => {
    setError(null);
    const ok = await confirm({ title: b.undoTitle, message: b.undoDetail, confirmLabel: b.undoConfirm, cancelLabel: b.undoKeep, destructive: true, icon: 'undo' });
    if (ok) undo.mutate();
  };

  const busy = record.isPending || undo.isPending;

  return (
    <Page
      title={template.name}
      onBack={() => router.back()}
      backIcon="close"
      right={<Button label={b.edit} icon="edit" variant="text" size="sm" onPress={() => router.push({ pathname: '/modele-rafale', params: { id: template.id } })} />}
      footer={
        <>
          <FormError message={error} />
          <Pressable
            onPress={() => (setError(null), record.mutate())}
            disabled={busy || blocked.length > 0}
            accessibilityRole="button"
            accessibilityLabel={fill(b.record, { amount: formatFCFA(amount) })}
            accessibilityState={{ disabled: busy || blocked.length > 0, busy: record.isPending }}
            android_ripple={{ color: `${c.onAction}33` }}
            style={({ pressed }) => [
              styles.bigButton,
              { backgroundColor: c.action, opacity: blocked.length > 0 ? 0.45 : 1, transform: [{ scale: pressed ? 0.97 : 1 }] },
            ]}
          >
            <Icon name="bolt" size={32} rawColor={c.onAction} />
            <AppText variant="headlineMd" style={{ color: c.onAction }}>
              {fill(b.record, { amount: formatFCFA(amount) })}
            </AppText>
          </Pressable>
        </>
      }
    >
      {/* Compteur de la rafale. */}
      <Card hero>
        <View style={{ gap: SPACE.xs }}>
          <AppText variant="overline" color="onHeroVariant">
            {b.session.toUpperCase()}
          </AppText>
          <AppText variant="display" color="onHero">
            {fill(sales.length > 1 ? b.saleCountPlural : b.saleCount, { count: sales.length })}
          </AppText>
          <AppText variant="headlineSm" color="onHeroVariant">
            {sales.length ? formatFCFA(total) : b.noSaleYet}
          </AppText>
        </View>
      </Card>

      {blocked.length > 0 ? <Badge label={b.archivedWarning} tone="warning" icon="warning-amber" /> : null}

      {last ? (
        <Card>
          <View style={{ gap: SPACE.sm }}>
            <View style={styles.between}>
              <View style={{ flex: 1, gap: 2 }}>
                <AppText variant="bodySm" color="onSurfaceVariant">
                  {b.last}
                </AppText>
                <AppText variant="titleMd">{fill(b.lastDetail, { time: formatTime(last.occurredAt), amount: formatFCFA(last.totalAmount) })}</AppText>
                <AppText variant="bodySm" color="onSurfaceVariant">
                  {last.customer ? last.customer.name : texts.history.anonymous}
                </AppText>
              </View>
              {!last.customer && !attaching ? <Button label={b.attachCustomer} icon="person-add" variant="text" size="sm" onPress={() => setAttaching(true)} /> : null}
            </View>
            {attaching ? <CustomerPicker value={null} onChange={(customer) => (customer ? attach.mutate(customer) : setAttaching(false))} /> : null}
            <Button label={b.undo} icon="undo" variant="outline" size="sm" onPress={() => void askUndo()} loading={undo.isPending} disabled={busy} style={{ alignSelf: 'flex-start' }} />
          </View>
        </Card>
      ) : null}

      <View style={{ gap: SPACE.sm }}>
        <SectionHeader title={b.nextCustomer} />
        <CustomerPicker value={nextCustomer} onChange={setNextCustomer} />
      </View>

      {/* Contenu du modèle. */}
      <Card style={{ paddingVertical: SPACE.xs }}>
        <ListRow icon="bolt" title={b.template} subtitle={[templateSummary(template, items), payment].filter(Boolean).join(' · ')} />
        <ListRow icon="badge" title={b.seller} subtitle={b.sellerMe} right={<Badge label={texts.common.comingSoon} icon="schedule" />} />
      </Card>
    </Page>
  );
}

const styles = StyleSheet.create({
  bigButton: {
    minHeight: 96,
    borderRadius: RADIUS.xl,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACE.sm,
    paddingHorizontal: SPACE.lg,
    overflow: 'hidden',
  },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: SPACE.sm },
});
