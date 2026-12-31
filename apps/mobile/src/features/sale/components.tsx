/**
 * Éléments de l'écran de vente : tuile d'article (catalogue), ligne du panier (quantité, prix
 * négocié), choix du mode de paiement et du client.
 */
import { createCustomer, type Customer, type Item, type PaymentMethod } from '@link/core';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { catalogKeys, useCustomers } from '../../data/catalog';
import { fill, texts } from '../../i18n';
import { toDisplayError } from '../../lib/errors';
import { formatFCFA, formatNumber } from '../../lib/format';
import { useCore } from '../../providers/CoreProvider';
import { useSignedIn } from '../../providers/SessionProvider';
import { useColors } from '../../theme/ThemeProvider';
import { RADIUS, SPACE, TOUCH_MIN } from '../../theme/tokens';
import { AmountField } from '../../ui/AmountField';
import { AppText } from '../../ui/AppText';
import { Button } from '../../ui/Button';
import { Chip } from '../../ui/controls';
import { Icon } from '../../ui/Icon';
import { ListRow } from '../../ui/layout';
import { FormError } from '../../ui/Page';
import { SearchField } from '../../ui/SearchField';
import type { CartLine } from './cart';

const t = texts.sale;

/**
 * Tuile du catalogue : toucher = +1. Déjà dans le panier : style « sélectionné », quantité et
 * bouton « − » (retire un ; à 1, désélectionne l'article) pour corriger un mauvais toucher.
 */
