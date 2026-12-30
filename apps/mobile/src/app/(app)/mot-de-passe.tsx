/** Paramètres › Sécurité › Mot de passe. */
import { router } from 'expo-router';

import { ChangePasswordPage } from '../../features/account/ChangePasswordPage';
import { texts } from '../../i18n';
import { showToast } from '../../ui/dialog';

export default function MotDePasse() {
  return (
    <ChangePasswordPage
      onBack={() => router.back()}
      onDone={() => {
        router.back();
        showToast(texts.password.done);
      }}
    />
  );
}
