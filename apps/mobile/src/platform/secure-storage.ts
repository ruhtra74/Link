/**
 * Petites valeurs propres au téléphone, gardées dans le coffre sécurisé (Keystore / Keychain) :
 * la clé de la base, l'identifiant de l'appareil, son rôle, les préférences d'affichage et la
 * session en cours (pour la reprendre tant que le délai d'inactivité n'est pas écoulé).
 */
import * as SecureStore from 'expo-secure-store';

export const KEYS = {
  /** Clé de chiffrement de la base SQLCipher (32 octets en base64). */
  dbKey: 'link.db_key',
  /** Identifiant UUID v7 de ce téléphone, créé au premier lancement. */
  deviceId: 'link.device_id',
  /** 'BOSS' une fois l'entreprise créée ; 'EMPLOYEE' après appairage (phase 3). */
  deviceRole: 'link.device_role',
  /** Mode d'affichage choisi sur ce téléphone : 'light' | 'dark' | 'auto'. */
  displayMode: 'link.display_mode',
  /** Notifications push souhaitées (choix mémorisé ; fonction à venir). */
  pushNotifications: 'link.push_notifications',
  /** Session à reprendre sans mot de passe si le délai d'inactivité n'est pas écoulé : { userId, lastActivity }. */
  session: 'link.session',
  /** Délai d'inactivité avant de redemander le mot de passe, en minutes. */
  lockDelay: 'link.lock_delay',
} as const;

export type SecureKey = (typeof KEYS)[keyof typeof KEYS];

export const readSecure = (key: SecureKey) => SecureStore.getItemAsync(key);
export const writeSecure = (key: SecureKey, value: string) => SecureStore.setItemAsync(key, value);
export const deleteSecure = (key: SecureKey) => SecureStore.deleteItemAsync(key);
