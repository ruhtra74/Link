/**
 * Point d'entrée : oriente vers l'accueil (pas encore d'entreprise), la connexion (pas de
 * session ou délai d'inactivité écoulé) ou les onglets.
 */
import { Redirect } from 'expo-router';

import { useCompany } from '../data/queries';
import { useSession } from '../providers/SessionProvider';
import { LoadingScreen, QueryState } from '../ui/loading';

export default function Index() {
  const company = useCompany();
  const { session, restoring } = useSession();
  if (restoring) return <LoadingScreen />;
  return (
    <QueryState query={company} loading={<LoadingScreen />} fullScreen>
      {(data) => <Redirect href={!data ? '/bienvenue' : session ? '/(app)/(tabs)' : '/connexion'} />}
    </QueryState>
  );
}
