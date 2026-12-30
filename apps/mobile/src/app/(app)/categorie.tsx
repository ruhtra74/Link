/**
 * Création (`scope` facultatif : portée proposée) ou modification (`id`) d'une catégorie.
 * Une catégorie n'est jamais supprimée : on la désactive.
 */
import { createCategory, updateCategory, type Category, type CategoryScope } from '@link/core';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { catalogKeys, useCategories } from '../../data/catalog';
import { texts } from '../../i18n';
import { toDisplayError } from '../../lib/errors';
import { maxLength, required } from '../../lib/validation';
import { useCore } from '../../providers/CoreProvider';
import { useSignedIn } from '../../providers/SessionProvider';
import { SPACE } from '../../theme/tokens';
import { AppText } from '../../ui/AppText';
import { Button } from '../../ui/Button';
import { SegmentedControl } from '../../ui/controls';
import { SwitchRow } from '../../ui/layout';
import { LoadingScreen, QueryState } from '../../ui/loading';
import { FormError, Page } from '../../ui/Page';
import { TextField } from '../../ui/TextField';

const g = texts.categories;

export default function CategorieScreen() {
  const { id, scope } = useLocalSearchParams<{ id?: string; scope?: string }>();
  const categories = useCategories(true);
  const initialScope: CategoryScope = scope === 'PRODUCT' || scope === 'SERVICE' ? scope : 'BOTH';
  if (!id) return <CategoryForm initialScope={initialScope} />;
  return (
    <QueryState query={categories} loading={<LoadingScreen />} fullScreen>
      {(list) => <CategoryForm category={list.find((c) => c.id === id)} initialScope={initialScope} />}
    </QueryState>
  );
}

function CategoryForm({ category, initialScope }: { category?: Category; initialScope: CategoryScope }) {
  const ctx = useCore();
  const { actor } = useSignedIn();
  const queryClient = useQueryClient();
  const [name, setName] = useState(category?.name ?? '');
  const [appliesTo, setAppliesTo] = useState<CategoryScope>(category?.appliesTo ?? initialScope);
  const [isActive, setIsActive] = useState(category?.isActive ?? true);
  const [errors, setErrors] = useState<{ name?: string | null; appliesTo?: string | null }>({});
  const [formError, setFormError] = useState<string | null>(null);

  const save = useMutation({
    mutationFn: () => (category ? updateCategory(ctx, actor, category.id, { name, appliesTo, isActive }) : createCategory(ctx, actor, { name, appliesTo })),
    onSuccess: async () => {
      await Promise.all([queryClient.invalidateQueries({ queryKey: catalogKeys.categories }), queryClient.invalidateQueries({ queryKey: catalogKeys.items })]);
      router.back();
    },
    onError: (error) => {
      const { message, field } = toDisplayError(error, { name: g.name, appliesTo: g.appliesTo });
      if (field === 'name' || field === 'appliesTo') setErrors({ [field]: message });
      else setFormError(message);
    },
  });

  const submit = () => {
    setFormError(null);
    const nameError = required(name, g.requiredName) ?? maxLength(name, 60);
    setErrors({ name: nameError });
    if (!nameError) save.mutate();
  };

  return (
    <Page
      title={category ? g.edit : g.new}
      onBack={() => router.back()}
      backIcon="close"
      footer={
        <>
          <FormError message={formError} />
          <Button label={category ? texts.catalog.save : texts.catalog.create} icon="check" onPress={submit} loading={save.isPending} block size="lg" />
        </>
      }
    >
      <TextField
        label={g.name}
        value={name}
        onChangeText={(v) => (setName(v), setErrors((e) => ({ ...e, name: null })))}
        error={errors.name}
        autoCapitalize="sentences"
        autoFocus={!category}
        returnKeyType="done"
        onSubmitEditing={submit}
      />
      <View style={{ gap: SPACE.xs }}>
        <AppText variant="labelMd" color={errors.appliesTo ? 'danger' : 'onSurfaceVariant'}>
          {g.appliesTo}
        </AppText>
        <SegmentedControl<CategoryScope>
          value={appliesTo}
          onChange={(v) => (setAppliesTo(v), setErrors((e) => ({ ...e, appliesTo: null })))}
          options={[
            { value: 'PRODUCT', label: g.scopeProduct, icon: 'inventory-2' },
            { value: 'SERVICE', label: g.scopeService, icon: 'content-cut' },
            { value: 'BOTH', label: g.scopeBoth, icon: 'join-full' },
          ]}
        />
        {errors.appliesTo ? (
          <AppText variant="bodySm" color="danger">
            {errors.appliesTo}
          </AppText>
        ) : null}
      </View>
      {category ? <SwitchRow title={g.active} detail={g.activeDetail} value={isActive} onChange={setIsActive} /> : null}
    </Page>
  );
}
