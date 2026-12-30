import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { useColors } from '../theme/ThemeProvider';
import { RADIUS, SPACE } from '../theme/tokens';

type CommonProps = {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
};

/**
 * Carte :
 * - simple (neutre) ;
 * - cliquable (`onPress`) : retour visuel au toucher — l'appelant ajoute un chevron ou une flèche ;
 * - héros (`hero`) : chiffres clés mis en avant, JAMAIS cliquable dans son ensemble
 *   (les actions qu'elle contient sont des boutons `onHero`).
 */
export type CardProps = CommonProps & ({ hero: true; onPress?: never } | { hero?: false; onPress?: () => void });

export function Card({ children, onPress, hero, style, accessibilityLabel }: CardProps) {
  const c = useColors();
  const surface = [styles.card, { backgroundColor: hero ? c.hero : c.card, borderColor: hero ? c.hero : c.outlineVariant }, style];
  if (!onPress) return <View style={surface}>{children}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      android_ripple={{ color: `${c.onSurface}14` }}
      style={({ pressed }) => [surface, pressed && { backgroundColor: c.surfaceLow }]}
    >
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: SPACE.md,
    overflow: 'hidden',
    // Ombre très légère dessinée par la carte elle-même (boxShadow), et non par Android (elevation) :
    // l'ombre « elevation » ne suit pas les fondus et apparaissait en noir pendant les transitions.
    boxShadow: '0px 2px 8px rgba(0, 0, 0, 0.05)',
  },
});
