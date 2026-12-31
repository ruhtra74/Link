/**
 * Historique des ventes : filtres de période et de statut, nombre de ventes et total de la
 * période, ventes regroupées par jour (totaux exacts du jour), pages de 10 ventes avec
 * « Précédente / Suivante ». Un toucher ouvre le détail.
 */
import type { Sale } from '@link/core';
import { router } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View, type ScrollViewInstance } from 'react-native';

import { useCustomers, usePaymentMethods } from '../../data/catalog';
import { useOpenFiscalYear } from '../../data/queries';
import { HISTORY_PAGE_SIZE, useDayTotals, useSalesCount, useSalesPage } from '../../data/sales';
import { correctionCount, dayKey, groupByDay, historyFilter, saleSummary, type HistoryPeriod, type HistoryStatus } from '../../features/sale/history';
import { fill, texts } from '../../i18n';
import { formatDate, formatFCFA, formatTime } from '../../lib/format';
import { useCore } from '../../providers/CoreProvider';
import { useColors } from '../../theme/ThemeProvider';
import { SPACE } from '../../theme/tokens';
import { AppText } from '../../ui/AppText';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { Badge, Chip, SegmentedControl } from '../../ui/controls';
import { EmptyState } from '../../ui/layout';
import { ErrorState, ListSkeleton } from '../../ui/loading';
import { Page } from '../../ui/Page';

const h = texts.history;
const countLabel = (count: number) => fill(count > 1 ? h.saleCountPlural : h.saleCount, { count });

export default function Ventes() {
  const ctx = useCore();
  const openYear = useOpenFiscalYear();
  const scrollRef = useRef<ScrollViewInstance>(null);
  const [period, setPeriod] = useState<HistoryPeriod>('MONTH');
  const [status, setStatus] = useState<HistoryStatus>('ALL');
  const [page, setPage] = useState(0);
  const openYearId = openYear.data?.id ?? null;
  const filter = useMemo(() => historyFilter(ctx.clock, period, status, openYearId), [ctx.clock, period, status, openYearId]);
  const sales = useSalesPage(filter, page);
  const count = useSalesCount(filter);
  const methods = usePaymentMethods(true);
  const customers = useCustomers('');

  const names = useMemo(
    () => ({
      method: new Map((methods.data ?? []).map((m) => [m.id, m.name])),
      customer: new Map((customers.data ?? []).map((c) => [c.id, c.name])),
    }),
    [methods.data, customers.data],
  );
  const days = useMemo(() => groupByDay(sales.data ?? []), [sales.data]);
  const dayTotals = useDayTotals(filter, useMemo(() => days.map((d) => d.key), [days]));
  const pageCount = Math.max(1, Math.ceil((count.data?.count ?? 0) / HISTORY_PAGE_SIZE));

  // Moins de pages qu'avant (vente annulée avec le filtre « Valides »…) : rester sur une page qui existe.
  useEffect(() => {
    if (count.data && page > pageCount - 1) setPage(pageCount - 1);
  }, [count.data, page, pageCount]);

  const changeFilter = (apply: () => void) => {
    apply();
    setPage(0);
  };
  const goTo = (next: number) => {
    setPage(next);
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  };

  const periods: { value: HistoryPeriod; label: string }[] = [
    { value: 'TODAY', label: h.periodToday },
    { value: 'WEEK', label: h.periodWeek },
    { value: 'MONTH', label: h.periodMonth },
    ...(openYearId ? [{ value: 'YEAR' as const, label: h.periodYear }] : []),
    { value: 'ALL', label: h.periodAll },
  ];

  return (
    <Page title={h.title} onBack={() => router.back()} scrollRef={scrollRef}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips} style={styles.chipsScroll}>
        {periods.map((p) => (
          <Chip key={p.value} label={p.label} selected={period === p.value} onPress={() => changeFilter(() => setPeriod(p.value))} />
        ))}
      </ScrollView>
      <SegmentedControl<HistoryStatus>
        value={status}
        onChange={(v) => changeFilter(() => setStatus(v))}
        options={[
          { value: 'ALL', label: h.statusAll },
          { value: 'ACTIVE', label: h.statusActive },
          { value: 'CANCELLED', label: h.statusCancelled },
        ]}
      />

      {sales.isPending ? (
        <ListSkeleton rows={5} />
      ) : sales.isError ? (
        <ErrorState error={sales.error} onRetry={() => void sales.refetch()} />
      ) : days.length === 0 ? (
        <EmptyState icon="receipt-long" title={h.empty} detail={status === 'CANCELLED' ? h.emptyCancelled : h.emptyDetail} />
      ) : (
        <View style={{ gap: SPACE.lg, opacity: sales.isPlaceholderData ? 0.6 : 1 }}>
          {count.data ? (
            <View style={styles.dayHeader}>
              <AppText variant="bodyMd" color="onSurfaceVariant">
                {countLabel(count.data.count)}
              </AppText>
              <AppText variant="titleMd">{formatFCFA(count.data.totalAmount)}</AppText>
            </View>
          ) : null}
          {days.map((day) => {
            const full = dayTotals.data?.get(day.key);
            return (
              <View key={day.key} style={{ gap: SPACE.xs }}>
                <View style={styles.dayHeader}>
                  <AppText variant="titleMd" accessibilityRole="header">
                    {dayLabel(day.key, day.firstAt)}
                  </AppText>
                  <AppText variant="bodySm" color="onSurfaceVariant">
                    {countLabel(full?.count ?? day.sales.length)} · {formatFCFA(full?.totalAmount ?? day.total)}
                  </AppText>
                </View>
                <Card style={{ paddingVertical: SPACE.xs, paddingHorizontal: 0 }}>
                  {day.sales.map((sale, i) => (
                    <SaleRow
                      key={sale.id}
                      sale={sale}
                      first={i === 0}
                      detail={[sale.customerId ? names.customer.get(sale.customerId) : h.anonymous, sale.paymentMethodId ? names.method.get(sale.paymentMethodId) : h.noPayment]
                        .filter(Boolean)
                        .join(' · ')}
                    />
                  ))}
                </Card>
              </View>
            );
          })}
          {pageCount > 1 ? <Pager page={page} pageCount={pageCount} onChange={goTo} /> : null}
        </View>
      )}
    </Page>
  );
}

