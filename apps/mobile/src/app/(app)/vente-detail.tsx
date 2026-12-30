/**
 * Détail d'une vente : montant, statut, articles (prix catalogue et prix pratiqué), ajustement,
 * paiement, client, note, corrections. Actions « Corriger » et « Annuler la vente », sauf si la
 * vente est annulée ou si son exercice est clôturé.
 */
import type { Sale } from '@link/core';
import { router, useLocalSearchParams } from 'expo-router';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { useCustomer, usePaymentMethods } from '../../data/catalog';
import { useFiscalYears } from '../../data/queries';
import { useSale } from '../../data/sales';
import { correctionCount } from '../../features/sale/history';
import { fill, texts } from '../../i18n';
import { formatDate, formatFCFA, formatNumber, formatTime } from '../../lib/format';
import { useColors } from '../../theme/ThemeProvider';
import { SPACE } from '../../theme/tokens';
import { AppText } from '../../ui/AppText';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { Badge } from '../../ui/controls';
import { Icon, type IconName } from '../../ui/Icon';
import { ListRow, SectionHeader } from '../../ui/layout';
import { QueryState, ScreenSkeleton } from '../../ui/loading';
import { Page } from '../../ui/Page';

const h = texts.history;

export default function VenteDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const sale = useSale(id);
  const years = useFiscalYears();
  const year = years.data?.find((y) => y.id === sale.data?.fiscalYearId);
  const closed = year?.status === 'CLOSED';
  const editable = sale.data?.status === 'ACTIVE' && !closed && years.isSuccess;

  return (
    <Page
      title={h.detailTitle}
      onBack={() => router.back()}
      footer={
        editable ? (
          <Button label={h.correct} icon="edit" onPress={() => router.push({ pathname: '/vente', params: { id } })} block size="lg" />
        ) : undefined
      }
    >
      <QueryState query={sale} loading={<ScreenSkeleton blocks={['hero', 'card', 'card']} />} errorTitle={h.notFound}>
        {(s) => (
          <>
            <Summary sale={s} />
            {closed ? <Notice icon="lock-outline" text={h.closedYear} /> : null}
            {s.status === 'CANCELLED' ? <CancelledCard sale={s} /> : null}
            <Lines sale={s} />
            <Info sale={s} />
            {editable ? (
              <Card style={{ paddingVertical: SPACE.xs }}>
                <ListRow
                  icon="block"
                  status="danger"
                  title={h.cancel}
                  subtitle={h.cancelHint}
                  onPress={() => router.push({ pathname: '/vente-annulation', params: { id: s.id } })}
                />
              </Card>
            ) : null}
          </>
        )}
      </QueryState>
    </Page>
  );
}

/** Montant encaissé, date et badges d'état. */
function Summary({ sale }: { sale: Sale }) {
  const cancelled = sale.status === 'CANCELLED';
  const corrections = correctionCount(sale);
  return (
    <Card hero>
      <View style={{ gap: SPACE.sm }}>
        <AppText variant="overline" color="onHeroVariant">
          {`${formatDate(sale.occurredAt)} · ${formatTime(sale.occurredAt)}`.toUpperCase()}
        </AppText>
        <AppText variant="display" color="onHero" style={cancelled ? { textDecorationLine: 'line-through' } : undefined}>
          {formatFCFA(sale.totalAmount)}
        </AppText>
        {cancelled || corrections > 0 || sale.entryMode === 'BURST' ? (
          <View style={styles.badges}>
            {cancelled ? <Badge label={h.cancelled} tone="danger" icon="block" /> : null}
            {corrections > 0 ? <Badge label={h.corrected} tone="info" icon="edit" /> : null}
            {sale.entryMode === 'BURST' ? <Badge label={h.burst} icon="bolt" /> : null}
          </View>
        ) : null}
      </View>
    </Card>
  );
}

function CancelledCard({ sale }: { sale: Sale }) {
  return (
    <Card>
      <View style={{ gap: SPACE.xs }}>
        <View style={styles.inline}>
          <Icon name="block" color="danger" />
          <AppText variant="titleMd" color="danger">
            {h.cancelledTitle}
          </AppText>
        </View>
        {sale.cancelledAt ? (
          <AppText variant="bodySm" color="onSurfaceVariant">
            {fill(h.cancelledOn, { date: formatDate(sale.cancelledAt), time: formatTime(sale.cancelledAt) })}
          </AppText>
        ) : null}
        {sale.cancelReason ? <AppText variant="bodyMd">{fill(h.reason, { reason: sale.cancelReason })}</AppText> : null}
      </View>
    </Card>
  );
}

