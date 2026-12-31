/**
 * Session de la personne connectée, avec verrouillage après inactivité (un téléphone = un
 * utilisateur) :
 * - chaque toucher et chaque frappe au clavier comptent comme une activité ;
 * - au retour au premier plan, ou toutes les 15 s pendant l'utilisation, la session se VERROUILLE
 *   si le délai choisi est écoulé depuis la dernière activité : elle reste ouverte en mémoire et
 *   l'écran de verrouillage se pose par-dessus l'application. Les écrans ouverts (rafale, panier,
 *   formulaire) gardent leur état ; le mot de passe les rend à nouveau accessibles ;
 * - pendant le verrouillage, les touchers et la frappe ne comptent pas comme une activité ;
 * - la session est gardée dans le coffre du téléphone : si Android a fermé l'application
 *   pendant une courte absence, elle est reprise sans mot de passe tant que le délai n'est pas
 *   écoulé (`resumeSession` revérifie l'appareil et le compte).
 */
import { resumeSession, type Actor, type User } from '@link/core';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';

import { onActivity } from '../lib/activity';
import { isLocked, parseLockDelay, parseStoredSession, type LockDelay } from '../lib/inactivity';
import { deleteSecure, KEYS, readSecure, writeSecure } from '../platform/secure-storage';
import { useCore } from './CoreProvider';

export interface Session {
  actor: Actor;
  user: User;
  /** Mot de passe provisoire : l'accès reste bloqué tant qu'il n'est pas remplacé. */
  mustChangePassword: boolean;
}

interface SessionContextValue {
  session: Session | null;
  /** Session ouverte mais verrouillée (inactivité) : l'écran de verrouillage recouvre l'application. */
  locked: boolean;
  /** Après la saisie du mot de passe sur l'écran de verrouillage. */
  unlock(session: Session): void;
  /** Vrai au lancement, pendant la tentative de reprise de la session précédente. */
  restoring: boolean;
  signIn(session: Session): void;
  /** Après une modification du compte (profil, mot de passe). */
  updateUser(user: User): void;
  signOut(): void;
  /** À appeler à chaque interaction (toucher) : repousse le verrouillage. */
  markActivity(): void;
  lockDelay: LockDelay;
  setLockDelay(minutes: LockDelay): void;
}

const SessionContext = createContext<SessionContextValue | null>(null);
const CHECK_INTERVAL_MS = 15_000;

export function SessionProvider({ children }: { children: ReactNode }) {
  const ctx = useCore();
  const now = ctx.clock.now;
  const [session, setSession] = useState<Session | null>(null);
  const [restoring, setRestoring] = useState(true);
  const [locked, setLocked] = useState(false);
  // Mis à jour tout de suite (pas au prochain rendu) : un toucher juste après le verrouillage ne doit pas compter.
  const lockedRef = useRef(false);
  const setLockedNow = useCallback((value: boolean) => {
    lockedRef.current = value;
    setLocked(value);
  }, []);
  const [lockDelay, setLockDelayState] = useState<LockDelay>(parseLockDelay(null));
  const lastActivity = useRef(now());
  // Lu par les écouteurs (AppState, minuterie) sans les réinstaller à chaque changement.
  const sessionRef = useRef(session);
  sessionRef.current = session;
  const delayRef = useRef(lockDelay);
  delayRef.current = lockDelay;

  const persist = useCallback((userId: string) => {
    writeSecure(KEYS.session, JSON.stringify({ userId, lastActivity: lastActivity.current })).catch(() => undefined);
  }, []);

  const signIn = useCallback(
    (next: Session) => {
      lastActivity.current = now();
      setLockedNow(false);
      setSession(next);
      persist(next.user.id);
    },
    [now, persist, setLockedNow],
  );

  const signOut = useCallback(() => {
    setLockedNow(false);
    setSession(null);
    deleteSecure(KEYS.session).catch(() => undefined);
  }, [setLockedNow]);

  // Même téléphone, même utilisateur : on garde la session (et les écrans ouverts), mise à jour.
  const unlock = useCallback(
    (next: Session) => {
      if (sessionRef.current && sessionRef.current.user.id !== next.user.id) return signIn(next);
      lastActivity.current = now();
      setLockedNow(false);
      setSession((s) => (s ? { ...s, ...next } : next));
      persist(next.user.id);
    },
    [now, persist, setLockedNow, signIn],
  );

  const updateUser = useCallback((user: User) => setSession((s) => (s ? { ...s, user, mustChangePassword: user.mustChangePassword } : s)), []);

  const markActivity = useCallback(() => {
    if (lockedRef.current) return;
    lastActivity.current = now();
  }, [now]);

  useEffect(() => onActivity(markActivity), [markActivity]);

  const setLockDelay = useCallback((minutes: LockDelay) => {
    setLockDelayState(minutes);
    writeSecure(KEYS.lockDelay, String(minutes)).catch(() => undefined);
  }, []);

  /** Verrouille la session si le délai est écoulé ; renvoie vrai si elle vient d'être verrouillée. */
  const lockIfIdle = useCallback(() => {
    if (sessionRef.current && !lockedRef.current && isLocked(lastActivity.current, now(), delayRef.current)) {
      setLockedNow(true);
      return true;
    }
    return false;
  }, [now, setLockedNow]);

  // Lancement : délai choisi, puis reprise de la session précédente si elle est encore valable.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [storedDelay, storedSession] = await Promise.all([readSecure(KEYS.lockDelay), readSecure(KEYS.session)]).catch(() => [null, null] as const);
      const delay = parseLockDelay(storedDelay);
      if (cancelled) return;
      setLockDelayState(delay);
      const previous = parseStoredSession(storedSession);
      if (!previous) return;
      if (isLocked(previous.lastActivity, now(), delay)) {
        await deleteSecure(KEYS.session).catch(() => undefined);
        return;
      }
      try {
        const result = await resumeSession(ctx, previous.userId);
        if (cancelled) return;
        lastActivity.current = previous.lastActivity;
        setSession({ actor: result.actor, user: result.user, mustChangePassword: result.mustChangePassword });
      } catch {
        await deleteSecure(KEYS.session).catch(() => undefined);
      }
    })().finally(() => {
      if (!cancelled) setRestoring(false);
    });
    return () => {
      cancelled = true;
    };
  }, [ctx, now]);

  // Arrière-plan : on enregistre la dernière activité. Retour : verrouillage si le délai est écoulé.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      const current = sessionRef.current;
      if (!current) return;
      if (state === 'active') lockIfIdle();
      else persist(current.user.id);
    });
    return () => sub.remove();
  }, [lockIfIdle, persist]);

  // Pendant l'utilisation : contrôle régulier (téléphone posé sur le comptoir, application ouverte).
  useEffect(() => {
    if (!session) return;
    const timer = setInterval(() => {
      if (AppState.currentState === 'active') lockIfIdle();
    }, CHECK_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [session, lockIfIdle]);

  const value = useMemo(
    () => ({ session, locked, unlock, restoring, signIn, updateUser, signOut, markActivity, lockDelay, setLockDelay }),
    [session, locked, unlock, restoring, signIn, updateUser, signOut, markActivity, lockDelay, setLockDelay],
  );
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionContextValue {
  const value = useContext(SessionContext);
  if (!value) throw new Error('useSession doit être utilisé dans <SessionProvider>.');
  return value;
}

/** La session ouverte : à utiliser uniquement dans les écrans protégés (groupe `(app)`). */
export function useSignedIn(): Session {
  const { session } = useSession();
  if (!session) throw new Error('Aucune session ouverte.');
  return session;
}
