/**
 * Fiche d'un produit ou d'un service : création (`type`) ou modification (`type` + `id`).
 * Le prix d'achat (produits) n'est visible que du boss. Un article n'est jamais supprimé :
 * on l'archive (il n'est plus proposé à la vente mais reste dans l'historique).
 */
import { createProduct, createService, setItemArchived, setPurchasePrice, updateItem, type Item, type ItemType } from '@link/core';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { refreshItems, useCategories, useItem, usePurchasePrices } from '../../data/catalog';
import { fill, texts } from '../../i18n';
import { toDisplayError } from '../../lib/errors';
import { formatFCFA, formatNumber, formatPercent } from '../../lib/format';
import { maxLength, required } from '../../lib/validation';
import { useCore } from '../../providers/CoreProvider';
import { useSignedIn } from '../../providers/SessionProvider';
import { SPACE } from '../../theme/tokens';
import { AmountField } from '../../ui/AmountField';
import { AppText } from '../../ui/AppText';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { Badge, Chip } from '../../ui/controls';
import { confirm, showToast } from '../../ui/dialog';
import { Icon } from '../../ui/Icon';
import { ListRow, showComingSoon, SwitchRow } from '../../ui/layout';
import { LoadingScreen, QueryState } from '../../ui/loading';
import { FormError, Page } from '../../ui/Page';
import { TextField } from '../../ui/TextField';

type Field = 'name' | 'categoryId' | 'referencePrice' | 'purchasePrice' | 'internalRef' | 'durationMinutes' | 'description';

const k = texts.catalog;
const CORE_LABELS: Record<string, string> = {
  name: k.name,
  referencePrice: k.referencePrice,
  purchasePrice: k.purchasePrice,
  internalRef: k.internalRef,
  durationMinutes: k.duration,
  description: k.description,
  categoryId: k.category,
};
const FIELDS: readonly string[] = Object.keys(CORE_LABELS);

export default function ArticleScreen() {
  const params = useLocalSearchParams<{ type?: string; id?: string }>();
  const type: ItemType = params.type === 'SERVICE' ? 'SERVICE' : 'PRODUCT';
  const item = useItem(params.id);
  const prices = usePurchasePrices();
  if (!params.id) return <ArticleForm type={type} />;
  if (prices.isLoading) return <LoadingScreen />;
  return (
    <QueryState query={item} loading={<LoadingScreen />} fullScreen>
      {(loaded) => <ArticleForm type={loaded.type} item={loaded} purchasePrice={prices.data?.[loaded.id] ?? null} />}
    </QueryState>
  );
}