export function ItemTile({ item, quantity, onPress, onDecrease }: { item: Item; quantity: number; onPress: () => void; onDecrease?: () => void }) {
  const c = useColors();
  const selected = quantity > 0;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${item.name}, ${formatFCFA(item.referencePrice)}${selected ? `, ${quantity} dans la vente` : ''}`}
      android_ripple={{ color: `${c.actionInk}22` }}
      style={({ pressed }) => [
        styles.tile,
        {
          backgroundColor: selected ? c.actionContainer : c.card,
          borderColor: selected ? c.actionInk : c.outlineVariant,
          borderWidth: selected ? 2 : 1,
          transform: [{ scale: pressed ? 0.97 : 1 }],
        },
      ]}
    >
      <View style={styles.tileTop}>
        <Icon name={item.type === 'PRODUCT' ? 'inventory-2' : 'content-cut'} size={18} rawColor={selected ? c.onActionContainer : c.onSurfaceVariant} />
        {item.isFavorite ? <Icon name="star" size={16} rawColor={selected ? c.onActionContainer : c.onSurfaceVariant} /> : null}
        <View style={{ flex: 1 }} />
        {/* Quantité : texte de sélection (pas de pastille pleine, réservée aux boutons). */}
        {selected ? (
          <AppText variant="titleMd" style={{ color: c.onActionContainer }}>
            ×{quantity}
          </AppText>
        ) : null}
        {selected && onDecrease ? (
          <Pressable
            onPress={onDecrease}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel={`${t.decrease} : ${item.name}`}
            android_ripple={{ color: `${c.actionInk}33`, borderless: true }}
            style={[styles.tileMinus, { borderColor: c.onActionContainer }]}
          >
            <Icon name={quantity === 1 ? 'close' : 'remove'} size={18} rawColor={c.onActionContainer} />
          </Pressable>
        ) : null}
      </View>
      <AppText variant="titleMd" numberOfLines={2} style={{ color: selected ? c.onActionContainer : c.onSurface, flex: 1 }}>
        {item.name}
      </AppText>
      <View style={styles.tileBottom}>
        <AppText variant="labelLg" style={{ color: selected ? c.onActionContainer : c.onSurfaceVariant }}>
          {formatFCFA(item.referencePrice)}
        </AppText>
        {item.isStockTracked ? (
          <AppText variant="labelSm" style={{ color: item.stockQuantity <= 0 ? c.danger : selected ? c.onActionContainer : c.onSurfaceVariant }}>
            {fill(texts.stock.quantity, { count: formatNumber(item.stockQuantity) })}
          </AppText>
        ) : null}
      </View>
    </Pressable>
  );
}

/** Ligne du panier : quantité (− / +), prix pratiqué modifiable, total de la ligne. */
export function CartLineRow({ line, onQuantity, onPrice }: { line: CartLine; onQuantity: (q: number) => void; onPrice: (p: number) => void }) {
  const c = useColors();
  const [editing, setEditing] = useState(false);
  const negotiated = line.unitPrice !== line.referencePrice;
  return (
    <View style={{ gap: SPACE.xs, paddingVertical: SPACE.xs }}>
      <View style={styles.lineTop}>
        <Icon name={line.type === 'PRODUCT' ? 'inventory-2' : 'content-cut'} size={18} color="onSurfaceVariant" />
        <AppText variant="titleMd" style={{ flex: 1 }} numberOfLines={2}>
          {line.name}
        </AppText>
        <AppText variant="titleMd">{formatFCFA(line.quantity * line.unitPrice)}</AppText>
      </View>
      <View style={styles.lineBottom}>
        <View style={[styles.stepper, { borderColor: c.outline }]}>
          <StepButton icon={line.quantity === 1 ? 'delete-outline' : 'remove'} label={t.decrease} onPress={() => onQuantity(line.quantity - 1)} />
          <AppText variant="titleMd" style={{ minWidth: 32, textAlign: 'center' }}>
            {formatNumber(line.quantity)}
          </AppText>
          <StepButton icon="add" label={t.increase} onPress={() => onQuantity(line.quantity + 1)} />
        </View>
        <Pressable onPress={() => setEditing((e) => !e)} accessibilityRole="button" accessibilityLabel={t.editPrice} hitSlop={8} style={styles.price}>
          <AppText variant="bodyMd" color="actionInk">
            × {formatFCFA(line.unitPrice)}
          </AppText>
          <Icon name="edit" size={16} color="actionInk" />
        </Pressable>
      </View>
      {negotiated ? (
        <AppText variant="bodySm" color="onSurfaceVariant">
          {fill(t.catalogPrice, { price: formatFCFA(line.referencePrice) })}
        </AppText>
      ) : null}
      {editing ? <AmountField label={t.unitPrice} value={line.unitPrice} onChange={(v) => onPrice(v ?? 0)} autoFocus onBlur={() => setEditing(false)} returnKeyType="done" /> : null}
    </View>
  );
}

function StepButton({ icon, label, onPress }: { icon: 'add' | 'remove' | 'delete-outline'; label: string; onPress: () => void }) {
  const c = useColors();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} android_ripple={{ color: `${c.actionInk}22`, borderless: true }} style={styles.step}>
      <Icon name={icon} color="actionInk" />
    </Pressable>
  );
}

/** Mode de paiement : une puce par mode actif (toucher à nouveau pour ne rien indiquer). */
export function PaymentPicker({ methods, value, onChange }: { methods: PaymentMethod[]; value: string | null; onChange: (id: string | null) => void }) {
  if (methods.length === 0) {
    return (
      <View style={{ gap: SPACE.xs }}>
        <AppText variant="bodySm" color="onSurfaceVariant">
          {t.noPaymentMethods}
        </AppText>
        <Button label={t.managePaymentMethods} icon="add" variant="text" size="sm" onPress={() => router.push('/paiements')} style={{ alignSelf: 'flex-start' }} />
      </View>
    );
  }
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: SPACE.xs }}>
      {methods.map((m) => (
        <Chip key={m.id} label={m.name} selected={value === m.id} onPress={() => onChange(value === m.id ? null : m.id)} />
      ))}
    </View>
  );
}

/** Client facultatif : recherche parmi les clients, ou création rapide à partir du nom saisi. */
export function CustomerPicker({ value, onChange }: { value: Customer | null; onChange: (customer: Customer | null) => void }) {
  const ctx = useCore();
  const { actor } = useSignedIn();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const results = useCustomers(open ? query : '');
  const matches = (results.data ?? []).slice(0, 5);

  const create = useMutation({
    mutationFn: () => createCustomer(ctx, actor, { name: query }),
    onSuccess: async (customer) => {
      await queryClient.invalidateQueries({ queryKey: catalogKeys.customers });
      choose(customer);
    },
  });

  const choose = (customer: Customer | null) => {
    onChange(customer);
    setOpen(false);
    setQuery('');
  };

  if (!open) {
    return value ? (
      <View style={styles.customer}>
        <Icon name="person" color="onSurfaceVariant" />
        <View style={{ flex: 1 }}>
          <AppText variant="titleMd">{value.name}</AppText>
          {value.phone ? (
            <AppText variant="bodySm" color="onSurfaceVariant">
              {value.phone}
            </AppText>
          ) : null}
        </View>
        <Button label={t.changeCustomer} variant="text" size="sm" onPress={() => setOpen(true)} />
        <Button label={t.removeCustomer} variant="text" size="sm" onPress={() => choose(null)} />
      </View>
    ) : (
      <View style={styles.customer}>
        <Icon name="person-outline" color="onSurfaceVariant" />
        <AppText variant="bodyMd" color="onSurfaceVariant" style={{ flex: 1 }}>
          {t.noCustomer}
        </AppText>
        <Button label={t.chooseCustomer} icon="search" variant="tonal" size="sm" onPress={() => setOpen(true)} />
      </View>
    );
  }

  return (
    <View style={{ gap: SPACE.xs }}>
      <SearchField value={query} onChangeText={setQuery} placeholder={t.searchCustomer} />
      {matches.map((m) => (
        <ListRow key={m.id} icon="person-outline" title={m.name} subtitle={m.phone ?? undefined} onPress={() => choose(m)} />
      ))}
      {query.trim() ? (
        <Button label={fill(t.createCustomer, { name: query.trim() })} icon="person-add" variant="outline" size="sm" onPress={() => create.mutate()} loading={create.isPending} />
      ) : null}
      <FormError message={create.error ? toDisplayError(create.error).message : null} />
      <Button label={texts.common.cancel} variant="text" size="sm" onPress={() => (setOpen(false), setQuery(''))} style={{ alignSelf: 'flex-end' }} />
    </View>
  );
}

const styles = StyleSheet.create({
  tile: { flex: 1, minHeight: 112, borderRadius: RADIUS.lg, padding: SPACE.sm, gap: SPACE.xs, overflow: 'hidden' },
  tileTop: { flexDirection: 'row', alignItems: 'center', gap: SPACE['2xs'] },
  tileMinus: { width: 30, height: 30, borderRadius: RADIUS.full, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center', marginLeft: SPACE['2xs'] },
  tileBottom: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: SPACE.xs, flexWrap: 'wrap' },
  lineTop: { flexDirection: 'row', alignItems: 'center', gap: SPACE.xs },
  lineBottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: SPACE.sm },
  stepper: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: RADIUS.full },
  step: { width: TOUCH_MIN, height: TOUCH_MIN - 4, alignItems: 'center', justifyContent: 'center' },
  price: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: TOUCH_MIN, paddingHorizontal: SPACE.xs },
  customer: { flexDirection: 'row', alignItems: 'center', gap: SPACE.xs },
});
