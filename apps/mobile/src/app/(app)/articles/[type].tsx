/**
 * Produits ou services : recherche, filtres (favoris, catégorie, archivés), ajout. Liste par pages
 * de 10 (lue page par page dans la base). Les favoris sont en tête (ils le seront aussi à la vente).
 */
import type { Item, ItemFilter, ItemType } from '@link/core';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { useCategories, usePagedItems } from '../../../data/catalog';
import { fill, texts } from '../../../i18n';
import { formatFCFA, formatNumber } from '../../../lib/format';
import { SPACE } from '../../../theme/tokens';
import { AppText } from '../../../ui/AppText';
import { Button } from '../../../ui/Button';
import { Card } from '../../../ui/Card';
import { Badge, Chip } from '../../../ui/controls';
import { Icon } from '../../../ui/Icon';
import { EmptyState, ListRow } from '../../../ui/layout';
import { Page } from '../../../ui/Page';
import { PagedList } from '../../../ui/PagedList';
import { SearchField } from '../../../ui/SearchField';

export default function Articles() {
  const k = texts.catalog;
  const type: ItemType = useLocalSearchParams<{ type: string }>().type === 'services' ? 'SERVICE' : 'PRODUCT';
  const isProduct = type === 'PRODUCT';
  const [search, setSearch] = useState('');
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [categoryId, setCategoryId] = useState<string | undefined>();
  const [showArchived, setShowArchived] = useState(false);

  const filter: ItemFilter = { type, search: search.trim() || undefined, favoritesOnly, categoryId, includeArchived: showArchived };
  const items = usePagedItems(filter);
  const categories = (useCategories().data ?? []).filter((c) => c.appliesTo === 'BOTH' || c.appliesTo === type);
  const categoryName = (id: string | null) => categories.find((c) => c.id === id)?.name;
  const filtered = !!search.trim() || favoritesOnly || !!categoryId;
  const openNew = () => router.push({ pathname: '/article', params: { type } });

  return (
    <Page
      title={isProduct ? k.products : k.services}
      onBack={() => router.back()}
      scrollRef={items.scrollRef}
      footer={<Button label={isProduct ? k.newProduct : k.newService} icon="add" onPress={openNew} block size="lg" />}
    >
      <SearchField value={search} onChangeText={setSearch} placeholder={isProduct ? k.searchProducts : k.searchServices} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: SPACE.xs }}>
        <Chip label={k.all} selected={!favoritesOnly && !categoryId} onPress={() => (setFavoritesOnly(false), setCategoryId(undefined))} />
        <Chip label={k.favorites} selected={favoritesOnly} onPress={() => setFavoritesOnly((f) => !f)} />
        {categories.map((c) => (
          <Chip key={c.id} label={c.name} selected={categoryId === c.id} onPress={() => setCategoryId((id) => (id === c.id ? undefined : c.id))} />
        ))}
        <Chip label={k.archived} selected={showArchived} onPress={() => setShowArchived((a) => !a)} />
      </View>

      <PagedList
        paged={items}
        empty={
          filtered ? (
            <EmptyState icon="search-off" title={k.noResult} detail={k.noResultDetail} />
          ) : (
            <EmptyState icon={isProduct ? 'inventory-2' : 'home-repair-service'} title={isProduct ? k.emptyProducts : k.emptyServices} detail={k.emptyDetail} />
          )
        }
      >
        {(list) => (
          <Card>
            <View style={{ gap: SPACE['2xs'] }}>
              {list.map((item) => (
                <ItemRow key={item.id} item={item} categoryName={categoryName(item.categoryId)} />
              ))}
            </View>
          </Card>
        )}
      </PagedList>
    </Page>
  );
}

function ItemRow({ item, categoryName }: { item: Item; categoryName?: string }) {
  const stock = item.isStockTracked ? fill(texts.stock.quantity, { count: formatNumber(item.stockQuantity) }) : null;
  const details = [categoryName, item.internalRef, item.durationMinutes ? `${item.durationMinutes} min` : null, stock].filter(Boolean).join(' · ');
  return (
    <ListRow
      icon={item.type === 'PRODUCT' ? 'inventory-2' : 'content-cut'}
      title={item.name}
      subtitle={details || undefined}
      onPress={() => router.push({ pathname: '/article', params: { type: item.type, id: item.id } })}
      right={
        <View style={{ alignItems: 'flex-end', gap: 4 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            {item.isFavorite ? <Icon name="star" size={16} color="onSurfaceVariant" /> : null}
            <AppText variant="labelLg" color={item.isArchived ? 'onSurfaceVariant' : 'onSurface'}>
              {formatFCFA(item.referencePrice)}
            </AppText>
          </View>
          {item.isArchived ? <Badge label={texts.catalog.archivedBadge} icon="archive" /> : null}
        </View>
      }
    />
  );
}
