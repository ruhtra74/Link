import { ActivityIndicator, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { useColors } from '../theme/ThemeProvider';
import { RADIUS, SPACE, TOUCH_MIN } from '../theme/tokens';
import { AppText } from './AppText';
import { Icon, type IconName } from './Icon';

/**
 * Hiérarchie des boutons (docs/design/couleurs.md) :
 * - primary : action principale — UN seul par zone d'écran ;
 * - tonal : action secondaire de même importance que ses voisines ;
 * - outline : action secondaire discrète ;
 * - text : action tertiaire, lien ;
 * - danger : action destructive (annuler une vente…) ;
 * - onHero : action posée sur une carte héros.
 * Tous ont la forme d'une pilule : la pilule pleine est réservée aux boutons.
 */
export type ButtonVariant = 'primary' | 'tonal' | 'outline' | 'text' | 'danger' | 'onHero';

export interface ButtonProps {
  label: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  icon?: IconName;
  loading?: boolean;
  disabled?: boolean;
  /** Prend toute la largeur disponible. */
  block?: boolean;
  size?: 'sm' | 'md' | 'lg';
  style?: StyleProp<ViewStyle>;
}

export function Button({ label, onPress, variant = 'primary', icon, loading, disabled, block, size = 'md', style }: ButtonProps) {
  const c = useColors();
  const palette = {
    primary: { bg: c.action, fg: c.onAction, border: c.action, ripple: c.onAction },
    tonal: { bg: c.actionContainer, fg: c.onActionContainer, border: c.actionContainer, ripple: c.onActionContainer },
    outline: { bg: 'transparent', fg: c.actionInk, border: c.actionInk, ripple: c.actionInk },
    text: { bg: 'transparent', fg: c.actionInk, border: 'transparent', ripple: c.actionInk },
    danger: { bg: c.danger, fg: c.onDanger, border: c.danger, ripple: c.onDanger },
    onHero: { bg: c.actionOnHero, fg: c.onActionOnHero, border: c.actionOnHero, ripple: c.onActionOnHero },
  }[variant];
  const inactive = disabled || loading;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!inactive, busy: !!loading }}
      accessibilityLabel={label}
      onPress={onPress}
      disabled={inactive}
      android_ripple={{ color: `${palette.ripple}33`, borderless: false }}
      style={({ pressed }) => [
        styles.base,
        size === 'sm' && styles.small,
        size === 'lg' && styles.large,
        variant === 'text' && styles.textOnly,
        block && styles.block,
        { backgroundColor: palette.bg, borderColor: palette.border, opacity: inactive ? 0.45 : 1, transform: [{ scale: pressed ? 0.98 : 1 }] },
        style,
      ]}
    >
      <View style={styles.content}>
        {loading ? <ActivityIndicator size="small" color={palette.fg} /> : icon ? <Icon name={icon} size={size === 'sm' ? 18 : 20} rawColor={palette.fg} /> : null}
        <AppText variant={size === 'sm' ? 'labelMd' : 'labelLg'} style={{ color: palette.fg }} numberOfLines={1}>
          {label}
        </AppText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: TOUCH_MIN,
    paddingHorizontal: SPACE.lg,
    paddingVertical: SPACE.sm,
    borderRadius: RADIUS.full,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  small: { minHeight: 36, paddingHorizontal: SPACE.md, paddingVertical: SPACE.xs },
  large: { minHeight: 56, paddingHorizontal: SPACE.xl },
  textOnly: { paddingHorizontal: SPACE.sm },
  block: { alignSelf: 'stretch' },
  content: { flexDirection: 'row', alignItems: 'center', gap: SPACE.xs },
});
