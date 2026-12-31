/**
 * Page « mot de passe seul » : logo, salutation, nom de l'entreprise, champ mot de passe.
 * Utilisée par la connexion et par l'écran de verrouillage (un téléphone = un utilisateur :
 * son propriétaire est connu, seul le mot de passe est demandé).
 */
import { authenticate, type AuthResult, type User } from '@link/core';
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useCompany } from '../../data/queries';
import { fill, texts } from '../../i18n';
import { toDisplayError } from '../../lib/errors';
import { useGreeting } from '../../lib/useGreeting';
import { required } from '../../lib/validation';
import { useCore } from '../../providers/CoreProvider';
import { SPACE } from '../../theme/tokens';
import { AppText } from '../../ui/AppText';
import { Button } from '../../ui/Button';
import { showDialog } from '../../ui/dialog';
import { LinkLogo } from '../../ui/LinkLogo';
import { Page } from '../../ui/Page';
import { TextField } from '../../ui/TextField';

const l = texts.login;

export function PasswordPage({ owner, intro, submitLabel, onAuthenticated }: { owner: User; intro: string; submitLabel: string; onAuthenticated: (result: AuthResult) => void }) {
  const ctx = useCore();
  const companyName = useCompany().data?.name;
  const greeting = useGreeting(owner.firstName);
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  const login = useMutation({
    mutationFn: () => authenticate(ctx, { login: owner.login, password }),
    onSuccess: onAuthenticated,
    onError: (e) => {
      setPassword('');
      setError(toDisplayError(e).message);
    },
  });

  const submit = () => {
    const message = required(password, l.requiredPassword);
    setError(message);
    if (!message) login.mutate();
  };

  return (
    <Page footer={<Button label={submitLabel} icon="lock-open" onPress={submit} loading={login.isPending} block size="lg" />}>
      <View style={styles.hero}>
        <LinkLogo size={72} />
        <View style={{ gap: SPACE['2xs'], alignItems: 'center' }}>
          <AppText variant="headlineLg" align="center" accessibilityRole="header">
            {greeting}
          </AppText>
          {companyName ? (
            <AppText variant="bodyMd" color="onSurfaceVariant" align="center">
              {companyName}
            </AppText>
          ) : null}
        </View>
      </View>
      <AppText variant="bodyMd" color="onSurfaceVariant">
        {intro}
      </AppText>
      <TextField
        password
        label={l.password}
        value={password}
        onChangeText={(v) => {
          setPassword(v);
          if (error) setError(null);
        }}
        error={error}
        helper={fill(l.loginLabel, { login: owner.login })}
        autoFocus
        autoComplete="current-password"
        returnKeyType="go"
        onSubmitEditing={submit}
      />
      <Button label={l.forgot} variant="text" onPress={() => showDialog({ title: l.forgotTitle, message: l.forgotDetail, icon: 'lock-reset', tone: 'info' })} style={{ alignSelf: 'center' }} />
    </Page>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', gap: SPACE.md, paddingTop: SPACE.xl, paddingBottom: SPACE.sm },
});
