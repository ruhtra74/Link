/**
 * Mise en page : écran, en-tête de page, titres de section, rangées et raccourcis.
 *
 * Repères d'interaction (docs/design/couleurs.md) : un élément cliquable a une icône en couleur
 * d'action, un chevron et un retour au toucher ; un élément d'information est neutre.
 */
import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { texts } from '../i18n';
import { useColors } from '../theme/ThemeProvider';
import { RADIUS, SPACE, TOUCH_MIN } from '../theme/tokens';
import type { StatusTone } from '../theme/types';
import { AppText } from './AppText';
import { Card } from './Card';
import { Badge, CountBadge, Toggle } from './controls';
import { showDialog } from './dialog';
import { Icon, type IconName } from './Icon';
import { IconBubble, type BubbleTone } from './IconBubble';

export { IconBubble, type BubbleTone };

/** Écran : fond du thème, marges de 16 px, défilement (par défaut). */
export function Screen({ children, scroll = true, padded = true, topInset = false }: { children: ReactNode; scroll?: boolean; padded?: boolean; topInset?: boolean }) {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const content: StyleProp<ViewStyle> = [padded && styles.padded, { paddingTop: (topInset ? insets.top : 0) + (padded ? SPACE.md : 0), paddingBottom: SPACE['2xl'] }];
  return scroll ? (
    <ScrollView style={{ flex: 1, backgroundColor: c.background }} contentContainerStyle={[content, styles.gap]} keyboardShouldPersistTaps="handled">
      {children}
    </ScrollView>
  ) : (
    <View style={[{ flex: 1, backgroundColor: c.background }, content, styles.gap]}>{children}</View>
  );
}

/** En-tête de page : petite étiquette, grand titre, sous-titre (neutres : ce n'est pas cliquable). */
export function PageTitle({ overline, title, subtitle }: { overline?: string; title: string; subtitle?: string }) {
  return (
    <View style={{ gap: SPACE['2xs'] }}>
      {overline ? (
        <AppText variant="overline" color="onSurfaceVariant">
          {overline.toUpperCase()}
        </AppText>
      ) : null}
      <AppText variant="headlineLg" accessibilityRole="header">
        {title}
      </AppText>
      {subtitle ? (
        <AppText variant="bodyMd" color="onSurfaceVariant">
          {subtitle}
        </AppText>
      ) : null}
    </View>
  );
}

/** Titre de section, avec un compteur de statut et une action texte facultatifs. */
export function SectionHeader({
  title,
  count,
  countTone = 'danger',
  action,
}: {
  title: string;
  count?: number;
  countTone?: StatusTone;
  action?: { label: string; onPress: () => void };
}) {
  return (
    <View style={[styles.row, styles.between]}>
      <View style={styles.row}>
        <AppText variant="headlineSm" accessibilityRole="header">
          {title}
        </AppText>
        {count ? <CountBadge count={count} tone={countTone} /> : null}
      </View>
      {action ? (
        <Pressable onPress={action.onPress} hitSlop={12} accessibilityRole="button" style={styles.row}>
          <AppText variant="labelLg" color="actionInk">
            {action.label}
          </AppText>
          <Icon name="chevron-right" size={18} color="actionInk" />
        </Pressable>
      ) : null}
    </View>
  );
}

/**
 * Rangée de liste. Cliquable (`onPress`) : icône d'action, chevron, retour au toucher.
 * `status` colore l'icône et le sous-titre (alertes).
 */
type ListRowProps = {
  title: string;
  subtitle?: string;
  right?: ReactNode;
  onPress?: () => void;
} & (
  | { icon?: IconName; status?: never }
  | { icon: IconName; status: StatusTone }
);

export function ListRow({
  icon,
  title,
  subtitle,
  right,
  onPress,
  status,
}: ListRowProps) {
  const c = useColors();
  const tone: BubbleTone = status ?? (onPress ? 'action' : 'neutral');
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      android_ripple={onPress ? { color: `${c.onSurface}14` } : undefined}
      style={({ pressed }) => [styles.listRow, pressed && { backgroundColor: c.surfaceLow }]}
    >
      {icon ? <IconBubble name={icon} tone={tone} size={40} /> : null}
      <View style={{ flex: 1, gap: 2 }}>
        <AppText variant="titleMd" numberOfLines={1}>
          {title}
        </AppText>
        {subtitle ? (
          <AppText variant="bodySm" color={status ?? 'onSurfaceVariant'} numberOfLines={2}>
            {subtitle}
          </AppText>
        ) : null}
      </View>
      {right ?? (onPress ? <Icon name="chevron-right" color="onSurfaceVariant" /> : null)}
    </Pressable>
  );
}

