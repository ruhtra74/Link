/**
 * Écran de verrouillage : fenêtre plein écran posée par-dessus l'application quand la session
 * est verrouillée pour inactivité. Les écrans restent ouverts derrière (rafale, panier,
 * formulaire) et sont rendus tels quels après le mot de passe. Fenêtre opaque : rien n'est
 * visible ni touchable derrière ; le bouton retour d'Android n'a aucun effet.
 */
import { Modal } from 'react-native';

import { texts } from '../../i18n';
import { useSession } from '../../providers/SessionProvider';
import { PasswordPage } from './PasswordPage';

export function LockScreen() {
  const { session, locked, unlock } = useSession();
  if (!session || !locked) return null;
  return (
    <Modal visible animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={() => undefined}>
      <PasswordPage
        owner={session.user}
        intro={texts.session.lockedIntro}
        submitLabel={texts.session.unlock}
        onAuthenticated={(result) => unlock({ actor: result.actor, user: result.user, mustChangePassword: result.mustChangePassword })}
      />
    </Modal>
  );
}
