/**
 * Mouvement de stock saisi à la main (`?id=&type=ENTRY|LOSS|INVENTORY`) : quantité, motif
 * facultatif (suggestions en un toucher), aperçu « avant → après ». Daté de maintenant ; le
 * choix d'une autre date arrivera plus tard.
 */
import { recordInventory, recordStockEntry, recordStockLoss, type Item } from '@link/core';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { useItem } from '../../data/catalog';
import { refreshStock } from '../../data/stock';
import { stockAfter, type ManualMovement } from '../../features/stock/stock';
import { fill, texts } from '../../i18n';
import { toDisplayError } from '../../lib/errors';
import { formatNumber } from '../../lib/format';
import { useCore } from '../../providers/CoreProvider';
import { useSignedIn } from '../../providers/SessionProvider';
import { SPACE } from '../../theme/tokens';
import { AmountField } from '../../ui/AmountField';
import { AppText } from '../../ui/AppText';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { Badge, Chip } from '../../ui/controls';
import { showToast } from '../../ui/dialog';
import { Icon } from '../../ui/Icon';
import { ListRow, showComingSoon } from '../../ui/layout';
import { LoadingScreen, QueryState } from '../../ui/loading';
import { FormError, Page } from '../../ui/Page';
import { TextField } from '../../ui/TextField';

const k = texts.stock;

const COPY: Record<ManualMovement, { title: string; intro: string; quantity: string; reasons: string[] }> = {
  ENTRY: { title: k.entryTitle, intro: k.entryIntro, quantity: k.quantityAdded, reasons: [k.reasonDelivery, k.reasonPurchase, k.reasonReturn] },
  LOSS: { title: k.lossTitle, intro: k.lossIntro, quantity: k.quantityLost, reasons: [k.reasonBroken, k.reasonExpired, k.reasonTheft, k.reasonInternal] },
  INVENTORY: { title: k.inventoryTitle, intro: k.inventoryIntro, quantity: k.quantityCounted, reasons: [] },
};

export default function MouvementStock() {
  const params = useLocalSearchParams<{ id: string; type?: string }>();
  const type: ManualMovement = params.type === 'LOSS' || params.type === 'INVENTORY' ? params.type : 'ENTRY';
  const item = useItem(params.id);
  return (
    <QueryState query={item} loading={<LoadingScreen />} fullScreen>
      {(loaded) => <MovementForm item={loaded} type={type} />}
    </QueryState>
  );
}

function MovementForm({ item, type }: { item: Item; type: ManualMovement }) {
  const ctx = useCore();
  const { actor } = useSignedIn();
  const queryClient = useQueryClient();
  const copy = COPY[type];
  const [quantity, setQuantity] = useState<number | null>(null);
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);

  const save = useMutation({
    mutationFn: () => {
      const input = { reason: reason.trim() || null };
      if (type === 'ENTRY') return recordStockEntry(ctx, actor, item.id, { ...input, quantity: quantity! });
      if (type === 'LOSS') return recordStockLoss(ctx, actor, item.id, { ...input, quantity: quantity! });
      return recordInventory(ctx, actor, item.id, { ...input, countedQuantity: quantity! });
    },
    onSuccess: async (stock) => {
      await refreshStock(queryClient);
      router.back();
      showToast(fill(k.saved, { count: formatNumber(stock) }));
    },
  });

  const submit = () => {
    if (quantity == null) return setError(k.requiredQuantity);
    if (type !== 'INVENTORY' && quantity < 1) return setError(k.positiveQuantity);
    save.mutate();
  };

  return (
    <Page
      title={`${copy.title} · ${item.name}`}
      onBack={() => router.back()}
      backIcon="close"
      footer={
        <>
          <FormError message={save.error ? toDisplayError(save.error).message : null} />
          <Button label={k.save} icon="check" onPress={submit} loading={save.isPending} block size="lg" />
        </>
      }
    >
      <AppText variant="bodyMd" color="onSurfaceVariant">
        {copy.intro}
      </AppText>
      <AmountField label={copy.quantity} unit={k.units} value={quantity} onChange={(v) => (setQuantity(v), setError(null))} error={error} autoFocus />
      <AppText variant="titleMd">
        {fill(k.preview, {
          before: formatNumber(item.stockQuantity),
          after: quantity == null ? '…' : formatNumber(stockAfter(item.stockQuantity, type, quantity)),
        })}
      </AppText>

      {type === 'INVENTORY' ? (
        <Card>
          <View style={{ flexDirection: 'row', gap: SPACE.xs }}>
            <Icon name="info-outline" size={20} color="info" />
            <AppText variant="bodyMd" color="info" style={{ flex: 1 }}>
              {k.inventoryHint}
            </AppText>
          </View>
        </Card>
      ) : null}

      <View style={{ gap: SPACE.sm }}>
        {copy.reasons.length ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: SPACE.xs }}>
            {copy.reasons.map((label) => (
              <Chip key={label} label={label} selected={reason.trim() === label} onPress={() => setReason(reason.trim() === label ? '' : label)} />
            ))}
          </View>
        ) : null}
        <TextField label={k.reason} value={reason} onChangeText={setReason} autoCapitalize="sentences" maxLength={300} />
      </View>

      <Card style={{ paddingVertical: SPACE.xs }}>
        <ListRow icon="schedule" title={k.date} subtitle={k.dateLater} right={<Badge label={texts.common.comingSoon} icon="schedule" />} onPress={showComingSoon} />
      </Card>
    </Page>
  );
}
