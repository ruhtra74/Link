/**
 * Ouverture d'un exercice. Avec `premier=1`, c'est la dernière étape guidée de la création de
 * l'entreprise : rien n'est créé automatiquement, le boss peut la remettre à plus tard.
 * (La clôture et l'historique des exercices arrivent à l'étape 2.8.)
 */
import { openFiscalYear } from '@link/core';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { queryKeys } from '../../data/queries';
import { fill, texts } from '../../i18n';
import { toDisplayError } from '../../lib/errors';
import { maxLength, required } from '../../lib/validation';
import { useCore } from '../../providers/CoreProvider';
import { useSignedIn } from '../../providers/SessionProvider';
import { SPACE } from '../../theme/tokens';
import { AppText } from '../../ui/AppText';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { Icon } from '../../ui/Icon';
import { Page, StepProgress } from '../../ui/Page';
import { TextField } from '../../ui/TextField';

export default function NouvelExercice() {
  const f = texts.fiscalYear;
  const first = useLocalSearchParams<{ premier?: string }>().premier === '1';
  const ctx = useCore();
  const { actor } = useSignedIn();
  const queryClient = useQueryClient();
  const [name, setName] = useState(() => fill(f.nameSuggestion, { year: new Date(ctx.clock.now()).getFullYear() }));
  const [description, setDescription] = useState('');
  const [errors, setErrors] = useState<{ name?: string | null; description?: string | null; form?: string | null }>({});

  const leave = () => (first ? router.replace('/(app)/(tabs)') : router.back());

  const open = useMutation({
    mutationFn: () => openFiscalYear(ctx, actor, { name, description }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.fiscalYears });
      leave();
    },
    onError: (error) => {
      const { message, field } = toDisplayError(error, { name: f.name, description: f.description });
      setErrors(field === 'name' || field === 'description' ? { [field]: message } : { form: message });
    },
  });

  const submit = () => {
    const found = { name: required(name, f.requiredName) ?? maxLength(name, 100), description: maxLength(description, 500) };
    setErrors(found);
    if (!found.name && !found.description) open.mutate();
  };

  return (
    <Page
      title={first ? texts.setup.title : f.newTitle}
      onBack={first ? undefined : () => router.back()}
      right={first ? <Button label={f.later} variant="text" onPress={leave} /> : undefined}
      footer={
        <>
          {errors.form ? (
            <AppText variant="bodySm" color="danger" accessibilityRole="alert">
              {errors.form}
            </AppText>
          ) : null}
          <Button label={f.submit} icon="event-available" onPress={submit} loading={open.isPending} block size="lg" />
        </>
      }
    >
      {first ? <StepProgress step={3} total={3} /> : null}
      <View style={{ gap: SPACE.xs }}>
        <AppText variant="headlineMd" accessibilityRole="header">
          {first ? f.firstTitle : f.newTitle}
        </AppText>
        <AppText variant="bodyMd" color="onSurfaceVariant">
          {f.intro}
        </AppText>
      </View>

      <Card>
        <View style={{ gap: SPACE.sm }}>
          {f.rules.map((rule) => (
            <View key={rule} style={{ flexDirection: 'row', gap: SPACE.xs }}>
              <Icon name="check-circle-outline" size={20} color="onSurfaceVariant" />
              <AppText variant="bodyMd" style={{ flex: 1 }}>
                {rule}
              </AppText>
            </View>
          ))}
          <View style={{ flexDirection: 'row', gap: SPACE.xs }}>
            <Icon name="info-outline" size={20} color="info" />
            <AppText variant="bodyMd" color="info" style={{ flex: 1 }}>
              {f.warning}
            </AppText>
          </View>
        </View>
      </Card>

      <TextField
        label={f.name}
        value={name}
        onChangeText={(v) => {
          setName(v);
          setErrors((e) => ({ ...e, name: null }));
        }}
        error={errors.name}
        autoCapitalize="sentences"
        selectTextOnFocus
      />
      <TextField label={f.description} value={description} onChangeText={setDescription} error={errors.description} multiline autoCapitalize="sentences" />
    </Page>
  );
}
