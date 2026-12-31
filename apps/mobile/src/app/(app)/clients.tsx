/** Clients enregistrés : recherche par nom ou téléphone, ajout, modification. Liste par pages de 10. */
import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { usePagedCustomers } from '../../data/catalog';
import { texts } from '../../i18n';
import { SPACE } from '../../theme/tokens';
import { AppText } from '../../ui/AppText';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { EmptyState, ListRow } from '../../ui/layout';
import { Page } from '../../ui/Page';
import { PagedList } from '../../ui/PagedList';
import { SearchField } from '../../ui/SearchField';

const u = texts.customers;

export default function Clients() {
  const [search, setSearch] = useState('');
  const customers = usePagedCustomers(search);
  return (
    <Page title={u.title} onBack={() => router.back()} scrollRef={customers.scrollRef} footer={<Button label={u.new} icon="person-add" onPress={() => router.push('/client')} block size="lg" />}>
      <AppText variant="bodyMd" color="onSurfaceVariant">
        {u.intro}
      </AppText>
      <SearchField value={search} onChangeText={setSearch} placeholder={u.search} />
      <PagedList
        paged={customers}
        empty={
          search.trim() ? (
            <EmptyState icon="search-off" title={texts.catalog.noResult} detail={texts.catalog.noResultDetail} />
          ) : (
            <EmptyState icon="people-outline" title={u.empty} detail={u.emptyDetail} />
          )
        }
      >
        {(list) => (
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
        )}
      </PagedList>
    </Page>
  );
}
