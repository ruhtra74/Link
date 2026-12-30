import { forwardRef, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View, type TextInputInstance, type TextInputProps } from 'react-native';

import { reportActivity } from '../lib/activity';
import { useColors } from '../theme/ThemeProvider';
import { RADIUS, SPACE, TYPOGRAPHY } from '../theme/tokens';
import { AppText } from './AppText';
import { Icon } from './Icon';

export interface TextFieldProps extends Omit<TextInputProps, 'style'> {
  label: string;
  error?: string | null;
  helper?: string;
  /** Champ de mot de passe : texte masqué, avec un bouton pour l'afficher. */
  password?: boolean;
  /** Unité affichée à droite dans le champ (« FCFA », « min »). */
  suffix?: string;
}

/**
 * Champ de saisie : contour bien visible (≥ 3:1), qui passe à la couleur d'action au focus
 * (épaissi), et au rouge avec une icône en cas d'erreur.
 */
export const TextField = forwardRef<TextInputInstance, TextFieldProps>(function TextField({ label, error, helper, password, suffix, onFocus, onBlur, onChangeText, ...input }, ref) {
  const c = useColors();
  const [focused, setFocused] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const borderColor = error ? c.danger : focused ? c.actionInk : c.outline;

  return (
    <View style={styles.wrapper}>
      <AppText variant="labelMd" color={error ? 'danger' : 'onSurfaceVariant'}>
        {label}
      </AppText>
      <View>
        <TextInput
          ref={ref}
          autoCapitalize={password ? 'none' : undefined}
          autoCorrect={password ? false : undefined}
          {...input}
          secureTextEntry={password ? !revealed : input.secureTextEntry}
          onChangeText={(text) => {
            reportActivity();
            onChangeText?.(text);
          }}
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
          style={[
            styles.input,
            TYPOGRAPHY.bodyLg,
            { color: c.onSurface, backgroundColor: c.field, borderColor, borderWidth: focused || error ? 2 : 1 },
            (password || suffix) && { paddingRight: 64 },
            input.multiline && styles.multiline,
          ]}
        />
        {password ? (
          <Pressable
            onPress={() => setRevealed((r) => !r)}
            accessibilityRole="button"
            accessibilityLabel={revealed ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
            hitSlop={8}
            style={styles.reveal}
          >
            <Icon name={revealed ? 'visibility-off' : 'visibility'} color="onSurfaceVariant" />
          </Pressable>
        ) : suffix ? (
          <View style={styles.reveal} pointerEvents="none">
            <AppText variant="labelLg" color="onSurfaceVariant">
              {suffix}
            </AppText>
          </View>
        ) : null}
      </View>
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
});

const styles = StyleSheet.create({
  wrapper: { gap: SPACE['2xs'] },
  input: { minHeight: 48, borderRadius: RADIUS.input, paddingHorizontal: SPACE.md, paddingVertical: SPACE.sm },
  multiline: { minHeight: 96, textAlignVertical: 'top' },
  reveal: { position: 'absolute', right: 0, top: 0, bottom: 0, minWidth: 48, paddingHorizontal: SPACE.sm, alignItems: 'center', justifyContent: 'center' },
  message: { flexDirection: 'row', alignItems: 'center', gap: SPACE['2xs'] },
});
