/**
 * Lectures partagées entre les écrans (TanStack Query). Les clés sont centralisées ici pour
 * pouvoir mettre à jour ou invalider les données après une action.
 */
import { getCompany, getDeviceOwner, getOpenFiscalYear, listFiscalYears } from '@link/core';
import { useQuery } from '@tanstack/react-query';

import { useCore } from '../providers/CoreProvider';
import { useSignedIn } from '../providers/SessionProvider';

export const queryKeys = {
  company: ['company'] as const,
  deviceOwner: ['device-owner'] as const,
  fiscalYears: ['fiscal-years'] as const,
  openFiscalYear: ['fiscal-years', 'open'] as const,
};

/** L'entreprise de ce téléphone (`null` avant sa création). */
export function useCompany() {
  const ctx = useCore();
  return useQuery({ queryKey: queryKeys.company, queryFn: () => getCompany(ctx) });
}

/** Le propriétaire de ce téléphone, pour l'écran de connexion. */
export function useDeviceOwner() {
  const ctx = useCore();
  return useQuery({ queryKey: queryKeys.deviceOwner, queryFn: () => getDeviceOwner(ctx) });
}

/** L'exercice ouvert (`null` s'il n'y en a pas). */
export function useOpenFiscalYear() {
  const ctx = useCore();
  const { actor } = useSignedIn();
  return useQuery({ queryKey: queryKeys.openFiscalYear, queryFn: () => getOpenFiscalYear(ctx.db, actor.companyId) });
}

/** Tous les exercices, le plus récent d'abord. */
export function useFiscalYears() {
  const ctx = useCore();
  const { actor } = useSignedIn();
  return useQuery({ queryKey: queryKeys.fiscalYears, queryFn: () => listFiscalYears(ctx, actor) });
}
