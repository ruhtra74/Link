/** Catégories de produits et de services (gestion : les désactivées sont aussi listées). */
import type { CategoryScope } from '@link/core';
import { router } from 'expo-router';
import { View } from 'react-native';

import { useCategories } from '../../data/catalog';
import { texts } from '../../i18n';
import { SPACE } from '../../theme/tokens';
import { AppText } from '../../ui/AppText';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { Badge } from '../../ui/controls';
import { EmptyState, ListRow } from '../../ui/layout';
import { ListSkeleton, QueryState } from '../../ui/loading';
import { Page } from '../../ui/Page';

const g = texts.categories;
const scopeLabel = (scope: CategoryScope) => (scope === 'PRODUCT' ? g.scopeProduct : scope === 'SERVICE' ? g.scopeService : g.scopeBoth);

export default function Categories() {
  const categories = useCategories(true);
  return (
    <Page
      title={g.title}
      onBack={() => router.back()}
      footer={<Button label={g.new} icon="add" onPress={() => router.push('/categorie')} block size="lg" />}
    >
      <AppText variant="bodyMd" color="onSurfaceVariant">
        {g.intro}
      </AppText>
      <QueryState query={categories} loading={<ListSkeleton rows={3} />}>
        {(list) =>
          list.length === 0 ? (
            <EmptyState icon="category" title={g.empty} detail={g.emptyDetail} />
          ) : (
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
          )
        }
      </QueryState>
    </Page>
  );
}
