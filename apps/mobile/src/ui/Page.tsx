/**
 * Page hors onglets (formulaires, écrans de détail) : en-tête avec retour, contenu qui défile,
 * pied de page fixe facultatif pour le bouton principal. Le tout remonte au-dessus du clavier
 * (Android est en bord à bord : la fenêtre ne se redimensionne plus d'elle-même).
 */
import type { ReactNode, RefObject } from 'react';
import { KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, View, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useColors } from '../theme/ThemeProvider';
import { SPACE, TOUCH_MIN } from '../theme/tokens';
import { AppText } from './AppText';
import { Icon, type IconName } from './Icon';

export interface PageProps {
  /** Titre court affiché dans l'en-tête. */
  title?: string;
  /** Retour (flèche) ou fermeture (croix) ; sans `onBack`, pas de bouton. */
  onBack?: () => void;
  backIcon?: Extract<IconName, 'arrow-back' | 'close'>;
  /** Élément à droite de l'en-tête (bouton texte…). */
  right?: ReactNode;
  children: ReactNode;
  /** Zone fixe en bas de page (bouton principal), toujours visible au-dessus du clavier. */
  footer?: ReactNode;
  /** Accès au défilement (revenir en haut après un changement de page…). */
  scrollRef?: RefObject<ScrollViewInstance | null>;
}

export function Page({ title, onBack, backIcon = 'arrow-back', right, children, footer, scrollRef }: PageProps) {
  const c = useColors();
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: c.background }}>
      <View style={[styles.header, { paddingTop: insets.top + SPACE.xs }]}>
        {onBack ? (
          <Pressable
            onPress={onBack}
            accessibilityRole="button"
            accessibilityLabel={backIcon === 'close' ? 'Fermer' : 'Retour'}
            hitSlop={8}
            android_ripple={{ color: `${c.onSurface}22`, borderless: true }}
            style={styles.iconButton}
          >
            <Icon name={backIcon} color="onSurface" />
          </Pressable>
        ) : (
          <View style={styles.spacer} />
        )}
        <AppText variant="titleMd" numberOfLines={1} style={{ flex: 1 }} accessibilityRole="header">
          {title ?? ''}
        </AppText>
        {right}
      </View>
      <ScrollView ref={scrollRef} style={{ flex: 1 }} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {children}
      </ScrollView>
      {footer ? (
        <View style={[styles.footer, { paddingBottom: insets.bottom + SPACE.sm, backgroundColor: c.background, borderTopColor: c.outlineVariant }]}>{footer}</View>
      ) : (
        <View style={{ height: insets.bottom }} />
      )}
    </KeyboardAvoidingView>
  );
}

/** Étapes d'un parcours guidé : « Étape 2 sur 3 » et une barre segmentée. */
export function StepProgress({ step, total }: { step: number; total: number }) {
  const c = useColors();
  return (
    <View style={{ gap: SPACE.xs }} accessibilityRole="progressbar" accessibilityLabel={`Étape ${step} sur ${total}`}>
      <AppText variant="labelMd" color="onSurfaceVariant">
        Étape {step} sur {total}
      </AppText>
      <View style={styles.segments}>
        {Array.from({ length: total }, (_, i) => (
          <View key={i} style={[styles.segment, { backgroundColor: i < step ? c.action : c.surfaceHighest }]} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: SPACE.xs, paddingHorizontal: SPACE.xs, paddingBottom: SPACE.xs, minHeight: TOUCH_MIN },
  iconButton: { width: TOUCH_MIN, height: TOUCH_MIN, alignItems: 'center', justifyContent: 'center', borderRadius: TOUCH_MIN / 2 },
  spacer: { width: SPACE.sm },
  content: { paddingHorizontal: SPACE.md, paddingTop: SPACE.sm, paddingBottom: SPACE['2xl'], gap: SPACE.lg },
  footer: { paddingHorizontal: SPACE.md, paddingTop: SPACE.sm, borderTopWidth: StyleSheet.hairlineWidth, gap: SPACE.xs },
  segments: { flexDirection: 'row', gap: SPACE['2xs'] },
  segment: { flex: 1, height: 6, borderRadius: 3 },
});

/** Erreur générale d'un formulaire (non liée à un champ), affichée au-dessus du bouton. */
export function FormError({ message }: { message?: string | null }) {
  if (!message) return null;
  return (
    <View style={{ flexDirection: 'row', gap: SPACE.xs, alignItems: 'center' }} accessibilityRole="alert">
      <Icon name="error-outline" size={18} color="danger" />
      <AppText variant="bodySm" color="danger" style={{ flex: 1 }}>
        {message}
      </AppText>
    </View>
  );
}
