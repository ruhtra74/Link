/**
 * Choix d'une couleur d'accentuation parmi les préréglages. Sélection : fond doux et contour
 * d'action, coche (langage commun de la sélection, docs/design/couleurs.md).
 */
import { Pressable, StyleSheet, View } from 'react-native';

import { ACCENT_PRESETS } from '../theme/presets';
import { useColors } from '../theme/ThemeProvider';
import { RADIUS, SPACE } from '../theme/tokens';
import { AppText } from './AppText';
import { Icon } from './Icon';

export function AccentPresetPicker({ value, onChange }: { value: string; onChange: (hex: string) => void }) {
  return (
    <View style={styles.row} accessibilityRole="radiogroup">
      {ACCENT_PRESETS.map((p) => (
        <Swatch key={p.id} color={p.hex} label={p.label} selected={value.toUpperCase() === p.hex.toUpperCase()} onPress={() => onChange(p.hex)} />
      ))}
    </View>
  );
}

function Swatch({ color, label, selected, onPress }: { color: string; label: string; selected: boolean; onPress: () => void }) {
  const c = useColors();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      accessibilityLabel={label}
      style={[styles.swatch, { backgroundColor: selected ? c.actionContainer : 'transparent', borderColor: selected ? c.actionInk : c.outlineVariant }]}
    >
      <View style={[styles.dot, { backgroundColor: color }]}>{selected ? <Icon name="check" size={16} rawColor="#FFFFFF" /> : null}</View>
      <AppText variant="labelSm" align="center" numberOfLines={1} style={{ color: selected ? c.onActionContainer : c.onSurfaceVariant }}>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: SPACE.xs },
  swatch: { flex: 1, alignItems: 'center', gap: 6, padding: SPACE.xs, borderRadius: RADIUS.md, borderWidth: 1.5 },
  dot: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
});
