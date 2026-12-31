/**
 * Connexion hors ligne. Un téléphone = un utilisateur : on connaît déjà son propriétaire,
 * seul le mot de passe est demandé.
 */
import { router } from 'expo-router';

import { useDeviceOwner } from '../data/queries';
import { PasswordPage } from '../features/account/PasswordPage';
import { texts } from '../i18n';
import { useSession } from '../providers/SessionProvider';
import { ErrorState, LoadingScreen, QueryState } from '../ui/loading';

export default function Connexion() {
  const owner = useDeviceOwner();
  const { signIn } = useSession();
  return (
    <QueryState query={owner} loading={<LoadingScreen />} fullScreen>
      {(user) =>
        user ? (
          <PasswordPage
            owner={user}
            intro={texts.login.intro}
            submitLabel={texts.login.submit}
            onAuthenticated={(result) => {
              signIn({ actor: result.actor, user: result.user, mustChangePassword: result.mustChangePassword });
              router.replace('/(app)/(tabs)');
            }}
          />
        ) : (
          <ErrorState error={new Error(texts.login.noOwner)} title={texts.login.noOwner} fullScreen />
        )
      }
    </QueryState>
  );
}