function ArticleForm({ type, item, purchasePrice: initialPurchasePrice = null }: { type: ItemType; item?: Item; purchasePrice?: number | null }) {
  const ctx = useCore();
  const { actor } = useSignedIn();
  const queryClient = useQueryClient();
  const isProduct = type === 'PRODUCT';
  const isBoss = actor.role === 'BOSS';
  const categories = (useCategories().data ?? []).filter((c) => c.appliesTo === 'BOTH' || c.appliesTo === type);

  const [name, setName] = useState(item?.name ?? '');
  const [categoryId, setCategoryId] = useState<string | null>(item?.categoryId ?? null);
  const [referencePrice, setReferencePrice] = useState<number | null>(item?.referencePrice ?? null);
  const [purchasePrice, setPurchasePriceValue] = useState<number | null>(initialPurchasePrice);
  const [internalRef, setInternalRef] = useState(item?.internalRef ?? '');
  const [duration, setDuration] = useState<number | null>(item?.durationMinutes ?? null);
  const [description, setDescription] = useState(item?.description ?? '');
  const [isFavorite, setIsFavorite] = useState(item?.isFavorite ?? false);
  const [errors, setErrors] = useState<Partial<Record<Field, string | null>>>({});
  const [formError, setFormError] = useState<string | null>(null);

  const clearError = (field: Field) => setErrors((e) => (e[field] ? { ...e, [field]: null } : e));

  const save = useMutation({
    mutationFn: async () => {
      const common = { name, categoryId, referencePrice: referencePrice ?? 0, description, isFavorite };
      if (!item) {
        return isProduct
          ? createProduct(ctx, actor, { ...common, internalRef, purchasePrice })
          : createService(ctx, actor, { ...common, durationMinutes: duration });
      }
      const saved = await updateItem(ctx, actor, item.id, isProduct ? { ...common, internalRef } : { ...common, durationMinutes: duration });
      if (isProduct && isBoss && purchasePrice !== initialPurchasePrice) await setPurchasePrice(ctx, actor, item.id, purchasePrice);
      return saved;
    },
    onSuccess: async () => {
      await refreshItems(queryClient);
      router.back();
      showToast(k.saved);
    },
    onError: (error) => {
      const { message, field } = toDisplayError(error, CORE_LABELS);
      if (field && FIELDS.includes(field)) setErrors({ [field]: message });
      else setFormError(message);
    },
  });

  const archive = useMutation({
    mutationFn: (archived: boolean) => setItemArchived(ctx, actor, item!.id, archived),
    onSuccess: async (saved) => {
      await refreshItems(queryClient);
      router.back();
      showToast({ message: saved.isArchived ? k.archivedToast : k.unarchivedToast, icon: saved.isArchived ? 'archive' : 'unarchive', tone: 'neutral' });
    },
    onError: (error) => setFormError(toDisplayError(error).message),
  });

  const submit = () => {
    setFormError(null);
    const found: Partial<Record<Field, string | null>> = {
      name: required(name, k.requiredName) ?? maxLength(name, 100),
      referencePrice: referencePrice == null ? k.requiredPrice : null,
      internalRef: isProduct ? maxLength(internalRef, 50) : null,
      durationMinutes: !isProduct && duration != null && (duration < 1 || duration > 1440) ? k.durationError : null,
      description: maxLength(description, 1000),
    };
    setErrors(found);
    if (!Object.values(found).some(Boolean)) save.mutate();
  };

  const confirmArchive = async () => {
    const ok = await confirm({ title: fill(k.archiveTitle, { name: item!.name }), message: k.archiveDetail, confirmLabel: k.archive, icon: 'archive' });
    if (ok) archive.mutate(true);
  };

  const margin = referencePrice != null && purchasePrice != null ? referencePrice - purchasePrice : null;
  const title = item ? (isProduct ? k.editProduct : k.editService) : isProduct ? k.newProduct : k.newService;

  return (
    <Page
      title={title}
      onBack={() => router.back()}
      backIcon="close"
      footer={
        <>
          <FormError message={formError} />
          <Button label={item ? k.save : k.create} icon="check" onPress={submit} loading={save.isPending} disabled={archive.isPending} block size="lg" />
        </>
      }
    >
      {item?.isArchived ? (
        <View style={{ flexDirection: 'row', gap: SPACE.xs, alignItems: 'center' }}>
          <Badge label={k.archivedBadge} icon="archive" />
          <AppText variant="bodySm" color="onSurfaceVariant" style={{ flex: 1 }}>
            {k.archivedInfo}
          </AppText>
        </View>
      ) : null}

      <TextField
        label={k.name}
        value={name}
        onChangeText={(v) => (setName(v), clearError('name'))}
        error={errors.name}
        autoCapitalize="sentences"
        autoFocus={!item}
      />

      <View style={{ gap: SPACE.xs }}>
        <AppText variant="labelMd" color={errors.categoryId ? 'danger' : 'onSurfaceVariant'}>
          {k.category}
        </AppText>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: SPACE.xs }}>
          <Chip label={k.noCategory} selected={categoryId === null} onPress={() => setCategoryId(null)} />
          {categories.map((c) => (
            <Chip key={c.id} label={c.name} selected={categoryId === c.id} onPress={() => (setCategoryId(c.id), clearError('categoryId'))} />
          ))}
          <Button label={k.newCategoryChip} icon="add" variant="text" size="sm" onPress={() => router.push({ pathname: '/categorie', params: { scope: type } })} />
        </View>
        {errors.categoryId ? (
          <AppText variant="bodySm" color="danger">
            {errors.categoryId}
          </AppText>
        ) : null}
      </View>

      <AmountField
        label={k.referencePrice}
        value={referencePrice}
        onChange={(v) => (setReferencePrice(v), clearError('referencePrice'))}
        error={errors.referencePrice}
        helper={k.referencePriceHelper}
      />

      {isProduct && isBoss ? (
        <View style={{ gap: SPACE.xs }}>
          <AmountField
            label={k.purchasePrice}
            value={purchasePrice}
            onChange={(v) => (setPurchasePriceValue(v), clearError('purchasePrice'))}
            error={errors.purchasePrice}
            helper={k.purchasePriceHelper}
          />
          {margin != null ? (
            <View style={{ flexDirection: 'row', gap: SPACE.xs, alignItems: 'center' }}>
              <Icon name={margin < 0 ? 'warning-amber' : 'trending-up'} size={18} color={margin < 0 ? 'warning' : 'onSurfaceVariant'} />
              <AppText variant="bodySm" color={margin < 0 ? 'warning' : 'onSurfaceVariant'} style={{ flex: 1 }}>
                {margin < 0
                  ? k.negativeMargin
                  : fill(k.margin, { amount: formatFCFA(margin), percent: referencePrice ? formatPercent((margin / referencePrice) * 100) : '—' })}
              </AppText>
            </View>
          ) : null}
        </View>
      ) : null}

      {isProduct ? (
        <TextField label={k.internalRef} value={internalRef} onChangeText={(v) => (setInternalRef(v), clearError('internalRef'))} error={errors.internalRef} autoCapitalize="characters" autoCorrect={false} />
      ) : (
        <AmountField label={k.duration} unit={k.durationUnit} value={duration} onChange={(v) => (setDuration(v), clearError('durationMinutes'))} error={errors.durationMinutes} />
      )}

      <TextField label={k.description} value={description} onChangeText={(v) => (setDescription(v), clearError('description'))} error={errors.description} multiline autoCapitalize="sentences" />

      <SwitchRow title={k.favorite} detail={k.favoriteDetail} value={isFavorite} onChange={setIsFavorite} />

      <Card>
        <View style={{ gap: SPACE['2xs'] }}>
          <ListRow icon="photo-camera" title={k.photo} right={<Badge label={texts.common.comingSoon} icon="schedule" />} onPress={showComingSoon} />
          {isProduct && isBoss ? (
            item ? (
              <ListRow
                icon="inventory"
                title={k.stock}
                subtitle={item.isStockTracked ? fill(texts.stock.quantity, { count: formatNumber(item.stockQuantity) }) : k.stockDetail}
                onPress={() => router.push({ pathname: '/stock-article', params: { id: item.id } })}
              />
            ) : (
              <ListRow icon="inventory" title={k.stock} subtitle={k.stockAfterSave} />
            )
          ) : null}
        </View>
      </Card>

      {item ? (
        item.isArchived ? (
          <Button label={k.unarchive} icon="unarchive" variant="outline" onPress={() => archive.mutate(false)} loading={archive.isPending} />
        ) : (
          <Button label={k.archive} icon="archive" variant="outline" onPress={confirmArchive} loading={archive.isPending} />
        )
      ) : null}
    </Page>
  );
}
