import { Text, type TextProps } from 'react-native';

import { useColors } from '../theme/ThemeProvider';
import { TYPOGRAPHY, type TypographyVariant } from '../theme/tokens';
import type { ThemeColors } from '../theme/types';

export interface AppTextProps extends TextProps {
  variant?: TypographyVariant;
  /** Rôle de couleur du thème (par défaut : texte principal). */
  color?: keyof ThemeColors;
  align?: 'left' | 'center' | 'right';
}

/** Texte de l'application : typographie et couleurs du thème. */
export function AppText({ variant = 'bodyMd', color = 'onSurface', align, style, ...rest }: AppTextProps) {
  const colors = useColors();
  return <Text {...rest} style={[TYPOGRAPHY[variant], { color: colors[color], textAlign: align }, style]} />;
}