/** « Précédente · Page 2 sur 7 · Suivante ». */
function Pager({ page, pageCount, onChange }: { page: number; pageCount: number; onChange: (page: number) => void }) {
  return (
    <View style={styles.pager}>
      <Button label={h.previous} icon="chevron-left" variant="outline" size="sm" onPress={() => onChange(page - 1)} disabled={page === 0} />
      <AppText variant="labelLg" color="onSurfaceVariant" accessibilityLiveRegion="polite">
        {fill(h.page, { page: page + 1, pages: pageCount })}
      </AppText>
      <Button label={h.next} icon="chevron-right" variant="outline" size="sm" onPress={() => onChange(page + 1)} disabled={page >= pageCount - 1} />
    </View>
  );
}

/** « Aujourd'hui », « Hier », sinon la date. */
function dayLabel(key: string, iso: string): string {
  const now = new Date();
  if (key === dayKey(now.toISOString())) return h.today;
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1, 12);
  if (key === dayKey(yesterday.toISOString())) return h.yesterday;
  return formatDate(iso);
}

/** Une vente : heure, articles, client et paiement, total ; annulée = total barré. */
function SaleRow({ sale, detail, first }: { sale: Sale; detail: string; first: boolean }) {
  const c = useColors();
  const cancelled = sale.status === 'CANCELLED';
  const corrected = correctionCount(sale) > 0;
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/vente-detail', params: { id: sale.id } })}
      accessibilityRole="button"
      android_ripple={{ color: `${c.onSurface}14` }}
      style={({ pressed }) => [styles.row, !first && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.outlineVariant }, pressed && { backgroundColor: c.surfaceLow }]}
    >
      <AppText variant="labelLg" color="onSurfaceVariant" style={styles.time}>
        {formatTime(sale.occurredAt)}
      </AppText>
      <View style={{ flex: 1, gap: 2 }}>
        <AppText variant="titleMd" numberOfLines={1} color={cancelled ? 'onSurfaceVariant' : 'onSurface'}>
          {saleSummary(sale)}
        </AppText>
        <AppText variant="bodySm" color="onSurfaceVariant" numberOfLines={1}>
          {detail}
        </AppText>
      </View>
      <View style={{ alignItems: 'flex-end', gap: 4 }}>
        <AppText
          variant="titleMd"
          color={cancelled ? 'onSurfaceVariant' : 'onSurface'}
          style={cancelled ? { textDecorationLine: 'line-through' } : undefined}
        >
          {formatFCFA(sale.totalAmount)}
        </AppText>
        {cancelled ? <Badge label={h.cancelled} tone="danger" icon="block" /> : corrected ? <Badge label={h.corrected} tone="info" icon="edit" /> : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chipsScroll: { marginHorizontal: -SPACE.md, flexGrow: 0 },
  chips: { gap: SPACE.xs, paddingHorizontal: SPACE.md },
  dayHeader: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: SPACE.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: SPACE.sm, paddingVertical: SPACE.sm, paddingHorizontal: SPACE.md },
  time: { width: 44 },
  pager: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: SPACE.sm },
});
