/** Champ de recherche : loupe, texte, bouton pour effacer. */
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { reportActivity } from '../lib/activity';
import { useColors } from '../theme/ThemeProvider';
import { RADIUS, SPACE, TYPOGRAPHY } from '../theme/tokens';
import { Icon } from './Icon';

export function SearchField({ value, onChangeText, placeholder }: { value: string; onChangeText(text: string): void; placeholder: string }) {
  const c = useColors();
  return (
    <View style={[styles.field, { backgroundColor: c.field, borderColor: c.outline }]}>
      <Icon name="search" color="onSurfaceVariant" />
      <TextInput
        value={value}
        onChangeText={(text) => {
          reportActivity();
          onChangeText(text);
        }}
        placeholder={placeholder}
        placeholderTextColor={c.onSurfaceVariant}
        selectionColor={c.actionInk}
        accessibilityRole="search"
        accessibilityLabel={placeholder}
        returnKeyType="search"
        autoCorrect={false}
        style={[TYPOGRAPHY.bodyLg, styles.input, { color: c.onSurface }]}
      />
      {value ? (
        <Pressable onPress={() => onChangeText('')} hitSlop={8} accessibilityRole="button" accessibilityLabel="Effacer la recherche">
          <Icon name="close" color="onSurfaceVariant" />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: SPACE.xs, paddingHorizontal: SPACE.md, borderRadius: RADIUS.input, borderWidth: 1 },
  input: { flex: 1, paddingVertical: SPACE.xs },
});
