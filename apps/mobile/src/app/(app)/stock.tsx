/**
 * Stock : valeur du stock (prix d'achat, calculée par la base), puis une liste par pages :
 * produits suivis avec leur niveau, « À réapprovisionner », ou produits non suivis (toucher
 * pour commencer le suivi).
 * Si le module stock de l'entreprise est désactivé : explication et bouton d'activation.
 */
import { updateCompany, type Item, type ItemFilter } from '@link/core';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { queryKeys, useCompany } from '../../data/queries';
import { usePagedStockItems, useStockSummary, useUntrackedProductCount } from '../../data/stock';
import { stockLevel, type StockLevel } from '../../features/stock/stock';
import { fill, texts } from '../../i18n';
import { toDisplayError } from '../../lib/errors';
import { formatFCFA, formatNumber } from '../../lib/format';
import { useCore } from '../../providers/CoreProvider';
import { useSignedIn } from '../../providers/SessionProvider';
import { SPACE } from '../../theme/tokens';
import { AppText } from '../../ui/AppText';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { Badge, SegmentedControl } from '../../ui/controls';
import { showToast } from '../../ui/dialog';
import { EmptyState, ListRow } from '../../ui/layout';
import { LoadingScreen, ScreenSkeleton } from '../../ui/loading';
import { FormError, Page } from '../../ui/Page';
import { PagedList } from '../../ui/PagedList';

const k = texts.stock;

export default function StockScreen() {
  const company = useCompany();
  if (company.isPending) return <LoadingScreen />;
  return company.data?.stockEnabled ? <StockList /> : <StockDisabled />;
}

function StockDisabled() {
  const ctx = useCore();
  const { actor } = useSignedIn();
  const queryClient = useQueryClient();
  const enable = useMutation({
    mutationFn: () => updateCompany(ctx, actor, { stockEnabled: true }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.company });
      showToast(k.enabled);
    },
  });
  return (
    <Page title={k.title} onBack={() => router.back()}>
      <EmptyState
        icon="inventory"
        title={k.disabledTitle}
        detail={k.disabledDetail}
        action={<Button label={k.enable} icon="check" onPress={() => enable.mutate()} loading={enable.isPending} />}
      />
      <FormError message={enable.error ? toDisplayError(enable.error).message : null} />
    </Page>
  );
}

type Filter = 'TRACKED' | 'RESTOCK' | 'UNTRACKED';

const FILTERS: Record<Filter, ItemFilter> = {
  TRACKED: { stockTracked: true },
  RESTOCK: { stockTracked: true, needsRestock: true },
  UNTRACKED: { stockTracked: false },
};

function StockList() {
  const summary = useStockSummary();
  const untrackedCount = useUntrackedProductCount();
  const [filter, setFilter] = useState<Filter>('TRACKED');
  const products = usePagedStockItems(FILTERS[filter]);

  if (summary.isPending || untrackedCount.isPending) {
    return (
      <Page title={k.title} onBack={() => router.back()}>
        <ScreenSkeleton blocks={['hero', 'chips', 'list']} />
      </Page>
    );
  }
  const s = summary.data;
  if (!s || (s.tracked === 0 && untrackedCount.data === 0)) {
    return (
      <Page title={k.title} onBack={() => router.back()}>
        <EmptyState
          icon="inventory-2"
          title={k.noProducts}
          detail={k.noProductsDetail}
          action={<Button label={texts.sale.addProduct} icon="add" variant="tonal" onPress={() => router.push({ pathname: '/article', params: { type: 'PRODUCT' } })} />}
        />
      </Page>
    );
  }

  const empty =
    filter === 'RESTOCK' ? (
      <EmptyState icon="check-circle-outline" title={k.noRestock} detail={k.noRestockDetail} />
    ) : filter === 'TRACKED' ? (
      <EmptyState icon="inventory" title={k.noTracked} detail={k.noTrackedDetail} />
    ) : (
      <EmptyState icon="check-circle-outline" title={k.noUntracked} detail={k.noUntrackedDetail} />
    );

  return (
    <Page title={k.title} onBack={() => router.back()} scrollRef={products.scrollRef}>
      <Card hero>
        <View style={{ gap: SPACE.xs }}>
          <AppText variant="overline" color="onHeroVariant">
            {k.value.toUpperCase()}
          </AppText>
          <AppText variant="display" color="onHero">
            {formatFCFA(s.value)}
          </AppText>
          <AppText variant="bodyMd" color="onHeroVariant">
            {`${fill(s.tracked > 1 ? k.trackedCountPlural : k.trackedCount, { count: s.tracked })} · ${k.valueDetail}`}
          </AppText>
          {s.missingPrice > 0 ? (
            <AppText variant="bodySm" color="onHeroVariant">
              {fill(s.missingPrice > 1 ? k.missingPricePlural : k.missingPrice, { count: s.missingPrice })}
            </AppText>
          ) : null}
        </View>
      </Card>

      <SegmentedControl<Filter>
        value={filter}
        onChange={setFilter}
        options={[
          { value: 'TRACKED', label: k.filterTracked },
          { value: 'RESTOCK', label: s.toRestock ? `${k.filterRestock} (${s.toRestock})` : k.filterRestock },
          { value: 'UNTRACKED', label: k.filterUntracked },
        ]}
      />

      {filter === 'UNTRACKED' ? (
        <AppText variant="bodySm" color="onSurfaceVariant">
          {k.untrackedDetail}
        </AppText>
      ) : null}

      <PagedList paged={products} empty={empty}>
        {(rows) => (
          <Card style={{ paddingVertical: SPACE.xs }}>
            {rows.map((item) =>
              item.isStockTracked ? (
                <StockRow key={item.id} item={item} />
              ) : (
                <ListRow
                  key={item.id}
                  icon="inventory-2"
                  title={item.name}
                  subtitle={k.notTracked}
                  onPress={() => router.push({ pathname: '/stock-article', params: { id: item.id } })}
                />
              ),
            )}
          </Card>
        )}
      </PagedList>
    </Page>
  );
}

const LEVEL_BADGE: Record<Exclude<StockLevel, 'OK'>, { label: string; tone: 'warning' | 'danger'; icon: 'warning-amber' | 'error-outline' }> = {
  LOW: { label: k.levelLow, tone: 'warning', icon: 'warning-amber' },
  OUT: { label: k.levelOut, tone: 'danger', icon: 'error-outline' },
  NEGATIVE: { label: k.levelNegative, tone: 'danger', icon: 'error-outline' },
};

/** Produit suivi : quantité, seuil, badge de niveau. */
function StockRow({ item }: { item: Item }) {
  const level = stockLevel(item);
  const badge = level === 'OK' ? null : LEVEL_BADGE[level];
  const subtitle = item.stockAlertThreshold != null ? fill(k.threshold, { count: item.stockAlertThreshold }) : k.noThreshold;
  const right = (
    <View style={{ alignItems: 'flex-end', gap: 4 }}>
      <AppText variant="titleMd" color={level === 'NEGATIVE' || level === 'OUT' ? 'danger' : 'onSurface'}>
        {formatNumber(item.stockQuantity)}
      </AppText>
      {badge ? <Badge label={badge.label} tone={badge.tone} icon={badge.icon} /> : null}
    </View>
  );
  const open = () => router.push({ pathname: '/stock-article', params: { id: item.id } });
  return badge ? (
    <ListRow icon={badge.icon} status={badge.tone} title={item.name} subtitle={subtitle} right={right} onPress={open} />
  ) : (
    <ListRow icon="inventory-2" title={item.name} subtitle={subtitle} right={right} onPress={open} />
  );
}
