/**
 * Mode rafale : les modèles de l'utilisateur. Toucher un modèle lance la rafale ; « Modifier »
 * ouvre l'éditeur. Accessible depuis Activités et depuis le bouton « Rafale » de la saisie.
 */
import type { BurstTemplate, Item } from '@link/core';
import { router } from 'expo-router';
import { View } from 'react-native';

import { useItemIndex, usePagedBurstTemplates } from '../../data/burst';
import { usePaymentMethods } from '../../data/catalog';
import { archivedItems, templateAmount, templateSummary } from '../../features/sale/burst';
import { fill, texts } from '../../i18n';
import { formatFCFA } from '../../lib/format';
import { SPACE } from '../../theme/tokens';
import { AppText } from '../../ui/AppText';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { Badge } from '../../ui/controls';
import { Icon } from '../../ui/Icon';
import { IconBubble } from '../../ui/IconBubble';
import { EmptyState } from '../../ui/layout';
import { ListSkeleton } from '../../ui/loading';
import { Page } from '../../ui/Page';
import { PagedList } from '../../ui/PagedList';

const b = texts.burst;

export default function Rafales() {
  const templates = usePagedBurstTemplates();
  const hasTemplates = (templates.total.data ?? 0) > 0;
  const items = useItemIndex();
  const methods = usePaymentMethods(true);
  const create = () => router.push('/modele-rafale');

  return (
    <Page
      title={b.title}
      onBack={() => router.back()}
      scrollRef={templates.scrollRef}
      footer={hasTemplates ? <Button label={b.newTemplate} icon="add" onPress={create} block size="lg" /> : undefined}
    >
      <AppText variant="bodyMd" color="onSurfaceVariant">
        {b.intro}
      </AppText>
      <PagedList
        paged={templates}
        loading={<ListSkeleton rows={3} />}
        empty={<EmptyState icon="bolt" title={b.empty} detail={b.emptyDetail} action={<Button label={b.newTemplate} icon="add" variant="tonal" onPress={create} />} />}
      >
        {(list) =>
          items.isPending ? (
            <ListSkeleton rows={list.length} />
          ) : (
            <View style={{ gap: SPACE.sm }}>
              {list.map((tpl) => (
                <TemplateCard key={tpl.id} template={tpl} items={items.index} paymentName={methods.data?.find((m) => m.id === tpl.paymentMethodId)?.name} />
              ))}
            </View>
          )
        }
      </PagedList>
    </Page>
  );
}

function TemplateCard({ template, items, paymentName }: { template: BurstTemplate; items: ReadonlyMap<string, Item>; paymentName?: string }) {
  const blocked = archivedItems(template, items).length > 0;
  const edit = () => router.push({ pathname: '/modele-rafale', params: { id: template.id } });
  const detail = [fill(b.perSale, { amount: formatFCFA(templateAmount(template, items)) }), paymentName].filter(Boolean).join(' · ');
  return (
    <Card onPress={blocked ? edit : () => router.push({ pathname: '/rafale', params: { id: template.id } })} accessibilityLabel={template.name}>
      <View style={{ gap: SPACE.sm }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: SPACE.md }}>
          <IconBubble name="bolt" tone={blocked ? 'neutral' : 'action'} size={48} />
          <View style={{ flex: 1, gap: 2 }}>
            <AppText variant="headlineSm" numberOfLines={1}>
              {template.name}
            </AppText>
            <AppText variant="bodyMd" color="onSurfaceVariant" numberOfLines={2}>
              {templateSummary(template, items)}
            </AppText>
            <AppText variant="bodySm" color="onSurfaceVariant">
              {detail}
            </AppText>
          </View>
          <Icon name="chevron-right" color="actionInk" />
        </View>
        {blocked ? <Badge label={b.archivedWarning} tone="warning" icon="warning-amber" /> : null}
        <View style={{ flexDirection: 'row', justifyContent: 'flex-end' }}>
          <Button label={b.edit} icon="edit" variant="text" size="sm" onPress={edit} />
        </View>
      </View>
    </Card>
  );
}
