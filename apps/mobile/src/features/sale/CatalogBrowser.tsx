/**
 * Catalogue en tuiles, partagé par la saisie d'une vente et l'éditeur de modèle de rafale :
 * sélecteur Produits / Services (avec le nombre d'articles déjà choisis), recherche, tuiles
 * sur deux colonnes (favoris en premier). Un toucher ajoute l'article ; « − » sur une tuile choisie en retire un.
 */
import type { Item, ItemType } from '@link/core';
import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { useItems } from '../../data/catalog';
import { texts } from '../../i18n';
import { SPACE } from '../../theme/tokens';
import { Button } from '../../ui/Button';
import { SegmentedControl, type SegmentOption } from '../../ui/controls';
import { EmptyState } from '../../ui/layout';
import { ListSkeleton, QueryState } from '../../ui/loading';
import { SearchField } from '../../ui/SearchField';
import { quantityOf, type Cart } from './cart';
import { ItemTile } from './components';

const t = texts.sale;

export function CatalogBrowser({ initialType, cart, onAdd, onRemoveOne }: { initialType: ItemType; cart: Cart; onAdd: (item: Item) => void; onRemoveOne?: (item: Item) => void }) {
  const [type, setType] = useState<ItemType>(initialType);
  const [search, setSearch] = useState('');
  const items = useItems({ type, search: search.trim() || undefined });
  const typeOptions: SegmentOption<ItemType>[] = [
    { value: 'PRODUCT', label: withCount(t.products, cart.lines.filter((l) => l.type === 'PRODUCT').length), icon: 'inventory-2' },
    { value: 'SERVICE', label: withCount(t.services, cart.lines.filter((l) => l.type === 'SERVICE').length), icon: 'content-cut' },
  ];
  return (
    <>
      <SegmentedControl<ItemType> value={type} onChange={(v) => (setType(v), setSearch(''))} options={typeOptions} />
      <SearchField value={search} onChangeText={setSearch} placeholder={type === 'PRODUCT' ? t.searchProducts : t.searchServices} />
      <QueryState query={items} loading={<ListSkeleton />}>
        {(list) =>
          list.length === 0 ? (
            search.trim() ? (
              <EmptyState icon="search-off" title={texts.catalog.noResult} detail={texts.catalog.noResultDetail} />
            ) : (
              <EmptyState
                icon={type === 'PRODUCT' ? 'inventory-2' : 'home-repair-service'}
                title={type === 'PRODUCT' ? t.emptyProducts : t.emptyServices}
                detail={t.emptyCatalogDetail}
                action={
                  <Button
                    label={type === 'PRODUCT' ? t.addProduct : t.addService}
                    icon="add"
                    variant="tonal"
                    onPress={() => router.push({ pathname: '/article', params: { type } })}
                  />
                }
              />
            )
          ) : (
            <TileGrid items={list} quantity={(id) => quantityOf(cart, id)} onAdd={onAdd} onRemoveOne={onRemoveOne} />
          )
        }
      </QueryState>
    </>
  );
}

const withCount = (label: string, n: number) => (n > 0 ? `${label} (${n})` : label);

/** Tuiles sur deux colonnes. */
function TileGrid({ items, quantity, onAdd, onRemoveOne }: { items: Item[]; quantity: (id: string) => number; onAdd: (item: Item) => void; onRemoveOne?: (item: Item) => void }) {
  const rows: Item[][] = [];
  for (let i = 0; i < items.length; i += 2) rows.push(items.slice(i, i + 2));
  return (
    <View style={{ gap: SPACE.sm }}>
      {rows.map((row) => (
        <View key={row[0]!.id} style={{ flexDirection: 'row', gap: SPACE.sm }}>
          {row.map((item) => (
            <ItemTile key={item.id} item={item} quantity={quantity(item.id)} onPress={() => onAdd(item)} onDecrease={onRemoveOne ? () => onRemoveOne(item) : undefined} />
          ))}
          {row.length === 1 ? <View style={{ flex: 1 }} /> : null}
        </View>
      ))}
    </View>
  );
}
