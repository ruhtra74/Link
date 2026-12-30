/**
 * Petits contrôles : puces de filtre, interrupteur, sélecteur segmenté, badges.
 *
 * Langage commun de la sélection (docs/design/couleurs.md) : un élément sélectionné prend le
 * fond doux d'action, le texte d'action et un contour d'action — partout pareil.
 * Les badges ne sont PAS cliquables : petits rectangles arrondis, couleurs neutres ou de statut,
 * jamais la couleur d'action.
 */
import { Pressable, StyleSheet, View } from 'react-native';

import { useColors } from '../theme/ThemeProvider';
import { RADIUS, SPACE, TOUCH_MIN } from '../theme/tokens';
import type { StatusTone } from '../theme/types';
import { AppText } from './AppText';
import { Icon, type IconName } from './Icon';

/** Puce de filtre : pilule à contour ; sélectionnée, fond doux d'action et coche. */
export function Chip({ label, selected, onPress }: { label: string; selected?: boolean; onPress?: () => void }) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected }}
      onPress={onPress}
      android_ripple={{ color: `${c.actionInk}22`, borderless: false }}
      style={[styles.chip, { backgroundColor: selected ? c.actionContainer : 'transparent', borderColor: selected ? c.actionInk : c.outline }]}
    >
      {selected ? <Icon name="check" size={16} rawColor={c.onActionContainer} /> : null}
      <AppText variant="labelLg" style={{ color: selected ? c.onActionContainer : c.onSurfaceVariant }}>
        {label}
      </AppText>
    </Pressable>
  );
}

/** Interrupteur : activé = couleur d'action ; désactivé = piste neutre à contour. */
export function Toggle({ value, onValueChange, disabled, label }: { value: boolean; onValueChange?: (v: boolean) => void; disabled?: boolean; label: string }) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: value, disabled: !!disabled }}
      disabled={disabled}
      onPress={() => onValueChange?.(!value)}
      hitSlop={8}
      style={[
        styles.track,
        {
          backgroundColor: value ? c.action : c.surfaceHighest,
          borderColor: value ? c.action : c.outline,
          opacity: disabled ? 0.45 : 1,
          justifyContent: value ? 'flex-end' : 'flex-start',
        },
      ]}
    >
      <View style={[styles.thumb, { backgroundColor: value ? c.onAction : c.outline }]}>
        {value ? <Icon name="check" size={14} rawColor={c.action} /> : null}
      </View>
    </Pressable>
  );
}

export interface SegmentOption<T extends string | number> {
  value: T;
  label: string;
  icon?: IconName;
}

/** Sélecteur segmenté : contour neutre, segment choisi avec le fond doux d'action. */
export function SegmentedControl<T extends string | number>({ options, value, onChange }: { options: SegmentOption<T>[]; value: T; onChange: (v: T) => void }) {
  const c = useColors();
  return (
    <View style={[styles.segments, { borderColor: c.outline }]} accessibilityRole="radiogroup">
      {options.map((o, i) => {
        const active = o.value === value;
        const fg = active ? c.onActionContainer : c.onSurfaceVariant;
        return (
          <Pressable
            key={String(o.value)}
            accessibilityRole="radio"
            accessibilityState={{ selected: active }}
            onPress={() => onChange(o.value)}
            style={[styles.segment, i > 0 && { borderLeftWidth: 1, borderLeftColor: c.outline }, active && { backgroundColor: c.actionContainer }]}
          >
            {active ? <Icon name="check" size={16} rawColor={fg} /> : o.icon ? <Icon name={o.icon} size={18} rawColor={fg} /> : null}
            <AppText variant="labelMd" style={{ color: fg }}>
              {o.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

export type BadgeTone = 'neutral' | StatusTone;
type BadgeProps =
  | { label: string; tone?: 'neutral'; icon?: IconName }
  | { label: string; tone: StatusTone; icon: IconName };

/** Badge d'information (non cliquable) : petit rectangle arrondi, neutre ou couleur de statut. */
export function Badge({ label, tone = 'neutral', icon }: BadgeProps) {
  const c = useColors();
  const palette = {
    neutral: { bg: c.surfaceHigh, fg: c.onSurfaceVariant },
    danger: { bg: c.dangerContainer, fg: c.onDangerContainer },
    warning: { bg: c.warningContainer, fg: c.onWarningContainer },
    success: { bg: c.successContainer, fg: c.onSuccessContainer },
    info: { bg: c.infoContainer, fg: c.onInfoContainer },
  }[tone];
  return (
    <View style={[styles.badge, { backgroundColor: palette.bg }]}>
      {icon ? <Icon name={icon} size={13} rawColor={palette.fg} /> : null}
      <AppText variant="labelSm" style={{ color: palette.fg }}>
        {label}
      </AppText>
    </View>
  );
}

/** Compteur (alertes non lues…) : pastille ronde de statut. */
export function CountBadge({ count, tone = 'danger' }: { count: number; tone?: StatusTone }) {
  const c = useColors();
  const bg = c[tone];
  const fg = c[`on${tone.charAt(0).toUpperCase()}${tone.slice(1)}` as 'onDanger'];
  return (
    <View style={[styles.count, { backgroundColor: bg }]} accessibilityLabel={`${count}`}>
      <AppText variant="labelSm" style={{ color: fg }}>
        {count > 99 ? '99+' : count}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  chip: { minHeight: 36, flexDirection: 'row', alignItems: 'center', gap: SPACE['2xs'], paddingHorizontal: SPACE.md, borderRadius: RADIUS.full, borderWidth: 1, overflow: 'hidden' },
  track: { width: 52, height: 32, borderRadius: RADIUS.full, borderWidth: 2, padding: 2, flexDirection: 'row', alignItems: 'center' },
  thumb: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  segments: { flexDirection: 'row', borderRadius: RADIUS.full, borderWidth: 1, overflow: 'hidden' },
  segment: { flex: 1, minHeight: TOUCH_MIN - 4, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: SPACE['2xs'] },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
  count: { minWidth: 20, height: 20, paddingHorizontal: 5, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
});
