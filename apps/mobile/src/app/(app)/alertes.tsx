/** Alertes (cloche de l'en-tête) : stock bas ou négatif… avec « Réapprovisionner ». */
import { listAlerts, markAlertRead } from '@link/core';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';

import { stockKeys, usePagedAlerts, useUnreadAlertCount } from '../../data/stock';
import { AlertRow } from '../../features/stock/AlertRow';
import { texts } from '../../i18n';
import { useCore } from '../../providers/CoreProvider';
import { useSignedIn } from '../../providers/SessionProvider';
import { SPACE } from '../../theme/tokens';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { showToast } from '../../ui/dialog';
import { EmptyState } from '../../ui/layout';
import { ListSkeleton } from '../../ui/loading';
import { Page } from '../../ui/Page';
import { PagedList } from '../../ui/PagedList';

const a = texts.alerts;

export default function Alertes() {
  const ctx = useCore();
  const { actor } = useSignedIn();
  const queryClient = useQueryClient();
  const alerts = usePagedAlerts();
  const unreadCount = useUnreadAlertCount().data ?? 0;

  // Toutes les alertes non lues, pas seulement celles de la page affichée.
  const markAll = useMutation({
    mutationFn: async () => {
      for (const alert of await listAlerts(ctx, actor, { unreadOnly: true })) await markAlertRead(ctx, actor, alert.id);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: stockKeys.alerts });
      showToast(a.allRead);
    },
  });

  return (
    <Page
      title={a.title}
      onBack={() => router.back()}
      scrollRef={alerts.scrollRef}
      right={unreadCount ? <Button label={a.markAllRead} icon="done-all" variant="text" size="sm" onPress={() => markAll.mutate()} loading={markAll.isPending} /> : undefined}
    >
      <PagedList paged={alerts} loading={<ListSkeleton rows={4} />} empty={<EmptyState icon="notifications-none" title={a.empty} detail={a.emptyDetail} />}>
        {(list) => (
          <Card style={{ paddingVertical: SPACE.xs }}>
            {list.map((alert, i) => (
              <AlertRow key={alert.id} alert={alert} first={i === 0} />
            ))}
          </Card>
        )}
      </PagedList>
    </Page>
  );
}
