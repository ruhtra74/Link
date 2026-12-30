/**
 * Saisie d'une vente : « + Vente » (produits d'abord) ou « + Service » (services d'abord).
 * Le sélecteur Produits / Services permet d'ajouter l'autre type dans la même opération.
 *
 * 1. Catalogue en tuiles (favoris en premier) : un toucher ajoute l'article.
 * 2. Récapitulatif : quantités, prix négociés, total encaissé ajusté, mode de paiement,
 *    client (facultatif), note — puis « Encaisser ».
 *
 * Avec `?id=` : correction d'une vente enregistrée. Le récapitulatif s'ouvre pré-rempli ; seuls
 * les champs modifiés sont envoyés, avec un motif obligatoire si les articles ou le montant changent.
 */
import { correctSale, createSale, type Customer, type Item, type ItemType, type Sale } from '@link/core';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useReducer, useState } from 'react';
import { BackHandler, View } from 'react-native';

import { useCustomer, useItems, usePaymentMethods } from '../../data/catalog';
import { useOpenFiscalYear } from '../../data/queries';
import { refreshSales, useSale } from '../../data/sales';
import { cartFromSale, cartReducer, cartTotals, emptyCart, quantityOf, toCorrectionInput, toSaleInput } from '../../features/sale/cart';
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
import { ErrorState, ListSkeleton, LoadingScreen, QueryState } from '../../ui/loading';
import { FormError, Page } from '../../ui/Page';
import { SearchField } from '../../ui/SearchField';
import { TextField } from '../../ui/TextField';

const t = texts.sale;
const h = texts.history;

export default function VenteScreen() {
  const params = useLocalSearchParams<{ type?: string; id?: string }>();
  if (params.id) return <CorrectionScreen id={params.id} />;
  return <NewSaleScreen startType={params.type === 'SERVICE' ? 'SERVICE' : 'PRODUCT'} />;
}

