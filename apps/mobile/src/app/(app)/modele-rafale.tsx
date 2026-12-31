/**
 * Création ou modification d'un modèle de rafale (`?id=` pour modifier) : nom, articles
 * (produits et services mélangés, quantités, prix fixé facultatif), mode de paiement.
 * Les articles se choisissent dans le même catalogue en tuiles que la saisie d'une vente.
 */
import { createBurstTemplate, deleteBurstTemplate, updateBurstTemplate, type BurstTemplate, type Item } from '@link/core';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useReducer, useRef, useState } from 'react';
import { BackHandler, View } from 'react-native';

import { burstKeys, useBurstTemplate, useItemIndex } from '../../data/burst';
import { usePaymentMethods } from '../../data/catalog';
import { cartFromTemplate, toTemplateInput } from '../../features/sale/burst';
import { cartReducer, cartTotals, emptyCart, quantityOf } from '../../features/sale/cart';
import { CatalogBrowser } from '../../features/sale/CatalogBrowser';
import { CartLineRow, PaymentPicker } from '../../features/sale/components';
import { fill, texts } from '../../i18n';
import { toDisplayError } from '../../lib/errors';
import { formatFCFA } from '../../lib/format';
import { useCore } from '../../providers/CoreProvider';
import { useSignedIn } from '../../providers/SessionProvider';
import { SPACE } from '../../theme/tokens';
import { AppText } from '../../ui/AppText';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { confirm, showToast } from '../../ui/dialog';
import { SectionHeader } from '../../ui/layout';
import { ErrorState, LoadingScreen } from '../../ui/loading';
import { FormError, Page } from '../../ui/Page';
import { TextField } from '../../ui/TextField';

const b = texts.burst;
const s = texts.sale;

export default function ModeleRafale() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const template = useBurstTemplate(id);
  const items = useItemIndex();
  if (!id) return <Editor />;
  const failed = template.error ?? items.error;
  if (failed) {
    return (
      <Page title={b.editTemplate} onBack={() => router.back()} backIcon="close">
        <ErrorState error={failed} onRetry={() => void (template.refetch(), items.refetch())} />
      </Page>
    );
  }
  if (!template.data || items.isPending) return <LoadingScreen />;
  return <Editor original={template.data} items={items.index} />;
}