/** Raccourci de l'onglet Activités : carte cliquable avec icône d'action, titre, description, chevron. */
export function HubCard({
  icon,
  title,
  description,
  badges,
  onPress,
  comingSoon,
}: {
  icon: IconName;
  title: string;
  description: string;
  badges?: ReactNode;
  onPress?: () => void;
  comingSoon?: boolean;
}) {
  const interactive = !comingSoon && !!onPress;
  return (
    <Card onPress={interactive ? onPress : undefined} accessibilityLabel={title}>
      <View style={[styles.row, { alignItems: 'flex-start', gap: SPACE.md }]}>
        <IconBubble name={icon} tone={interactive ? 'action' : 'neutral'} size={48} />
        <View style={{ flex: 1, gap: SPACE.xs }}>
          <View style={[styles.row, styles.between]}>
            <AppText variant="headlineSm" color={interactive ? 'onSurface' : 'onSurfaceVariant'}>
              {title}
            </AppText>
            {interactive ? <Icon name="chevron-right" color="actionInk" /> : null}
          </View>
          <AppText variant="bodyMd" color="onSurfaceVariant">
            {description}
          </AppText>
          {comingSoon || badges ? (
            <View style={[styles.row, { flexWrap: 'wrap' }]}>{comingSoon ? <Badge label={texts.common.comingSoon} icon="schedule" /> : badges}</View>
          ) : null}
        </View>
      </View>
    </Card>
  );
}

/** Réglage oui/non : titre, explication, interrupteur. */
export function SwitchRow({ title, detail, value, onChange, disabled, badge }: { title: string; detail?: string; value: boolean; onChange?: (v: boolean) => void; disabled?: boolean; badge?: ReactNode }) {
  return (
    <View style={[styles.row, { gap: SPACE.sm, paddingVertical: SPACE.xs }]}>
      <View style={{ flex: 1, gap: 4 }}>
        <AppText variant="titleMd">{title}</AppText>
        {detail ? (
          <AppText variant="bodySm" color="onSurfaceVariant">
            {detail}
          </AppText>
        ) : null}
        {badge}
      </View>
      <Toggle value={value} onValueChange={onChange} disabled={disabled} label={title} />
    </View>
  );
}

/** Message affiché par les éléments prévus pour une prochaine version. */
export function showComingSoon() {
  showDialog({ title: texts.common.comingSoon, message: texts.common.comingSoonDetail, icon: 'schedule', tone: 'neutral' });
}

/** Message d'état vide (liste sans élément). */
export function EmptyState({ icon, title, detail, action }: { icon: IconName; title: string; detail?: string; action?: ReactNode }) {
  return (
    <View style={styles.empty}>
      <IconBubble name={icon} tone="neutral" size={56} />
      <AppText variant="titleMd" align="center">
        {title}
      </AppText>
      {detail ? (
        <AppText variant="bodyMd" color="onSurfaceVariant" align="center">
          {detail}
        </AppText>
      ) : null}
      {action}
    </View>
  );
}

const styles = StyleSheet.create({
  padded: { paddingHorizontal: SPACE.md },
  gap: { gap: SPACE.lg },
  row: { flexDirection: 'row', alignItems: 'center', gap: SPACE.xs },
  between: { justifyContent: 'space-between' },
  bubble: { alignItems: 'center', justifyContent: 'center' },
  listRow: { flexDirection: 'row', alignItems: 'center', gap: SPACE.sm, minHeight: TOUCH_MIN + 12, paddingVertical: SPACE.xs, borderRadius: RADIUS.md },
  empty: { alignItems: 'center', gap: SPACE.sm, padding: SPACE.xl, borderRadius: RADIUS.lg },
});
