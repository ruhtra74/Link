/**
 * Fenêtres de l'application, à la place des fenêtres d'Android (Alert) : mêmes couleurs, même
 * police et mêmes boutons que le reste de l'interface.
 *
 * - `showDialog` : fenêtre avec titre, message, icône facultative et 1 à 3 boutons.
 * - `confirm` : question oui/non, renvoie une promesse (vrai si l'action est confirmée).
 * - `showToast` : message bref en bas de l'écran (« Enregistré. »), qui disparaît seul.
 *
 * Appelables de partout (y compris hors composant) : `<DialogHost />`, placé à la racine,
 * affiche les fenêtres l'une après l'autre.
 */
import { useEffect, useRef, useState } from 'react';
import { Animated, Modal, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { texts } from '../i18n';
import { useColors } from '../theme/ThemeProvider';
import { RADIUS, SPACE } from '../theme/tokens';
import type { StatusTone } from '../theme/types';
import { AppText } from './AppText';
import { Button, type ButtonVariant } from './Button';
import { Icon, type IconName } from './Icon';
import { IconBubble, type BubbleTone } from './IconBubble';

export interface DialogAction {
  label: string;
  /** `primary` : action principale (une seule) ; `danger` : action destructive ; `text` : annuler. */
  variant?: Extract<ButtonVariant, 'primary' | 'tonal' | 'outline' | 'text' | 'danger'>;
  icon?: IconName;
  onPress?: () => void;
}

export interface DialogOptions {
  title: string;
  message?: string;
  icon?: IconName;
  tone?: BubbleTone;
  /** Par défaut : un seul bouton « OK ». */
  actions?: DialogAction[];
  /** Toucher le fond ou le bouton retour ferme la fenêtre (action d'annulation). Vrai par défaut. */
  dismissible?: boolean;
  /** Appelé si la fenêtre est fermée sans bouton (fond, retour). */
  onDismiss?: () => void;
}

export interface ToastOptions {
  message: string;
  icon?: IconName;
  tone?: Exclude<StatusTone, 'warning'> | 'neutral';
}

type Listener = { dialog(options: DialogOptions): void; toast(options: ToastOptions): void };
let host: Listener | null = null;
const pendingDialogs: DialogOptions[] = [];

export function showDialog(options: DialogOptions): void {
  if (host) host.dialog(options);
  else pendingDialogs.push(options);
}

/** Question avec confirmation : vrai si l'utilisateur choisit l'action, faux sinon. */
export function confirm(options: { title: string; message?: string; confirmLabel: string; cancelLabel?: string; destructive?: boolean; icon?: IconName }): Promise<boolean> {
  return new Promise((resolve) => {
    showDialog({
      title: options.title,
      message: options.message,
      icon: options.icon,
      tone: options.destructive ? 'danger' : 'action',
      onDismiss: () => resolve(false),
      actions: [
        { label: options.cancelLabel ?? texts.common.cancel, variant: 'text', onPress: () => resolve(false) },
        { label: options.confirmLabel, variant: options.destructive ? 'danger' : 'primary', onPress: () => resolve(true) },
      ],
    });
  });
}

export function showToast(options: ToastOptions | string): void {
  host?.toast(typeof options === 'string' ? { message: options, icon: 'check-circle', tone: 'success' } : options);
}

/** À placer une fois, à la racine, dans le fournisseur de thème. */
export function DialogHost() {
  const [queue, setQueue] = useState<DialogOptions[]>(() => pendingDialogs.splice(0));
  const [toast, setToast] = useState<(ToastOptions & { key: number }) | null>(null);

  useEffect(() => {
    host = {
      dialog: (options) => setQueue((q) => [...q, options]),
      toast: (options) => setToast({ ...options, key: Date.now() }),
    };
    return () => {
      host = null;
    };
  }, []);

  const current = queue[0];
  const close = (action?: DialogAction) => {
    setQueue((q) => q.slice(1));
    if (action) action.onPress?.();
    else current?.onDismiss?.();
  };

  return (
    <>
      {current ? <DialogView key={queue.length} options={current} onClose={close} /> : null}
      {toast ? <Toast key={toast.key} options={toast} onHidden={() => setToast(null)} /> : null}
    </>
  );
}

function DialogView({ options, onClose }: { options: DialogOptions; onClose: (action?: DialogAction) => void }) {
  const c = useColors();
  const actions = options.actions?.length ? options.actions : [{ label: 'OK', variant: 'primary' as const }];
  const dismissible = options.dismissible ?? true;
  const opacity = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(0.94)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, { toValue: 1, duration: 160, useNativeDriver: true }),
      Animated.spring(scale, { toValue: 1, useNativeDriver: true, damping: 18, stiffness: 260 }),
    ]).start();
  }, [opacity, scale]);

  // Deux boutons courts : côte à côte ; sinon, les uns sous les autres (action principale en haut).
  const stacked = actions.length > 2 || actions.some((a) => a.label.length > 14);
  const ordered = stacked ? [...actions].reverse() : actions;
  const dismiss = () => {
    if (dismissible) onClose();
  };

  return (
    <Modal transparent visible animationType="none" statusBarTranslucent navigationBarTranslucent onRequestClose={dismiss}>
      <Animated.View style={[styles.backdrop, { opacity }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={dismiss} accessibilityLabel={texts.common.cancel} />
        <Animated.View
          accessibilityViewIsModal
          accessibilityRole="alert"
          style={[styles.dialog, { backgroundColor: c.card, borderColor: c.outlineVariant, transform: [{ scale }] }]}
        >
          {options.icon ? <IconBubble name={options.icon} tone={options.tone ?? 'action'} size={52} /> : null}
          <View style={{ gap: SPACE.xs, alignSelf: 'stretch' }}>
            <AppText variant="headlineSm" align={options.icon ? 'center' : 'left'} accessibilityRole="header">
              {options.title}
            </AppText>
            {options.message ? (
              <AppText variant="bodyMd" color="onSurfaceVariant" align={options.icon ? 'center' : 'left'}>
                {options.message}
              </AppText>
            ) : null}
          </View>
          <View style={[styles.actions, stacked ? styles.stacked : styles.inline]}>
            {ordered.map((action) => (
              <Button
                key={action.label}
                label={action.label}
                icon={action.icon}
                variant={action.variant ?? 'primary'}
                onPress={() => onClose(action)}
                block={stacked}
                style={stacked ? undefined : { flexGrow: 1 }}
              />
            ))}
          </View>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

const TOAST_MS = 2800;

function Toast({ options, onHidden }: { options: ToastOptions; onHidden: () => void }) {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const progress = useRef(new Animated.Value(0)).current;
  const tone = options.tone ?? 'success';
  // Fond inversé (sombre en mode clair, clair en mode sombre) : les fonds doux de statut y sont lisibles.
  const iconColor = tone === 'neutral' ? c.background : tone === 'success' ? c.successContainer : tone === 'danger' ? c.dangerContainer : c.infoContainer;

  useEffect(() => {
    const show = Animated.timing(progress, { toValue: 1, duration: 200, useNativeDriver: true });
    const hide = Animated.timing(progress, { toValue: 0, duration: 200, delay: TOAST_MS, useNativeDriver: true });
    const sequence = Animated.sequence([show, hide]);
    sequence.start(({ finished }) => finished && onHidden());
    return () => sequence.stop();
  }, [progress, onHidden]);

  return (
    <Animated.View
      pointerEvents="none"
      accessibilityLiveRegion="polite"
      accessibilityRole="alert"
      style={[
        styles.toast,
        {
          bottom: insets.bottom + 88,
          backgroundColor: c.onSurface,
          opacity: progress,
          transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }],
        },
      ]}
    >
      {options.icon ? <Icon name={options.icon} size={20} rawColor={iconColor} /> : null}
      <AppText variant="labelLg" style={{ color: c.background, flex: 1 }}>
        {options.message}
      </AppText>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', alignItems: 'center', justifyContent: 'center', padding: SPACE.lg },
  dialog: { width: '100%', maxWidth: 400, borderRadius: RADIUS.xl, borderWidth: 1, padding: SPACE.lg, gap: SPACE.md, alignItems: 'center', boxShadow: '0px 8px 24px rgba(0, 0, 0, 0.25)' },
  actions: { alignSelf: 'stretch', gap: SPACE.xs, marginTop: SPACE.xs },
  inline: { flexDirection: 'row', justifyContent: 'flex-end' },
  stacked: { flexDirection: 'column' },
  toast: {
    position: 'absolute',
    left: SPACE.md,
    right: SPACE.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.sm,
    paddingHorizontal: SPACE.md,
    paddingVertical: SPACE.sm,
    borderRadius: RADIUS.lg,
    boxShadow: '0px 4px 12px rgba(0, 0, 0, 0.25)',
  },
});
