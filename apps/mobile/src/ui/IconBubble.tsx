/**
 * Pastille ronde contenant une icône.
 * `action` : uniquement dans un élément cliquable ; `neutral` : décoratif ; statuts : alertes.
 */
import { StyleSheet, View } from 'react-native';

import { useColors } from '../theme/ThemeProvider';
import type { StatusTone } from '../theme/types';
import { Icon, type IconName } from './Icon';

export type BubbleTone = 'action' | 'neutral' | StatusTone;

export function IconBubble({ name, tone = 'neutral', size = 44 }: { name: IconName; tone?: BubbleTone; size?: number }) {
  const c = useColors();
  const palette = {
    action: [c.actionContainer, c.onActionContainer],
    neutral: [c.surfaceHigh, c.onSurfaceVariant],
    danger: [c.dangerContainer, c.onDangerContainer],
    warning: [c.warningContainer, c.onWarningContainer],
    success: [c.successContainer, c.onSuccessContainer],
    info: [c.infoContainer, c.onInfoContainer],
  }[tone];
  return (
    <View style={[styles.bubble, { width: size, height: size, borderRadius: size / 2, backgroundColor: palette[0] }]}>
      <Icon name={name} size={size * 0.5} rawColor={palette[1]} />
    </View>
  );
}

const styles = StyleSheet.create({
  bubble: { alignItems: 'center', justifyContent: 'center' },
});
