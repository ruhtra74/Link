/** Catégories de produits et de services (gestion : les désactivées sont aussi listées). */
import type { CategoryScope } from '@link/core';
import { router } from 'expo-router';
import { View } from 'react-native';

import { usePagedCategories } from '../../data/catalog';
import { texts } from '../../i18n';
import { SPACE } from '../../theme/tokens';
import { AppText } from '../../ui/AppText';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { Badge } from '../../ui/controls';
import { EmptyState, ListRow } from '../../ui/layout';
import { ListSkeleton } from '../../ui/loading';
import { Page } from '../../ui/Page';
import { PagedList } from '../../ui/PagedList';

const g = texts.categories;
const scopeLabel = (scope: CategoryScope) => (scope === 'PRODUCT' ? g.scopeProduct : scope === 'SERVICE' ? g.scopeService : g.scopeBoth);

export default function Categories() {
  const categories = usePagedCategories(true);
  return (
    <Page
      title={g.title}
      onBack={() => router.back()}
      scrollRef={categories.scrollRef}
      footer={<Button label={g.new} icon="add" onPress={() => router.push('/categorie')} block size="lg" />}
    >
      <AppText variant="bodyMd" color="onSurfaceVariant">
        {g.intro}
      </AppText>
      <PagedList paged={categories} loading={<ListSkeleton rows={3} />} empty={<EmptyState icon="category" title={g.empty} detail={g.emptyDetail} />}>
        {(list) => (
            <Card>
              <View style={{ gap: SPACE['2xs'] }}>
                {list.map((c) => (
                  <ListRow
                    key={c.id}
                    icon="category"
                    title={c.name}
                    subtitle={scopeLabel(c.appliesTo)}
                    onPress={() => router.push({ pathname: '/categorie', params: { id: c.id } })}
                    right={c.isActive ? undefined : <Badge label={g.inactiveBadge} icon="block" />}
                  />
                ))}
              </View>
            </Card>
        )}
      </PagedList>
    </Page>
  );
}
