/**
 * Écrans réservés à la personne connectée. Sans session (déconnexion), retour à la connexion.
 * Avec un mot de passe provisoire, l'accès reste bloqué tant qu'il n'est pas remplacé.
 */
import { Redirect, Stack } from 'expo-router';

import { ChangePasswordPage } from '../../features/account/ChangePasswordPage';
import { texts } from '../../i18n';
import { useSession } from '../../providers/SessionProvider';
import { useColors } from '../../theme/ThemeProvider';
import { Button } from '../../ui/Button';
import { showToast } from '../../ui/dialog';

export default function SignedInLayout() {
  const { session, signOut } = useSession();
  const c = useColors();
  if (!session) return <Redirect href="/connexion" />;
  if (session.mustChangePassword) {
    return (
      <ChangePasswordPage
        forced
        onDone={() => showToast(texts.password.done)}
        extra={<Button label={texts.session.signOut} variant="text" icon="logout" onPress={signOut} style={{ alignSelf: 'center' }} />}
      />
    );
  }
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.background } }} />;
}
