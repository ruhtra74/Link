/**
 * Connexion hors ligne. Un téléphone = un utilisateur : on connaît déjà son propriétaire,
 * seul le mot de passe est demandé.
 */
import { authenticate, type User } from '@link/core';
import { useMutation } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useCompany, useDeviceOwner } from '../data/queries';
import { fill, texts } from '../i18n';
import { toDisplayError } from '../lib/errors';
import { useGreeting } from '../lib/useGreeting';
import { required } from '../lib/validation';
import { useCore } from '../providers/CoreProvider';
import { useSession } from '../providers/SessionProvider';
import { SPACE } from '../theme/tokens';
import { AppText } from '../ui/AppText';
import { Button } from '../ui/Button';
import { showDialog } from '../ui/dialog';
import { LinkLogo } from '../ui/LinkLogo';
import { ErrorState, LoadingScreen, QueryState } from '../ui/loading';
import { Page } from '../ui/Page';
import { TextField } from '../ui/TextField';

export default function Connexion() {
  const owner = useDeviceOwner();
  return (
    <QueryState query={owner} loading={<LoadingScreen />} fullScreen>
      {(user) => (user ? <LoginForm owner={user} /> : <ErrorState error={new Error(texts.login.noOwner)} title={texts.login.noOwner} fullScreen />)}
    </QueryState>
  );
}

function LoginForm({ owner }: { owner: User }) {
  const l = texts.login;
  const ctx = useCore();
  const { signIn } = useSession();
  const companyName = useCompany().data?.name;
  const greeting = useGreeting(owner.firstName);
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  const login = useMutation({
    mutationFn: () => authenticate(ctx, { login: owner.login, password }),
    onSuccess: (result) => {
      signIn({ actor: result.actor, user: result.user, mustChangePassword: result.mustChangePassword });
      router.replace('/(app)/(tabs)');
    },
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
    <Page footer={<Button label={l.submit} icon="lock-open" onPress={submit} loading={login.isPending} block size="lg" />}>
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
        {l.intro}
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
