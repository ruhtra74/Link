/**
 * Une alerte : icône de statut, type, message, ancienneté ; non lue = badge.
 * Alerte de stock : « Voir le produit » au toucher, « Réapprovisionner » (entrée de stock).
 * Utilisée par l'écran des alertes et par le Dashboard.
 */
import { markAlertRead, type Alert, type AlertType } from '@link/core';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { stockKeys } from '../../data/stock';
import { texts } from '../../i18n';
import { formatRelative } from '../../lib/format';
import { useCore } from '../../providers/CoreProvider';
import { useSignedIn } from '../../providers/SessionProvider';
import { useColors } from '../../theme/ThemeProvider';
import { SPACE } from '../../theme/tokens';
import { AppText } from '../../ui/AppText';
import { Button } from '../../ui/Button';
import { Badge } from '../../ui/controls';
import type { IconName } from '../../ui/Icon';
import { IconBubble, type BubbleTone } from '../../ui/IconBubble';

const a = texts.alerts;

const LOOK: Record<AlertType, { icon: IconName; tone: BubbleTone; label: string }> = {
  LOW_STOCK: { icon: 'warning-amber', tone: 'warning', label: a.lowStock },
  NEGATIVE_STOCK: { icon: 'error-outline', tone: 'danger', label: a.negativeStock },
  STALE_SYNC: { icon: 'sync-problem', tone: 'warning', label: a.staleSync },
  CANCELLED_SALE: { icon: 'block', tone: 'info', label: a.cancelledSale },
};

export const isStockAlert = (alert: Pick<Alert, 'type' | 'entityType'>) => (alert.type === 'LOW_STOCK' || alert.type === 'NEGATIVE_STOCK') && alert.entityType === 'ITEM';

/** Marque une alerte comme lue (sans attendre pour naviguer). */
export function useMarkAlertRead() {
  const ctx = useCore();
  const { actor } = useSignedIn();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => markAlertRead(ctx, actor, id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: stockKeys.alerts }),
  });
}

export function AlertRow({ alert, first }: { alert: Alert; first?: boolean }) {
  const c = useColors();
  const markRead = useMarkAlertRead();
  const look = LOOK[alert.type];
  const stock = isStockAlert(alert);
  const open = (then: () => void) => {
    if (!alert.readAt) markRead.mutate(alert.id);
    then();
  };
  return (
    <View style={[styles.row, !first && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.outlineVariant }]}>
      <Pressable
        onPress={stock ? () => open(() => router.push({ pathname: '/stock-article', params: { id: alert.entityId } })) : () => open(() => undefined)}
        accessibilityRole="button"
        accessibilityLabel={`${look.label}. ${alert.message ?? ''}`}
        android_ripple={{ color: `${c.onSurface}14` }}
        style={styles.main}
      >
        <IconBubble name={look.icon} tone={look.tone} size={40} />
        <View style={{ flex: 1, gap: 2 }}>
          <View style={styles.title}>
            <AppText variant="titleMd" style={{ flexShrink: 1 }} numberOfLines={1}>
              {look.label}
            </AppText>
            {!alert.readAt ? <Badge label={a.unread} tone="info" icon="fiber-manual-record" /> : null}
          </View>
          {alert.message ? (
            <AppText variant="bodyMd" color="onSurfaceVariant">
              {alert.message}
            </AppText>
          ) : null}
          <AppText variant="bodySm" color="onSurfaceVariant">
            {formatRelative(alert.createdAt, Date.now())}
          </AppText>
        </View>
      </Pressable>
      {stock ? (
        <Button
          label={a.restock}
          icon="add-shopping-cart"
          variant="tonal"
          size="sm"
          onPress={() => open(() => router.push({ pathname: '/mouvement-stock', params: { id: alert.entityId, type: 'ENTRY' } }))}
          style={{ alignSelf: 'flex-end' }}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { gap: SPACE.xs, paddingVertical: SPACE.sm },
  main: { flexDirection: 'row', alignItems: 'flex-start', gap: SPACE.sm },
  title: { flexDirection: 'row', alignItems: 'center', gap: SPACE.xs },
});
