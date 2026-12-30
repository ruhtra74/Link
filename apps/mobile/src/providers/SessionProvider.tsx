/**
 * Session de la personne connectée, avec verrouillage après inactivité (un téléphone = un
 * utilisateur) :
 * - chaque toucher et chaque frappe au clavier comptent comme une activité ;
 * - au retour au premier plan, ou toutes les 15 s pendant l'utilisation, la session se ferme si
 *   le délai choisi est écoulé depuis la dernière activité ;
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
      setSession(next);
      persist(next.user.id);
    },
    [now, persist],
  );

  const signOut = useCallback(() => {
    setSession(null);
    deleteSecure(KEYS.session).catch(() => undefined);
  }, []);

  const updateUser = useCallback((user: User) => setSession((s) => (s ? { ...s, user, mustChangePassword: user.mustChangePassword } : s)), []);

  const markActivity = useCallback(() => {
    lastActivity.current = now();
  }, [now]);

  useEffect(() => onActivity(markActivity), [markActivity]);

  const setLockDelay = useCallback((minutes: LockDelay) => {
    setLockDelayState(minutes);
    writeSecure(KEYS.lockDelay, String(minutes)).catch(() => undefined);
  }, []);

  /** Ferme la session si le délai est écoulé ; renvoie vrai si elle a été fermée. */
  const lockIfIdle = useCallback(() => {
    if (sessionRef.current && isLocked(lastActivity.current, now(), delayRef.current)) {
      signOut();
      return true;
    }
    return false;
  }, [now, signOut]);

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
    () => ({ session, restoring, signIn, updateUser, signOut, markActivity, lockDelay, setLockDelay }),
    [session, restoring, signIn, updateUser, signOut, markActivity, lockDelay, setLockDelay],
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
