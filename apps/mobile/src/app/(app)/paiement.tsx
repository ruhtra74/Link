/** Création ou modification (`id`) d'un mode de paiement. Jamais supprimé : on le désactive. */
import { createPaymentMethod, updatePaymentMethod, type PaymentMethod } from '@link/core';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { catalogKeys, usePaymentMethods } from '../../data/catalog';
import { texts } from '../../i18n';
import { toDisplayError } from '../../lib/errors';
import { maxLength, required } from '../../lib/validation';
import { useCore } from '../../providers/CoreProvider';
import { useSignedIn } from '../../providers/SessionProvider';
import { Button } from '../../ui/Button';
import { SwitchRow } from '../../ui/layout';
import { LoadingScreen, QueryState } from '../../ui/loading';
import { FormError, Page } from '../../ui/Page';
import { TextField } from '../../ui/TextField';

const m = texts.paymentMethods;

export default function PaiementScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const methods = usePaymentMethods(true);
  if (!id) return <PaymentMethodForm />;
  return (
    <QueryState query={methods} loading={<LoadingScreen />} fullScreen>
      {(list) => <PaymentMethodForm method={list.find((p) => p.id === id)} />}
    </QueryState>
  );
}

function PaymentMethodForm({ method }: { method?: PaymentMethod }) {
  const ctx = useCore();
  const { actor } = useSignedIn();
  const queryClient = useQueryClient();
  const [name, setName] = useState(method?.name ?? '');
  const [isActive, setIsActive] = useState(method?.isActive ?? true);
  const [error, setError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const save = useMutation({
    mutationFn: () => (method ? updatePaymentMethod(ctx, actor, method.id, { name, isActive }) : createPaymentMethod(ctx, actor, { name })),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: catalogKeys.paymentMethods });
      router.back();
    },
    onError: (e) => {
      const { message, field } = toDisplayError(e, { name: m.name });
      if (field === 'name') setError(message);
      else setFormError(message);
    },
  });

  const submit = () => {
    setFormError(null);
    const found = required(name, m.requiredName) ?? maxLength(name, 40);
    setError(found);
    if (!found) save.mutate();
  };

  return (
    <Page
      title={method ? m.edit : m.new}
      onBack={() => router.back()}
      backIcon="close"
      footer={
        <>
          <FormError message={formError} />
          <Button label={method ? texts.catalog.save : texts.catalog.create} icon="check" onPress={submit} loading={save.isPending} block size="lg" />
        </>
      }
    >
      <TextField
        label={m.name}
        value={name}
        onChangeText={(v) => (setName(v), setError(null))}
        error={error}
        autoCapitalize="sentences"
        autoFocus={!method}
        returnKeyType="done"
        onSubmitEditing={submit}
      />
      {method ? <SwitchRow title={m.active} detail={m.activeDetail} value={isActive} onChange={setIsActive} /> : null}
    </Page>
  );
}