/** Articles vendus, puis total des articles, ajustement et total encaissé. */
function Lines({ sale }: { sale: Sale }) {
  const c = useColors();
  const linesTotal = sale.lines.reduce((s, l) => s + l.lineTotal, 0);
  return (
    <View style={{ gap: SPACE.sm }}>
      <SectionHeader title={h.lines} />
      <Card>
        <View style={{ gap: SPACE.sm }}>
          {sale.lines.map((line) => (
            <View key={line.id} style={{ gap: 2 }}>
              <View style={styles.between}>
                <View style={[styles.inline, { flex: 1 }]}>
                  <Icon name={line.itemType === 'PRODUCT' ? 'inventory-2' : 'content-cut'} size={18} color="onSurfaceVariant" />
                  <AppText variant="titleMd" style={{ flex: 1 }} numberOfLines={2}>
                    {line.itemName}
                  </AppText>
                </View>
                <AppText variant="titleMd">{formatFCFA(line.lineTotal)}</AppText>
              </View>
              <AppText variant="bodySm" color="onSurfaceVariant" style={styles.indent}>
                {fill(h.lineDetail, { quantity: formatNumber(line.quantity), price: formatFCFA(line.unitPrice) })}
                {line.unitPrice !== line.referencePrice ? ` · ${fill(h.catalogPrice, { price: formatFCFA(line.referencePrice) })}` : ''}
              </AppText>
            </View>
          ))}
          <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: c.outlineVariant }} />
          {sale.adjustment !== 0 ? (
            <>
              <TotalRow label={h.linesTotal} value={formatFCFA(linesTotal)} />
              <TotalRow label={sale.adjustment < 0 ? h.discount : h.surcharge} value={formatFCFA(Math.abs(sale.adjustment))} />
            </>
          ) : null}
          <TotalRow label={h.totalReceived} value={formatFCFA(sale.totalAmount)} strong />
        </View>
      </Card>
    </View>
  );
}

function TotalRow({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <View style={styles.between}>
      <AppText variant={strong ? 'titleMd' : 'bodyMd'} color={strong ? 'onSurface' : 'onSurfaceVariant'}>
        {label}
      </AppText>
      <AppText variant={strong ? 'headlineSm' : 'titleMd'}>{value}</AppText>
    </View>
  );
}

/** Paiement, client, mode de saisie, note, corrections. */
function Info({ sale }: { sale: Sale }) {
  const methods = usePaymentMethods(true);
  const customer = useCustomer(sale.customerId ?? undefined);
  const method = methods.data?.find((m) => m.id === sale.paymentMethodId);
  const corrections = correctionCount(sale);
  return (
    <View style={{ gap: SPACE.sm }}>
      <SectionHeader title={h.info} />
      <Card>
        <View style={{ gap: SPACE.md }}>
          <InfoRow icon="account-balance-wallet" label={h.payment} value={sale.paymentMethodId ? (method?.name ?? '…') : h.noPayment} />
          <InfoRow icon="person-outline" label={h.customer} value={sale.customerId ? (customer.data?.name ?? '…') : h.anonymous} />
          <InfoRow icon={sale.entryMode === 'BURST' ? 'bolt' : 'point-of-sale'} label={h.entryMode} value={sale.entryMode === 'BURST' ? h.entryBurst : h.entryManual} />
          {corrections > 0 ? (
            <InfoRow icon="history" label={h.corrections} value={fill(corrections > 1 ? h.correctionCountPlural : h.correctionCount, { count: corrections })} />
          ) : null}
          {sale.note ? <InfoRow icon="notes" label={h.note} value={sale.note} /> : null}
        </View>
      </Card>
    </View>
  );
}

function InfoRow({ icon, label, value }: { icon: IconName; label: string; value: ReactNode }) {
  return (
    <View style={[styles.inline, { alignItems: 'flex-start' }]}>
      <Icon name={icon} color="onSurfaceVariant" />
      <View style={{ flex: 1, gap: 2 }}>
        <AppText variant="bodySm" color="onSurfaceVariant">
          {label}
        </AppText>
        <AppText variant="bodyLg">{value}</AppText>
      </View>
    </View>
  );
}

function Notice({ icon, text }: { icon: IconName; text: string }) {
  return (
    <Card>
      <View style={[styles.inline, { alignItems: 'flex-start' }]}>
        <Icon name={icon} color="onSurfaceVariant" />
        <AppText variant="bodyMd" color="onSurfaceVariant" style={{ flex: 1 }}>
          {text}
        </AppText>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACE.xs },
  inline: { flexDirection: 'row', alignItems: 'center', gap: SPACE.sm },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: SPACE.sm },
  indent: { paddingLeft: 18 + SPACE.sm },
});
