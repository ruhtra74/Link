/**
 * Saisie d'une vente : « + Vente » (produits d'abord) ou « + Service » (services d'abord).
 * Le sélecteur Produits / Services permet d'ajouter l'autre type dans la même opération.
 *
 * 1. Catalogue en tuiles (favoris en premier) : un toucher ajoute l'article.
 * 2. Récapitulatif : quantités, prix négociés, total encaissé ajusté, mode de paiement,
 *    client (facultatif), note — puis « Encaisser ».
 */
import { createSale, type Customer, type Item, type ItemType } from '@link/core';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useReducer, useState } from 'react';
import { BackHandler, View } from 'react-native';

import { catalogKeys, useItems, usePaymentMethods } from '../../data/catalog';
import { useOpenFiscalYear } from '../../data/queries';
import { cartReducer, cartTotals, emptyCart, quantityOf, toSaleInput } from '../../features/sale/cart';
import { CartLineRow, CustomerPicker, ItemTile, PaymentPicker } from '../../features/sale/components';
import { fill, texts } from '../../i18n';
import { toDisplayError } from '../../lib/errors';
import { formatFCFA } from '../../lib/format';
import { useCore } from '../../providers/CoreProvider';
import { useSignedIn } from '../../providers/SessionProvider';
import { SPACE } from '../../theme/tokens';
import { AmountField } from '../../ui/AmountField';
import { AppText } from '../../ui/AppText';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { SegmentedControl, type SegmentOption } from '../../ui/controls';
import { confirm, showToast } from '../../ui/dialog';
import { EmptyState, SectionHeader, showComingSoon, SwitchRow } from '../../ui/layout';
import { ListSkeleton, LoadingScreen, QueryState } from '../../ui/loading';
import { FormError, Page } from '../../ui/Page';
import { SearchField } from '../../ui/SearchField';
import { TextField } from '../../ui/TextField';

const t = texts.sale;

export default function VenteScreen() {
  const openYear = useOpenFiscalYear();
  const startType: ItemType = useLocalSearchParams<{ type?: string }>().type === 'SERVICE' ? 'SERVICE' : 'PRODUCT';
  if (openYear.isPending) return <LoadingScreen />;
  if (openYear.data === null) {
    return (
      <Page title={startType === 'PRODUCT' ? t.newSale : t.newService} onBack={() => router.back()} backIcon="close">
        <EmptyState
          icon="event-busy"
          title={t.noYearTitle}
          detail={t.noYearDetail}
          action={<Button label={texts.fiscalYear.open} icon="event-available" onPress={() => router.replace('/nouvel-exercice')} />}
        />
      </Page>
    );
  }
  return <SaleEntry startType={startType} />;
}

