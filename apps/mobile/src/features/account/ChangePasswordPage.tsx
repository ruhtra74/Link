/**
 * Changement de mot de passe : depuis les paramètres, ou imposé après une connexion avec un
 * mot de passe provisoire (employés, phase 3).
 */
import { changePassword, PASSWORD_MIN_LENGTH } from '@link/core';
import { useMutation } from '@tanstack/react-query';
import { useRef, useState, type ReactNode } from 'react';
import { View, type TextInputInstance } from 'react-native';

import { fill, texts } from '../../i18n';
import { toDisplayError } from '../../lib/errors';
import { collectErrors, confirmError, passwordError, required, type FieldErrors } from '../../lib/validation';
import { useCore } from '../../providers/CoreProvider';
import { useSession, useSignedIn } from '../../providers/SessionProvider';
import { SPACE } from '../../theme/tokens';
import { AppText } from '../../ui/AppText';
import { Button } from '../../ui/Button';
import { Page } from '../../ui/Page';
import { TextField } from '../../ui/TextField';

type Field = 'currentPassword' | 'newPassword' | 'confirm';

export function ChangePasswordPage({ forced, onBack, onDone, extra }: { forced?: boolean; onBack?: () => void; onDone: () => void; extra?: ReactNode }) {
  const p = texts.password;
  const ctx = useCore();
  const { actor } = useSignedIn();
  const { updateUser } = useSession();
  const [values, setValues] = useState<Record<Field, string>>({ currentPassword: '', newPassword: '', confirm: '' });
  const [errors, setErrors] = useState<FieldErrors<Field>>({});
  const newRef = useRef<TextInputInstance>(null);
  const confirmRef = useRef<TextInputInstance>(null);

  const save = useMutation({
    mutationFn: () => changePassword(ctx, actor, { currentPassword: values.currentPassword, newPassword: values.newPassword }),
    onSuccess: (user) => {
      updateUser(user);
      onDone();
    },
    onError: (error) => {
      const { message, field } = toDisplayError(error, { newPassword: p.next, currentPassword: p.current });
      setErrors(field === 'currentPassword' || field === 'newPassword' ? { [field]: message } : { confirm: message });
    },
  });

  const set = (field: Field, value: string) => {
    setValues((v) => ({ ...v, [field]: value }));
    if (errors[field]) setErrors((e) => ({ ...e, [field]: undefined }));
  };

  const submit = () => {
    const found = collectErrors<Field>({
      currentPassword: required(values.currentPassword, p.requiredCurrent),
      newPassword: passwordError(values.newPassword) ?? (values.newPassword === values.currentPassword ? p.sameAsCurrent : null),
      confirm: confirmError(values.newPassword, values.confirm),
    });
    setErrors(found ?? {});
    if (!found) save.mutate();
  };

  return (
    <Page title={forced ? undefined : p.title} onBack={onBack} footer={<Button label={p.submit} icon="check" onPress={submit} loading={save.isPending} block size="lg" />}>
      <View style={{ gap: SPACE.xs }}>
        <AppText variant="headlineMd" accessibilityRole="header">
          {forced ? p.forcedTitle : p.changeTitle}
        </AppText>
        <AppText variant="bodyMd" color="onSurfaceVariant">
          {forced ? p.forcedIntro : p.changeIntro}
        </AppText>
      </View>
      <TextField
        password
        label={forced ? p.currentForced : p.current}
        value={values.currentPassword}
        onChangeText={(v) => set('currentPassword', v)}
        error={errors.currentPassword}
        autoComplete="current-password"
        returnKeyType="next"
        onSubmitEditing={() => newRef.current?.focus()}
        submitBehavior="submit"
      />
      <TextField
        ref={newRef}
        password
        label={p.next}
        value={values.newPassword}
        onChangeText={(v) => set('newPassword', v)}
        error={errors.newPassword}
        helper={fill(texts.setup.passwordHelper, { min: PASSWORD_MIN_LENGTH })}
        autoComplete="new-password"
        returnKeyType="next"
        onSubmitEditing={() => confirmRef.current?.focus()}
        submitBehavior="submit"
      />
      <TextField
        ref={confirmRef}
        password
        label={p.confirm}
        value={values.confirm}
        onChangeText={(v) => set('confirm', v)}
        error={errors.confirm}
        autoComplete="new-password"
        returnKeyType="done"
        onSubmitEditing={submit}
      />
      {extra}
    </Page>
  );
}
