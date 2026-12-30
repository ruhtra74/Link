import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import type { ComponentProps } from 'react';
import type { ColorValue } from 'react-native';

import { useColors } from '../theme/ThemeProvider';
import type { ThemeColors } from '../theme/types';

export type IconName = ComponentProps<typeof MaterialIcons>['name'];

/** Icônes Material, proches de celles de la maquette (Material Symbols). */
export function Icon({ name, size = 22, color = 'onSurface', rawColor }: { name: IconName; size?: number; color?: keyof ThemeColors; rawColor?: ColorValue }) {
  const colors = useColors();
  return <MaterialIcons name={name} size={size} color={(rawColor ?? colors[color]) as string} />;
}
