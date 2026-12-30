/**
 * Annulation d'une vente : motif obligatoire (suggestions en un toucher), confirmation, puis
 * `cancelSale`. La vente n'est jamais effacée : elle reste dans l'historique, marquée « Annulée ».
 */
import { cancelSale } from '@link/core';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { refreshSales, useSale } from '../../data/sales';
import { saleSummary } from '../../features/sale/history';
import { texts } from '../../i18n';
import { toDisplayError } from '../../lib/errors';
import { formatDate, formatFCFA, formatTime } from '../../lib/format';
import { useCore } from '../../providers/CoreProvider';
import { useSignedIn } from '../../providers/SessionProvider';
import { SPACE } from '../../theme/tokens';
import { AppText } from '../../ui/AppText';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { Chip } from '../../ui/controls';
import { confirm, showToast } from '../../ui/dialog';
import { QueryState, ScreenSkeleton } from '../../ui/loading';
import { FormError, Page } from '../../ui/Page';
import { TextField } from '../../ui/TextField';

const h = texts.history;
const SUGGESTIONS = [h.reasonTypo, h.reasonDuplicate, h.reasonGaveUp, h.reasonReturned];

export default function VenteAnnulation() {
  const ctx = useCore();
  const { actor } = useSignedIn();
  const queryClient = useQueryClient();
  const { id } = useLocalSearchParams<{ id: string }>();
  const sale = useSale(id);
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const cancel = useMutation({
    mutationFn: () => cancelSale(ctx, actor, id, reason),
    onSuccess: async () => {
      await refreshSales(queryClient);
      router.back();
      showToast({ message: h.cancelledToast, icon: 'block' });
    },
    onError: (e) => setFormError(toDisplayError(e, { reason: h.cancelReason }).message),
  });

  const submit = async () => {
    setFormError(null);
    if (!reason.trim()) {
      setError(h.cancelReasonRequired);
      return;
    }
    const ok = await confirm({ title: h.cancelConfirmTitle, message: h.cancelConfirmDetail, confirmLabel: h.confirmCancel, cancelLabel: h.keepSale, destructive: true, icon: 'block' });
    if (ok) cancel.mutate();
  };

  return (
    <Page
      title={h.cancelTitle}
      onBack={() => router.back()}
      backIcon="close"
      footer={
        <>
          <FormError message={formError} />
          <Button label={h.confirmCancel} icon="block" variant="danger" onPress={() => void submit()} loading={cancel.isPending} disabled={!sale.data} block size="lg" />
        </>
      }
    >
      <QueryState query={sale} loading={<ScreenSkeleton blocks={['card', 'field']} />} errorTitle={h.notFound}>
        {(s) => (
          <>
            <Card>
              <View style={{ gap: 4 }}>
                <AppText variant="bodySm" color="onSurfaceVariant">
                  {`${formatDate(s.occurredAt)} · ${formatTime(s.occurredAt)}`}
                </AppText>
                <AppText variant="headlineMd">{formatFCFA(s.totalAmount)}</AppText>
                <AppText variant="bodyMd" color="onSurfaceVariant" numberOfLines={2}>
                  {saleSummary(s, 5)}
                </AppText>
              </View>
            </Card>
            <AppText variant="bodyMd" color="onSurfaceVariant">
              {h.cancelIntro}
            </AppText>
            <View style={{ gap: SPACE.sm }}>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: SPACE.xs }}>
                {SUGGESTIONS.map((label) => (
                  <Chip key={label} label={label} selected={reason.trim() === label} onPress={() => (setReason(label), setError(null))} />
                ))}
              </View>
              <TextField
                label={h.cancelReason}
                value={reason}
                onChangeText={(v) => (setReason(v), setError(null))}
                error={error ?? undefined}
                multiline
                autoCapitalize="sentences"
                maxLength={500}
              />
            </View>
          </>
        )}
      </QueryState>
    </Page>
  );
}
