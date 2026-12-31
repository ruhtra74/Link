/**
 * Stock d'un produit (`?id=`).
 * - Non suivi : quantité de départ et seuil, puis « Suivre le stock ».
 * - Suivi : quantité et niveau, Entrée / Perte / Comptage, seuil d'alerte, mouvements qui
 *   expliquent le stock (une vente ouvre son détail), « Arrêter le suivi ».
 * « Fiche produit » (en-tête) ouvre la fiche du produit : nom, prix, prix d'achat…
 */
import { disableStockTracking, enableStockTracking, setStockAlertThreshold, type Item, type StockMovement, type StockMovementType } from '@link/core';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useItem, usePurchasePrices } from '../../data/catalog';
import { useCompany } from '../../data/queries';
import { refreshStock, usePagedStockMovements } from '../../data/stock';
import { movementDelta, stockLevel } from '../../features/stock/stock';
import { fill, texts } from '../../i18n';
import { toDisplayError } from '../../lib/errors';
import { formatDate, formatFCFA, formatNumber, formatTime } from '../../lib/format';
import { useCore } from '../../providers/CoreProvider';
import { useSignedIn } from '../../providers/SessionProvider';
import { useColors } from '../../theme/ThemeProvider';
import { SPACE } from '../../theme/tokens';
import { AmountField } from '../../ui/AmountField';
import { AppText } from '../../ui/AppText';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { Badge } from '../../ui/controls';
import { confirm, showToast } from '../../ui/dialog';
import { Icon, type IconName } from '../../ui/Icon';
import { EmptyState, SectionHeader } from '../../ui/layout';
import { ListSkeleton, LoadingScreen, QueryState } from '../../ui/loading';
import { FormError, Page } from '../../ui/Page';
import { PagedList } from '../../ui/PagedList';

const k = texts.stock;

export default function StockArticle() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const item = useItem(id);
  const company = useCompany();
  return (
    <QueryState query={item} loading={<LoadingScreen />} fullScreen>
      {(loaded) =>
        company.data && !company.data.stockEnabled ? (
          <Page {...pageProps(loaded)}>
            <EmptyState
              icon="inventory"
              title={k.disabledTitle}
              detail={k.disabledDetail}
              action={<Button label={k.enable} icon="arrow-forward" variant="tonal" onPress={() => router.replace('/stock')} />}
            />
          </Page>
        ) : loaded.isStockTracked ? (
          <Tracked item={loaded} />
        ) : (
          <EnableForm item={loaded} />
        )
      }
    </QueryState>
  );
}

/** En-tête commun : nom du produit, retour, lien vers la fiche produit. */
const pageProps = (item: Item) => ({
  title: item.name,
  onBack: () => router.back(),
  right: <Button label={k.productSheet} icon="edit" variant="text" size="sm" onPress={() => openProduct(item.id)} />,
});

const openProduct = (id: string) => router.push({ pathname: '/article', params: { type: 'PRODUCT', id } });

/** Début du suivi : quantité de départ (comptage) et seuil facultatif. */
function EnableForm({ item }: { item: Item }) {
  const ctx = useCore();
  const { actor } = useSignedIn();
  const queryClient = useQueryClient();
  const [initial, setInitial] = useState<number | null>(null);
  const [threshold, setThreshold] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const enable = useMutation({
    mutationFn: () => enableStockTracking(ctx, actor, item.id, { initialQuantity: initial ?? 0, alertThreshold: threshold }),
    onSuccess: async () => {
      await refreshStock(queryClient);
      showToast(fill(k.trackingStarted, { name: item.name }));
    },
  });
  const submit = () => {
    if (initial == null) return setError(k.requiredQuantity);
    enable.mutate();
  };
  return (
    <Page
      {...pageProps(item)}
      footer={
        <>
          <FormError message={enable.error ? toDisplayError(enable.error).message : null} />
          <Button label={k.startTracking} icon="inventory" onPress={submit} loading={enable.isPending} block size="lg" />
        </>
      }
    >
      <AppText variant="bodyMd" color="onSurfaceVariant">
        {k.enableIntro}
      </AppText>
      <AmountField label={k.initialQuantity} unit={k.units} value={initial} onChange={(v) => (setInitial(v), setError(null))} error={error} autoFocus />
      <AmountField label={k.alertThreshold} unit={k.units} value={threshold} onChange={setThreshold} helper={k.alertThresholdHelper} />
    </Page>
  );
}

