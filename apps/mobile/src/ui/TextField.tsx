import { useState } from 'react';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { useColors } from '../theme/ThemeProvider';
import { RADIUS, SPACE, TYPOGRAPHY } from '../theme/tokens';
import { AppText } from './AppText';
import { Icon } from './Icon';

export interface TextFieldProps extends Omit<TextInputProps, 'style'> {
  label: string;
  error?: string | null;
  helper?: string;
}

/**
 * Champ de saisie : contour bien visible (≥ 3:1), qui passe à la couleur d'action au focus
 * (épaissi), et au rouge avec une icône en cas d'erreur.
 */
export function TextField({ label, error, helper, onFocus, onBlur, ...input }: TextFieldProps) {
  const c = useColors();
  const [focused, setFocused] = useState(false);
  const borderColor = error ? c.danger : focused ? c.actionInk : c.outline;

  return (
    <View style={styles.wrapper}>
      <AppText variant="labelMd" color={error ? 'danger' : 'onSurfaceVariant'}>
        {label}
      </AppText>
      <TextInput
        {...input}
        accessibilityLabel={label}
        placeholderTextColor={c.onSurfaceVariant}
        selectionColor={c.actionInk}
        onFocus={(e) => {
          setFocused(true);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          onBlur?.(e);
        }}
        style={[styles.input, TYPOGRAPHY.bodyLg, { color: c.onSurface, backgroundColor: c.field, borderColor, borderWidth: focused || error ? 2 : 1 }]}
      />
      {error ? (
        <View style={styles.message}>
          <Icon name="error-outline" size={16} color="danger" />
          <AppText variant="bodySm" color="danger" style={{ flex: 1 }}>
            {error}
          </AppText>
        </View>
      ) : helper ? (
        <AppText variant="bodySm" color="onSurfaceVariant">
          {helper}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: SPACE['2xs'] },
  input: { minHeight: 48, borderRadius: RADIUS.input, paddingHorizontal: SPACE.md, paddingVertical: SPACE.sm },
  message: { flexDirection: 'row', alignItems: 'center', gap: SPACE['2xs'] },
});
