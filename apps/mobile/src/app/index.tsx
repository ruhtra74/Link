/**
 * Point d'entrée : sans entreprise, on accueille l'utilisateur.
 * (Étape 2.2 : connexion obligatoire avant les onglets.)
 */
import { getCompany } from '@link/core';
import { useQuery } from '@tanstack/react-query';
import { Redirect } from 'expo-router';

import { useCore } from '../providers/CoreProvider';
import { LoadingScreen, QueryState } from '../ui/loading';

export default function Index() {
  const ctx = useCore();
  const company = useQuery({ queryKey: ['company'], queryFn: () => getCompany(ctx) });
  return (
    <QueryState query={company} loading={<LoadingScreen />} fullScreen>
      {(data) => <Redirect href={data ? '/(tabs)' : '/bienvenue'} />}
    </QueryState>
  );
}
