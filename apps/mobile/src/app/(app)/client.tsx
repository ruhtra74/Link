/** Création ou modification (`id`) d'un client : nom et téléphone. */
import { createCustomer, updateCustomer, type Customer } from '@link/core';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { catalogKeys, useCustomer } from '../../data/catalog';
import { fill, texts } from '../../i18n';
import { toDisplayError } from '../../lib/errors';
import { formatDate } from '../../lib/format';
import { maxLength, required } from '../../lib/validation';
import { useCore } from '../../providers/CoreProvider';
import { useSignedIn } from '../../providers/SessionProvider';
import { AppText } from '../../ui/AppText';
import { Button } from '../../ui/Button';
import { LoadingScreen, QueryState } from '../../ui/loading';
import { FormError, Page } from '../../ui/Page';
import { TextField } from '../../ui/TextField';

const u = texts.customers;

export default function ClientScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const customer = useCustomer(id);
  if (!id) return <CustomerForm />;
  return (
    <QueryState query={customer} loading={<LoadingScreen />} fullScreen>
      {(loaded) => <CustomerForm customer={loaded} />}
    </QueryState>
  );
}

function CustomerForm({ customer }: { customer?: Customer }) {
  const ctx = useCore();
  const { actor } = useSignedIn();
  const queryClient = useQueryClient();
  const [name, setName] = useState(customer?.name ?? '');
  const [phone, setPhone] = useState(customer?.phone ?? '');
  const [errors, setErrors] = useState<{ name?: string | null; phone?: string | null }>({});
  const [formError, setFormError] = useState<string | null>(null);

  const save = useMutation({
    mutationFn: () => (customer ? updateCustomer(ctx, actor, customer.id, { name, phone }) : createCustomer(ctx, actor, { name, phone })),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: catalogKeys.customers });
      router.back();
    },
    onError: (e) => {
      const { message, field } = toDisplayError(e, { name: u.name, phone: u.phone });
      if (field === 'name' || field === 'phone') setErrors({ [field]: message });
      else setFormError(message);
    },
  });

  const submit = () => {
    setFormError(null);
    const found = { name: required(name, u.requiredName) ?? maxLength(name, 100), phone: maxLength(phone, 30) };
    setErrors(found);
    if (!found.name && !found.phone) save.mutate();
  };

  return (
    <Page
      title={customer ? u.edit : u.new}
      onBack={() => router.back()}
      backIcon="close"
      footer={
        <>
          <FormError message={formError} />
          <Button label={customer ? texts.catalog.save : texts.catalog.create} icon="check" onPress={submit} loading={save.isPending} block size="lg" />
        </>
      }
    >
      <TextField
        label={u.name}
        value={name}
        onChangeText={(v) => (setName(v), setErrors((e) => ({ ...e, name: null })))}
        error={errors.name}
        autoCapitalize="words"
        autoFocus={!customer}
      />
      <TextField
        label={u.phone}
        value={phone}
        onChangeText={(v) => (setPhone(v), setErrors((e) => ({ ...e, phone: null })))}
        error={errors.phone}
        keyboardType="phone-pad"
        returnKeyType="done"
        onSubmitEditing={submit}
      />
      {customer ? (
        <AppText variant="bodySm" color="onSurfaceVariant">
          {fill(u.since, { date: formatDate(customer.createdAt) })}
        </AppText>
      ) : null}
    </Page>
  );
}
