/** Clients enregistrés : recherche par nom ou téléphone, ajout, modification. */
import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { useCustomers } from '../../data/catalog';
import { texts } from '../../i18n';
import { SPACE } from '../../theme/tokens';
import { AppText } from '../../ui/AppText';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { EmptyState, ListRow } from '../../ui/layout';
import { ListSkeleton, QueryState } from '../../ui/loading';
import { Page } from '../../ui/Page';
import { SearchField } from '../../ui/SearchField';

const u = texts.customers;

export default function Clients() {
  const [search, setSearch] = useState('');
  const customers = useCustomers(search);
  return (
    <Page title={u.title} onBack={() => router.back()} footer={<Button label={u.new} icon="person-add" onPress={() => router.push('/client')} block size="lg" />}>
      <AppText variant="bodyMd" color="onSurfaceVariant">
        {u.intro}
      </AppText>
      <SearchField value={search} onChangeText={setSearch} placeholder={u.search} />
      <QueryState query={customers} loading={<ListSkeleton />}>
        {(list) =>
          list.length === 0 ? (
            search.trim() ? (
              <EmptyState icon="search-off" title={texts.catalog.noResult} detail={texts.catalog.noResultDetail} />
            ) : (
              <EmptyState icon="people-outline" title={u.empty} detail={u.emptyDetail} />
            )
          ) : (
            <Card>
              <View style={{ gap: SPACE['2xs'] }}>
                {list.map((c) => (
                  <ListRow
                    key={c.id}
                    icon="person-outline"
                    title={c.name}
                    subtitle={c.phone ?? undefined}
                    onPress={() => router.push({ pathname: '/client', params: { id: c.id } })}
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