const LEVEL_TEXT = { LOW: k.levelLow, OUT: k.levelOut, NEGATIVE: k.levelNegative } as const;

function Tracked({ item }: { item: Item }) {
  const ctx = useCore();
  const { actor } = useSignedIn();
  const queryClient = useQueryClient();
  const movements = usePagedStockMovements(item.id);
  const prices = usePurchasePrices();
  const purchasePrice = prices.data?.[item.id];
  const level = stockLevel(item);
  const [threshold, setThreshold] = useState<number | null>(item.stockAlertThreshold);
  const thresholdChanged = threshold !== item.stockAlertThreshold;

  const saveThreshold = useMutation({
    mutationFn: () => setStockAlertThreshold(ctx, actor, item.id, threshold),
    onSuccess: async () => {
      await refreshStock(queryClient);
      showToast(k.thresholdSaved);
    },
  });
  const disable = useMutation({
    mutationFn: () => disableStockTracking(ctx, actor, item.id),
    onSuccess: async () => {
      await refreshStock(queryClient);
      router.back();
      showToast(k.disabled);
    },
  });
  const askDisable = async () => {
    const ok = await confirm({ title: k.disableTitle, message: k.disableDetail, confirmLabel: k.disable, cancelLabel: texts.common.cancel, destructive: true, icon: 'inventory' });
    if (ok) disable.mutate();
  };
  const move = (type: 'ENTRY' | 'LOSS' | 'INVENTORY') => router.push({ pathname: '/mouvement-stock', params: { id: item.id, type } });
  const error = saveThreshold.error ?? disable.error;

  return (
    <Page {...pageProps(item)}>
      <Card hero>
        <View style={{ gap: SPACE.xs }}>
          <AppText variant="overline" color="onHeroVariant">
            {k.current.toUpperCase()}
          </AppText>
          <AppText variant="display" color="onHero">
            {`${formatNumber(item.stockQuantity)} ${k.units}`}
          </AppText>
          <View style={styles.inline}>
            {level !== 'OK' ? <Badge label={LEVEL_TEXT[level]} tone={level === 'LOW' ? 'warning' : 'danger'} icon={level === 'LOW' ? 'warning-amber' : 'error-outline'} /> : null}
            <AppText variant="bodyMd" color="onHeroVariant">
              {item.stockAlertThreshold != null ? fill(k.threshold, { count: item.stockAlertThreshold }) : k.noThreshold}
            </AppText>
          </View>
          {purchasePrice != null ? (
            <AppText variant="bodyMd" color="onHeroVariant">
              {fill(k.itemValue, { amount: formatFCFA(Math.max(0, item.stockQuantity) * purchasePrice), price: formatFCFA(purchasePrice) })}
            </AppText>
          ) : null}
        </View>
      </Card>

      {/* Sans prix d'achat, le produit n'entre pas dans la valeur du stock : lien vers sa fiche. */}
      {prices.isSuccess && purchasePrice == null ? (
        <Card>
          <View style={{ gap: SPACE.sm }}>
            <View style={[styles.inline, { alignItems: 'flex-start', flexWrap: 'nowrap' }]}>
              <Icon name="info-outline" size={20} color="info" />
              <AppText variant="bodyMd" color="info" style={{ flex: 1 }}>
                {k.noPurchasePrice}
              </AppText>
            </View>
            <Button label={k.addPurchasePrice} icon="edit" variant="outline" size="sm" onPress={() => openProduct(item.id)} style={{ alignSelf: 'flex-start' }} />
          </View>
        </Card>
      ) : null}

      {/* Trois actions de même rang : boutons tonaux identiques. */}
      <View style={styles.actions}>
        <Button label={k.entry} icon="add" variant="tonal" onPress={() => move('ENTRY')} style={{ flex: 1, paddingHorizontal: SPACE.xs }} />
        <Button label={k.loss} icon="remove" variant="tonal" onPress={() => move('LOSS')} style={{ flex: 1, paddingHorizontal: SPACE.xs }} />
        <Button label={k.inventory} icon="fact-check" variant="tonal" onPress={() => move('INVENTORY')} style={{ flex: 1, paddingHorizontal: SPACE.xs }} />
      </View>

      <Card>
        <View style={{ gap: SPACE.sm }}>
          <AmountField label={k.alertThreshold} unit={k.units} value={threshold} onChange={setThreshold} helper={k.alertThresholdHelper} />
          {thresholdChanged ? (
            <Button label={k.saveThreshold} icon="check" variant="outline" size="sm" onPress={() => saveThreshold.mutate()} loading={saveThreshold.isPending} style={{ alignSelf: 'flex-start' }} />
          ) : null}
        </View>
      </Card>

      <View style={{ gap: SPACE.sm }}>
        <SectionHeader title={k.movements} />
        {/* Changer de page garde la position : la liste est en bas de la fiche. */}
        <PagedList
          paged={movements}
          loading={<ListSkeleton rows={3} />}
          empty={
            <AppText variant="bodyMd" color="onSurfaceVariant">
              {k.noMovements}
            </AppText>
          }
        >
          {(list) => (
            <Card style={{ paddingVertical: SPACE.xs, paddingHorizontal: 0 }}>
              {list.map((m, i) => (
                <MovementRow key={m.id} movement={m} first={i === 0} />
              ))}
            </Card>
          )}
        </PagedList>
      </View>

      <FormError message={error ? toDisplayError(error).message : null} />
      <Button label={k.disable} icon="block" variant="outline" onPress={() => void askDisable()} loading={disable.isPending} style={{ alignSelf: 'center' }} />
    </Page>
  );
}