function Editor({ original, items }: { original?: BurstTemplate; items?: ReadonlyMap<string, Item> }) {
  const ctx = useCore();
  const { actor } = useSignedIn();
  const queryClient = useQueryClient();
  const [name, setName] = useState(original?.name ?? '');
  const [cart, dispatch] = useReducer(cartReducer, undefined, () => (original && items ? cartFromTemplate(original, items) : emptyCart));
  const [paymentMethodId, setPaymentMethodId] = useState<string | null>(original?.paymentMethodId ?? null);
  const [step, setStep] = useState<'form' | 'catalog'>('form');
  const [errors, setErrors] = useState<{ name?: string; lines?: string }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const methods = usePaymentMethods(true);
  const activeMethods = (methods.data ?? []).filter((m) => m.isActive || m.id === original?.paymentMethodId);
  const totals = cartTotals(cart);

  // Modifications non enregistrées : comparaison avec l'état de départ.
  const snapshot = JSON.stringify(toTemplateInput(name, paymentMethodId, cart));
  const initial = useRef(snapshot);
  const dirty = snapshot !== initial.current;

  // Nouveau modèle : Espèces proposé d'office.
  useEffect(() => {
    if (original || paymentMethodId || !methods.data?.length) return;
    const active = methods.data.filter((m) => m.isActive);
    const cash = active.find((m) => m.name.toLowerCase().startsWith('esp')) ?? (active.length === 1 ? active[0] : undefined);
    if (cash) {
      setPaymentMethodId(cash.id);
      initial.current = JSON.stringify(toTemplateInput(name, cash.id, cart));
    }
  }, [methods.data]);

  const leave = async () => {
    if (dirty) {
      const ok = await confirm({ title: b.discardTitle, message: b.discardDetail, confirmLabel: b.discard, cancelLabel: b.keep, destructive: true, icon: 'edit-off' });
      if (!ok) return;
    }
    router.back();
  };
  const back = () => (step === 'catalog' ? setStep('form') : void leave());
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      back();
      return true;
    });
    return () => sub.remove();
  });

  const save = useMutation({
    mutationFn: () => {
      const input = toTemplateInput(name, paymentMethodId, cart);
      return original ? updateBurstTemplate(ctx, actor, original.id, input) : createBurstTemplate(ctx, actor, input);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: burstKeys.all });
      router.back();
      showToast(b.saved);
    },
    onError: (error) => {
      const e = toDisplayError(error, { name: b.name });
      if (e.field === 'name') setErrors({ name: e.message });
      else setFormError(e.message);
    },
  });

  const remove = useMutation({
    mutationFn: () => deleteBurstTemplate(ctx, actor, original!.id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: burstKeys.all });
      // Ouvert depuis une rafale en cours : revenir à la liste des modèles, pas à la rafale du modèle supprimé.
      router.dismissTo('/rafales');
      showToast(b.deleted);
    },
    onError: (error) => setFormError(toDisplayError(error).message),
  });

  const submit = () => {
    setFormError(null);
    const next = { name: name.trim() ? undefined : b.requiredName, lines: cart.lines.length ? undefined : b.requiredItems };
    setErrors(next);
    if (next.name || next.lines) return;
    save.mutate();
  };

  const askDelete = async () => {
    const ok = await confirm({ title: b.deleteTitle, message: b.deleteDetail, confirmLabel: b.delete, cancelLabel: texts.common.cancel, destructive: true, icon: 'delete-outline' });
    if (ok) remove.mutate();
  };

  const title = original ? b.editTemplate : b.newTemplate;

  if (step === 'catalog') {
    const countLabel = fill(totals.count > 1 ? s.itemCountPlural : s.itemCount, { count: totals.count });
    return (
      <Page
        title={title}
        onBack={back}
        footer={
          <Button label={cart.lines.length ? `${b.done} · ${countLabel} · ${formatFCFA(totals.linesTotal)}` : b.done} icon="check" onPress={() => setStep('form')} block size="lg" />
        }
      >
        <CatalogBrowser
          initialType={cart.lines[0]?.type ?? 'SERVICE'}
          cart={cart}
          onAdd={(item) => {
            // Premier article d'un modèle sans nom : son nom est proposé.
            if (!name.trim() && cart.lines.length === 0) setName(item.name);
            dispatch({ type: 'add', item });
            setErrors((e) => ({ ...e, lines: undefined }));
          }}
          onRemoveOne={(item) => dispatch({ type: 'setQuantity', itemId: item.id, quantity: quantityOf(cart, item.id) - 1 })}
        />
      </Page>
    );
  }

  return (
    <Page
      title={title}
      onBack={back}
      backIcon="close"
      right={original ? <Button label={b.delete} icon="delete-outline" variant="text" size="sm" onPress={() => void askDelete()} /> : undefined}
      footer={
        <>
          <FormError message={formError} />
          <Button label={b.save} icon="check" onPress={submit} loading={save.isPending || remove.isPending} block size="lg" />
        </>
      }
    >
      <TextField
        label={b.name}
        placeholder={b.namePlaceholder}
        value={name}
        onChangeText={(v) => (setName(v), setErrors((e) => ({ ...e, name: undefined })))}
        error={errors.name}
        autoCapitalize="sentences"
        maxLength={60}
      />

      <View style={{ gap: SPACE.sm }}>
        <SectionHeader title={b.items} />
        {cart.lines.length === 0 ? (
          <View style={{ gap: SPACE.xs }}>
            <Button label={b.chooseItems} icon="add" variant="tonal" onPress={() => setStep('catalog')} style={{ alignSelf: 'flex-start' }} />
            {errors.lines ? (
              <AppText variant="bodySm" color="danger">
                {errors.lines}
              </AppText>
            ) : null}
          </View>
        ) : (
          <>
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
                <Button label={b.addItem} icon="add" variant="text" size="sm" onPress={() => setStep('catalog')} style={{ alignSelf: 'flex-start' }} />
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingTop: SPACE.xs }}>
                  <AppText variant="bodyMd" color="onSurfaceVariant">
                    {b.amount}
                  </AppText>
                  <AppText variant="titleMd">{formatFCFA(totals.linesTotal)}</AppText>
                </View>
              </View>
            </Card>
            <AppText variant="bodySm" color="onSurfaceVariant">
              {b.priceRule}
            </AppText>
          </>
        )}
      </View>

      <View style={{ gap: SPACE.sm }}>
        <SectionHeader title={b.payment} />
        <PaymentPicker methods={activeMethods} value={paymentMethodId} onChange={setPaymentMethodId} />
      </View>
    </Page>
  );
}