function SaleEntry({ startType }: { startType: ItemType }) {
  const ctx = useCore();
  const { actor } = useSignedIn();
  const queryClient = useQueryClient();
  const [cart, dispatch] = useReducer(cartReducer, emptyCart);
  const [step, setStep] = useState<'catalog' | 'checkout'>('catalog');
  const [type, setType] = useState<ItemType>(startType);
  const [search, setSearch] = useState('');
  const [paymentMethodId, setPaymentMethodId] = useState<string | null>(null);
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [note, setNote] = useState('');
  const [adjusting, setAdjusting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const items = useItems({ type, search: search.trim() || undefined });
  const methods = usePaymentMethods();
  const totals = cartTotals(cart);
  const title = startType === 'PRODUCT' ? t.newSale : t.newService;

  // Espèces (ou le seul mode existant) proposé d'office.
  useEffect(() => {
    if (paymentMethodId || !methods.data?.length) return;
    const cash = methods.data.find((m) => m.name.toLowerCase().startsWith('esp')) ?? (methods.data.length === 1 ? methods.data[0] : undefined);
    if (cash) setPaymentMethodId(cash.id);
    // Seulement au premier chargement des modes de paiement (le choix de l'utilisateur prime ensuite).
  }, [methods.data]);

  const leave = async () => {
    if (cart.lines.length > 0) {
      const ok = await confirm({ title: t.discardTitle, message: t.discardDetail, confirmLabel: t.discard, cancelLabel: t.keep, destructive: true, icon: 'remove-shopping-cart' });
      if (!ok) return;
    }
    router.back();
  };

  // Bouton retour d'Android : du récapitulatif, revenir au catalogue ; du catalogue, confirmer l'abandon.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (step === 'checkout') setStep('catalog');
      else void leave();
      return true;
    });
    return () => sub.remove();
  });

  const save = useMutation({
    mutationFn: () => createSale(ctx, actor, toSaleInput(cart, { customerId: customer?.id ?? null, paymentMethodId, note })),
    onSuccess: async (sale) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['sales'] }),
        queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
        queryClient.invalidateQueries({ queryKey: catalogKeys.items }),
      ]);
      router.back();
      showToast(fill(t.saved, { amount: formatFCFA(sale.totalAmount) }));
    },
    onError: (error) => setFormError(toDisplayError(error).message),
  });

  const countLabel = fill(totals.count > 1 ? t.itemCountPlural : t.itemCount, { count: totals.count });
  const typeOptions: SegmentOption<ItemType>[] = [
    { value: 'PRODUCT', label: withCount(t.products, cart.lines.filter((l) => l.type === 'PRODUCT').length), icon: 'inventory-2' },
    { value: 'SERVICE', label: withCount(t.services, cart.lines.filter((l) => l.type === 'SERVICE').length), icon: 'content-cut' },
  ];

  if (step === 'catalog') {
    return (
      <Page
        title={title}
        onBack={() => void leave()}
        backIcon="close"
        right={<Button label={t.burst} icon="bolt" variant="text" size="sm" onPress={showComingSoon} />}
        footer={
          cart.lines.length === 0 ? (
            <AppText variant="bodyMd" color="onSurfaceVariant" align="center" style={{ paddingVertical: SPACE.sm }}>
              {t.tapToAdd}
            </AppText>
          ) : (
            <Button label={`${t.continue} · ${countLabel} · ${formatFCFA(totals.linesTotal)}`} icon="arrow-forward" onPress={() => setStep('checkout')} block size="lg" />
          )
        }
      >
        <SegmentedControl<ItemType> value={type} onChange={(v) => (setType(v), setSearch(''))} options={typeOptions} />
        <SearchField value={search} onChangeText={setSearch} placeholder={type === 'PRODUCT' ? t.searchProducts : t.searchServices} />
        <QueryState query={items} loading={<ListSkeleton />}>
          {(list) =>
            list.length === 0 ? (
              search.trim() ? (
                <EmptyState icon="search-off" title={texts.catalog.noResult} detail={texts.catalog.noResultDetail} />
              ) : (
                <EmptyState
                  icon={type === 'PRODUCT' ? 'inventory-2' : 'home-repair-service'}
                  title={type === 'PRODUCT' ? t.emptyProducts : t.emptyServices}
                  detail={t.emptyCatalogDetail}
                  action={
                    <Button
                      label={type === 'PRODUCT' ? t.addProduct : t.addService}
                      icon="add"
                      variant="tonal"
                      onPress={() => router.push({ pathname: '/article', params: { type } })}
                    />
                  }
                />
              )
            ) : (
              <TileGrid items={list} quantity={(id) => quantityOf(cart, id)} onAdd={(item) => dispatch({ type: 'add', item })} />
            )
          }
        </QueryState>
      </Page>
    );
  }

  return (
    <Page
      title={t.summary}
      onBack={() => setStep('catalog')}
      footer={
        <>
          <FormError message={formError} />
          <Button
            label={fill(t.save, { amount: formatFCFA(totals.total) })}
            icon="check"
            onPress={() => (setFormError(null), save.mutate())}
            loading={save.isPending}
            disabled={cart.lines.length === 0}
            block
            size="lg"
          />
        </>
      }
    >
      <Card>
        <View style={{ gap: SPACE['2xs'] }}>
          {cart.lines.map((line) => (
            <CartLineRow
              key={line.itemId}
              line={line}
              onQuantity={(quantity) => dispatch({ type: 'setQuantity', itemId: line.itemId, quantity })}
              onPrice={(unitPrice) => dispatch({ type: 'setUnitPrice', itemId: line.itemId, unitPrice })}
            />
          ))}
          <Button label={t.addMore} icon="add" variant="text" size="sm" onPress={() => setStep('catalog')} style={{ alignSelf: 'flex-start' }} />
        </View>
      </Card>

      <Card>
        <View style={{ gap: SPACE.sm }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <AppText variant="bodyMd" color="onSurfaceVariant">
              {t.linesTotal}
            </AppText>
            <AppText variant="titleMd">{formatFCFA(totals.linesTotal)}</AppText>
          </View>
          <SwitchRow
            title={t.adjustTotal}
            detail={t.adjustTotalDetail}
            value={adjusting}
            onChange={(on) => {
              setAdjusting(on);
              dispatch({ type: 'setTotal', total: on ? totals.linesTotal : null });
            }}
          />
          {adjusting ? (
            <AmountField
              label={t.totalReceived}
              value={cart.totalOverride}
              onChange={(v) => dispatch({ type: 'setTotal', total: v ?? 0 })}
              helper={
                totals.adjustment < 0
                  ? fill(t.discount, { amount: formatFCFA(-totals.adjustment) })
                  : totals.adjustment > 0
                    ? fill(t.surcharge, { amount: formatFCFA(totals.adjustment) })
                    : undefined
              }
            />
          ) : null}
        </View>
      </Card>

      <View style={{ gap: SPACE.sm }}>
        <SectionHeader title={t.payment} />
        <PaymentPicker methods={methods.data ?? []} value={paymentMethodId} onChange={setPaymentMethodId} />
      </View>

      <View style={{ gap: SPACE.sm }}>
        <SectionHeader title={t.customer} />
        <CustomerPicker value={customer} onChange={setCustomer} />
      </View>

      <TextField label={t.note} value={note} onChangeText={setNote} multiline autoCapitalize="sentences" maxLength={500} />
    </Page>
  );
}

const withCount = (label: string, n: number) => (n > 0 ? `${label} (${n})` : label);

/** Tuiles sur deux colonnes. */
function TileGrid({ items, quantity, onAdd }: { items: Item[]; quantity: (id: string) => number; onAdd: (item: Item) => void }) {
  const rows: Item[][] = [];
  for (let i = 0; i < items.length; i += 2) rows.push(items.slice(i, i + 2));
  return (
    <View style={{ gap: SPACE.sm }}>
      {rows.map((row) => (
        <View key={row[0]!.id} style={{ flexDirection: 'row', gap: SPACE.sm }}>
          {row.map((item) => (
            <ItemTile key={item.id} item={item} quantity={quantity(item.id)} onPress={() => onAdd(item)} />
          ))}
          {row.length === 1 ? <View style={{ flex: 1 }} /> : null}
        </View>
      ))}
    </View>
  );
}