const MOVEMENT: Record<StockMovementType, { label: string; icon: IconName }> = {
  SALE: { label: k.movementSale, icon: 'point-of-sale' },
  SALE_CORRECTION: { label: k.movementSaleCorrection, icon: 'edit' },
  ENTRY: { label: k.movementEntry, icon: 'add-box' },
  LOSS: { label: k.movementLoss, icon: 'remove-circle-outline' },
  INVENTORY: { label: k.movementInventory, icon: 'fact-check' },
};

/** Mouvement : type et motif, date ; variation à droite (une vente ouvre son détail). */
function MovementRow({ movement, first }: { movement: StockMovement; first: boolean }) {
  const c = useColors();
  const look = MOVEMENT[movement.type];
  const delta = movement.quantityDelta ?? 0;
  const saleId = movement.saleId;
  return (
    <Pressable
      onPress={saleId ? () => router.push({ pathname: '/vente-detail', params: { id: saleId } }) : undefined}
      disabled={!saleId}
      accessibilityRole={saleId ? 'button' : undefined}
      android_ripple={saleId ? { color: `${c.onSurface}14` } : undefined}
      style={[styles.movement, !first && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.outlineVariant }]}
    >
      <Icon name={look.icon} color="onSurfaceVariant" />
      <View style={{ flex: 1, gap: 2 }}>
        <AppText variant="titleMd" numberOfLines={1}>
          {movement.reason ? `${look.label} · ${movement.reason}` : look.label}
        </AppText>
        <AppText variant="bodySm" color="onSurfaceVariant">
          {`${formatDate(movement.occurredAt)} · ${formatTime(movement.occurredAt)}`}
        </AppText>
      </View>
      <AppText variant="titleMd" color={movement.type === 'INVENTORY' ? 'onSurface' : delta < 0 ? 'danger' : 'success'}>
        {movementDelta(movement)}
      </AppText>
      {saleId ? <Icon name="chevron-right" color="onSurfaceVariant" /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  inline: { flexDirection: 'row', alignItems: 'center', gap: SPACE.sm, flexWrap: 'wrap' },
  actions: { flexDirection: 'row', gap: SPACE.sm },
  movement: { flexDirection: 'row', alignItems: 'center', gap: SPACE.sm, paddingVertical: SPACE.sm, paddingHorizontal: SPACE.md },
});
