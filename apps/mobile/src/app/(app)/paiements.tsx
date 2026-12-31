/** Modes de paiement : liste (désactivés compris), ajout en un toucher des plus courants. */
import { createPaymentMethod } from '@link/core';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { View } from 'react-native';

import { catalogKeys, usePagedPaymentMethods, usePaymentMethods } from '../../data/catalog';
import { texts } from '../../i18n';
import { toDisplayError } from '../../lib/errors';
import { useCore } from '../../providers/CoreProvider';
import { useSignedIn } from '../../providers/SessionProvider';
import { SPACE } from '../../theme/tokens';
import { AppText } from '../../ui/AppText';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { Badge } from '../../ui/controls';
import { EmptyState, ListRow } from '../../ui/layout';
import { ListSkeleton } from '../../ui/loading';
import { FormError, Page } from '../../ui/Page';
import { PagedList } from '../../ui/PagedList';

const m = texts.paymentMethods;

export default function Paiements() {
  const ctx = useCore();
  const { actor } = useSignedIn();
  const queryClient = useQueryClient();
  const methods = usePagedPaymentMethods(true);
  // Suggestions : comparées à tous les modes existants (liste toujours très courte).
  const all = usePaymentMethods(true);
  const existing = new Set((all.data ?? []).map((p) => p.name.toLowerCase()));
  const suggestions = m.suggestions.filter((s) => !existing.has(s.toLowerCase()));

  const quickAdd = useMutation({
    mutationFn: (name: string) => createPaymentMethod(ctx, actor, { name }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: catalogKeys.paymentMethods }),
  });

  return (
    <Page title={m.title} onBack={() => router.back()} scrollRef={methods.scrollRef} footer={<Button label={m.new} icon="add" onPress={() => router.push('/paiement')} block size="lg" />}>
      <AppText variant="bodyMd" color="onSurfaceVariant">
        {m.intro}
      </AppText>
      <PagedList paged={methods} loading={<ListSkeleton rows={3} />} empty={<EmptyState icon="account-balance-wallet" title={m.empty} detail={m.emptyDetail} />}>
        {(list) => (
          <Card>
            <View style={{ gap: SPACE['2xs'] }}>
              {list.map((p) => (
                <ListRow
                  key={p.id}
                  icon="account-balance-wallet"
                  title={p.name}
                  onPress={() => router.push({ pathname: '/paiement', params: { id: p.id } })}
                  right={p.isActive ? undefined : <Badge label={m.inactiveBadge} icon="block" />}
                />
              ))}
            </View>
          </Card>
        )}
      </PagedList>
      {all.isSuccess && suggestions.length > 0 ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: SPACE.xs }}>
          {suggestions.map((s) => (
            <Button key={s} label={s} icon="add" variant="tonal" size="sm" onPress={() => quickAdd.mutate(s)} disabled={quickAdd.isPending} />
          ))}
        </View>
      ) : null}
      <FormError message={quickAdd.error ? toDisplayError(quickAdd.error).message : null} />
    </Page>
  );
}