function NewSaleScreen({ startType }: { startType: ItemType }) {
  const openYear = useOpenFiscalYear();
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

/** Correction : charge la vente (et son client) avant d'ouvrir la saisie pré-remplie. */
function CorrectionScreen({ id }: { id: string }) {
  const sale = useSale(id);
  const customer = useCustomer(sale.data?.customerId ?? undefined);
  const failed = sale.error ?? customer.error;
  if (failed) {
    return (
      <Page title={h.correctTitle} onBack={() => router.back()} backIcon="close">
        <ErrorState error={failed} title={h.notFound} onRetry={() => void (sale.refetch(), customer.refetch())} />
      </Page>
    );
  }
  if (!sale.data || (sale.data.customerId && !customer.data)) return <LoadingScreen />;
  return <SaleEntry startType={sale.data.lines[0]?.itemType ?? 'PRODUCT'} original={sale.data} initialCustomer={customer.data ?? null} />;
}

function SaleEntry({ startType, original, initialCustomer = null }: { startType: ItemType; original?: Sale; initialCustomer?: Customer | null }) {
  const ctx = useCore();
  const { actor } = useSignedIn();
  const queryClient = useQueryClient();
  const [cart, dispatch] = useReducer(cartReducer, original, (o) => (o ? cartFromSale(o) : emptyCart));
  const [step, setStep] = useState<'catalog' | 'checkout'>(original ? 'checkout' : 'catalog');
  const [type, setType] = useState<ItemType>(startType);
  const [search, setSearch] = useState('');
  const [paymentMethodId, setPaymentMethodId] = useState<string | null>(original?.paymentMethodId ?? null);
  const [customer, setCustomer] = useState<Customer | null>(initialCustomer);
  const [note, setNote] = useState(original?.note ?? '');
  const [adjusting, setAdjusting] = useState(original ? original.adjustment !== 0 : false);
  const [reason, setReason] = useState('');
  const [reasonError, setReasonError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const items = useItems({ type, search: search.trim() || undefined });
  // En correction, le mode d'origine reste proposé même s'il a été archivé depuis.
  const allMethods = usePaymentMethods(!!original);
  const methods = (allMethods.data ?? []).filter((m) => m.isActive || m.id === original?.paymentMethodId);
  const totals = cartTotals(cart);
  const title = original ? h.correctTitle : startType === 'PRODUCT' ? t.newSale : t.newService;
  const extra = { customerId: customer?.id ?? null, paymentMethodId, note };
  const draft = original ? toCorrectionInput(original, cart, extra) : null;

  // Nouvelle vente : Espèces (ou le seul mode existant) proposé d'office.
  useEffect(() => {
    if (original || paymentMethodId || !allMethods.data?.length) return;
    const active = allMethods.data.filter((m) => m.isActive);
    const cash = active.find((m) => m.name.toLowerCase().startsWith('esp')) ?? (active.length === 1 ? active[0] : undefined);
    if (cash) setPaymentMethodId(cash.id);
    // Seulement au premier chargement des modes de paiement (le choix de l'utilisateur prime ensuite).
  }, [allMethods.data]);

  const leave = async () => {
    const dirty = draft ? draft.changed : cart.lines.length > 0;
    if (dirty) {
      const ok = draft
        ? await confirm({ title: h.discardTitle, message: h.discardDetail, confirmLabel: h.discard, cancelLabel: h.keep, destructive: true, icon: 'edit-off' })
        : await confirm({ title: t.discardTitle, message: t.discardDetail, confirmLabel: t.discard, cancelLabel: t.keep, destructive: true, icon: 'remove-shopping-cart' });
      if (!ok) return;
    }
    router.back();
  };

  // Bouton retour d'Android. Nouvelle vente : du récapitulatif, revenir au catalogue ; du catalogue,
  // confirmer l'abandon. Correction : l'inverse (le récapitulatif est l'écran principal).
  const back = () => {
    if (step === 'checkout' && !original) setStep('catalog');
    else if (step === 'catalog' && original) setStep('checkout');
    else void leave();
  };
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      back();
      return true;
    });
    return () => sub.remove();
  });

  const save = useMutation({
    mutationFn: () =>
      original && draft
        ? correctSale(ctx, actor, original.id, { ...draft.input, reason: draft.financial ? reason.trim() : undefined })
        : createSale(ctx, actor, toSaleInput(cart, extra)),
    onSuccess: async (sale) => {
      await refreshSales(queryClient);
      router.back();
      showToast(fill(original ? h.correctedToast : t.saved, { amount: formatFCFA(sale.totalAmount) }));
    },
    onError: (error) => setFormError(toDisplayError(error, { reason: h.correctionReason }).message),
  });

  const submit = () => {
    setFormError(null);
    if (draft && !draft.changed) return setFormError(h.noChange);
    if (draft?.financial && !reason.trim()) return setReasonError(h.reasonRequired);
    save.mutate();
  };

  const countLabel = fill(totals.count > 1 ? t.itemCountPlural : t.itemCount, { count: totals.count });
  const typeOptions: SegmentOption<ItemType>[] = [
    { value: 'PRODUCT', label: withCount(t.products, cart.lines.filter((l) => l.type === 'PRODUCT').length), icon: 'inventory-2' },
    { value: 'SERVICE', label: withCount(t.services, cart.lines.filter((l) => l.type === 'SERVICE').length), icon: 'content-cut' },
  ];

  if (step === 'catalog') {
    return (
      <Page
        title={title}
        onBack={back}
        backIcon={original ? 'arrow-back' : 'close'}
        right={original ? undefined : <Button label={t.burst} icon="bolt" variant="text" size="sm" onPress={showComingSoon} />}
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
      title={original ? h.correctTitle : t.summary}
      onBack={back}
      backIcon={original ? 'close' : 'arrow-back'}
      footer={
        <>
          <FormError message={formError} />
          <Button
            label={original ? h.saveCorrection : fill(t.save, { amount: formatFCFA(totals.total) })}
            icon="check"
            onPress={submit}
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
        <PaymentPicker methods={methods} value={paymentMethodId} onChange={setPaymentMethodId} />
      </View>

      <View style={{ gap: SPACE.sm }}>
        <SectionHeader title={t.customer} />
        <CustomerPicker value={customer} onChange={setCustomer} />
      </View>

      <TextField label={t.note} value={note} onChangeText={setNote} multiline autoCapitalize="sentences" maxLength={500} />

      {draft?.financial ? (
        <TextField
          label={h.correctionReason}
          value={reason}
          onChangeText={(v) => (setReason(v), setReasonError(null))}
          error={reasonError}
          helper={h.correctionReasonHelper}
          multiline
          autoCapitalize="sentences"
          maxLength={500}
        />
      ) : null}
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
