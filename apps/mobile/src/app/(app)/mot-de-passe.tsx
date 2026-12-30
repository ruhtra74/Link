/** Paramètres › Sécurité › Mot de passe. */
import { router } from 'expo-router';
import { Alert } from 'react-native';

import { ChangePasswordPage } from '../../features/account/ChangePasswordPage';
import { texts } from '../../i18n';

export default function MotDePasse() {
  return (
    <ChangePasswordPage
      onBack={() => router.back()}
      onDone={() => {
        router.back();
        Alert.alert(texts.password.done);
      }}
    />
  );
}
