/**
 * États de chargement et d'erreur.
 *
 * - `Deferred` : affiche d'abord un squelette (instantané), puis le vrai contenu à l'image suivante.
 *   L'onglet ou l'écran réagit tout de suite au toucher, même si son contenu est long à construire.
 * - `ScreenSkeleton` / `Skeleton` : blocs gris qui pulsent doucement, à la forme de l'écran attendu.
 * - `LoadingScreen` : attente plein écran ; l'indicateur n'apparaît qu'après un court délai
 *   (pas de clignotement quand la réponse est quasi immédiate, ce qui est le cas en local).
 * - `ErrorState` / `QueryState` : message d'erreur en français et bouton « Réessayer ».
 */
import type { UseQueryResult } from '@tanstack/react-query';
import { createContext, startTransition, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { AccessibilityInfo, ActivityIndicator, Animated, StyleSheet, View, type DimensionValue, type StyleProp, type ViewStyle } from 'react-native';

import { texts } from '../i18n';
import { toDisplayError } from '../lib/errors';
import { useColors } from '../theme/ThemeProvider';
import { RADIUS, SPACE } from '../theme/tokens';
import { AppText } from './AppText';
import { Button } from './Button';
import { IconBubble } from './layout';

/* ---------- Rendu différé ---------- */

/** Faux pendant la première image, puis vrai : laisse le temps d'afficher un squelette. */
export function useDeferredRender(): boolean {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let second = 0;
    const first = requestAnimationFrame(() => {
      second = requestAnimationFrame(() => startTransition(() => setReady(true)));
    });
    return () => {
      cancelAnimationFrame(first);
      cancelAnimationFrame(second);
    };
  }, []);
  return ready;
}

/** Affiche `fallback` le temps d'une image, puis `children` (une seule fois : l'écran reste ensuite monté). */
export function Deferred({ fallback, children }: { fallback: ReactNode; children: ReactNode }) {
  return useDeferredRender() ? children : fallback;
}

/* ---------- Squelettes ---------- */

const PulseContext = createContext<Animated.Value | null>(null);

/** Une seule animation (sur le fil natif) partagée par tous les blocs d'un squelette. */
function SkeletonPulse({ children }: { children: ReactNode }) {
  const opacity = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    let loop: Animated.CompositeAnimation | null = null;
    let cancelled = false;
    AccessibilityInfo.isReduceMotionEnabled()
      .catch(() => false)
      .then((reduce) => {
        if (cancelled || reduce) return;
        loop = Animated.loop(
          Animated.sequence([
            Animated.timing(opacity, { toValue: 0.45, duration: 700, useNativeDriver: true }),
            Animated.timing(opacity, { toValue: 1, duration: 700, useNativeDriver: true }),
          ]),
        );
        loop.start();
      });
    return () => {
      cancelled = true;
      loop?.stop();
    };
  }, [opacity]);
  return <PulseContext.Provider value={opacity}>{children}</PulseContext.Provider>;
}

/** Bloc gris arrondi qui pulse (à placer dans un `ScreenSkeleton` ou un `SkeletonPulse`). */
export function Skeleton({ width = '100%', height = 14, radius = RADIUS.sm, tone = 'surface', style }: { width?: DimensionValue; height?: number; radius?: number; tone?: 'surface' | 'hero'; style?: StyleProp<ViewStyle> }) {
  const c = useColors();
  const opacity = useContext(PulseContext) ?? 1;
  return <Animated.View style={[{ width, height, borderRadius: radius, backgroundColor: tone === 'hero' ? c.heroTrack : c.surfaceHigh, opacity }, style]} />;
}

function SkeletonCard({ children, hero }: { children: ReactNode; hero?: boolean }) {
  const c = useColors();
  return <View style={[styles.card, { backgroundColor: hero ? c.hero : c.card, borderColor: hero ? c.hero : c.outlineVariant }]}>{children}</View>;
}

function SkeletonRow() {
  return (
    <View style={styles.row}>
      <Skeleton width={40} height={40} radius={20} />
      <View style={{ flex: 1, gap: SPACE.xs }}>
        <Skeleton width="60%" height={14} />
        <Skeleton width="85%" height={12} />
      </View>
    </View>
  );
}

/**
 * Éléments d'un squelette d'écran :
 * `title` (grand titre) · `chips` (puces) · `hero` (carte de chiffres clés) · `pair` (deux cartes côte à côte)
 * · `field` (champ de recherche) · `card` (carte avec deux rangées) · `list` (carte avec quatre rangées).
 */
export type SkeletonBlock = 'title' | 'chips' | 'hero' | 'pair' | 'field' | 'card' | 'list';

/** Squelette d'écran : reprend la forme de l'écran attendu, sur le fond du thème. */
export function ScreenSkeleton({ blocks }: { blocks: SkeletonBlock[] }) {
  const c = useColors();
  return (
    <SkeletonPulse>
      <View
        style={[styles.screen, { backgroundColor: c.background }]}
        accessible
        accessibilityRole="progressbar"
        accessibilityLabel={texts.common.loading}
      >
        {blocks.map((block, i) => (
          <SkeletonPart key={i} block={block} />
        ))}
      </View>
    </SkeletonPulse>
  );
}

function SkeletonPart({ block }: { block: SkeletonBlock }) {
  switch (block) {
    case 'title':
      return (
        <View style={{ gap: SPACE.xs }}>
          <Skeleton width="30%" height={12} />
          <Skeleton width="65%" height={28} radius={RADIUS.md} />
        </View>
      );
    case 'chips':
      return (
        <View style={[styles.row, { gap: SPACE.xs }]}>
          {[84, 96, 72].map((w) => (
            <Skeleton key={w} width={w} height={36} radius={RADIUS.full} />
          ))}
        </View>
      );
    case 'hero':
      return (
        <SkeletonCard hero>
          <View style={{ gap: SPACE.md }}>
            <Skeleton tone="hero" width="40%" height={12} />
            <Skeleton tone="hero" width="70%" height={36} radius={RADIUS.md} />
            <Skeleton tone="hero" height={8} radius={RADIUS.full} />
            <Skeleton tone="hero" width="90%" height={14} />
          </View>
        </SkeletonCard>
      );
    case 'pair':
      return (
        <View style={[styles.row, { gap: SPACE.sm }]}>
          {[0, 1].map((k) => (
            <View key={k} style={{ flex: 1 }}>
              <SkeletonCard>
                <View style={{ gap: SPACE.sm }}>
                  <Skeleton width={44} height={44} radius={22} />
                  <Skeleton width="70%" height={14} />
                  <Skeleton width="90%" height={12} />
                </View>
              </SkeletonCard>
            </View>
          ))}
        </View>
      );
    case 'field':
      return <Skeleton height={52} radius={RADIUS.md} />;
    case 'card':
    case 'list':
      return (
        <SkeletonCard>
          <View style={{ gap: SPACE.md }}>
            {Array.from({ length: block === 'card' ? 2 : 4 }, (_, k) => (
              <SkeletonRow key={k} />
            ))}
          </View>
        </SkeletonCard>
      );
  }
}

/** Squelette d'une liste dans une carte (rangées avec pastille, deux lignes, montant). */
export function ListSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <SkeletonPulse>
      <SkeletonCard>
        <View style={{ gap: SPACE.md }} accessible accessibilityRole="progressbar" accessibilityLabel={texts.common.loading}>
          {Array.from({ length: rows }, (_, k) => (
            <View key={k} style={styles.row}>
              <Skeleton width={40} height={40} radius={20} />
              <View style={{ flex: 1, gap: SPACE.xs }}>
                <Skeleton width="55%" height={14} />
                <Skeleton width="35%" height={12} />
              </View>
              <Skeleton width={64} height={14} />
            </View>
          ))}
        </View>
      </SkeletonCard>
    </SkeletonPulse>
  );
}

/* ---------- Attente plein écran ---------- */

/** Attente plein écran. L'indicateur n'apparaît qu'après `delayMs` (pas de clignotement). */
export function LoadingScreen({ label = texts.common.loading, delayMs = 300 }: { label?: string; delayMs?: number }) {
  const c = useColors();
  const [visible, setVisible] = useState(delayMs <= 0);
  useEffect(() => {
    if (delayMs <= 0) return;
    const timer = setTimeout(() => setVisible(true), delayMs);
    return () => clearTimeout(timer);
  }, [delayMs]);
  return (
    <View style={[styles.center, { backgroundColor: c.background }]} accessibilityRole="progressbar" accessibilityLabel={label}>
      {visible ? (
        <>
          <ActivityIndicator size="large" color={c.actionInk} />
          <AppText variant="bodyMd" color="onSurfaceVariant" align="center">
            {label}
          </AppText>
        </>
      ) : null}
    </View>
  );
}

/* ---------- Erreurs ---------- */

/** Erreur de chargement : message en français et « Réessayer ». */
export function ErrorState({ error, title, onRetry, fullScreen }: { error: unknown; title?: string; onRetry?: () => void; fullScreen?: boolean }) {
  const c = useColors();
  const { message } = toDisplayError(error);
  return (
    <View style={[styles.center, !fullScreen && styles.inline, fullScreen && { backgroundColor: c.background }]} accessibilityRole="alert">
      <IconBubble name="error-outline" tone="danger" size={56} />
      <AppText variant="titleMd" align="center">
        {title ?? texts.errors.loadFailed}
      </AppText>
      <AppText variant="bodyMd" color="onSurfaceVariant" align="center">
        {message}
      </AppText>
      {onRetry ? <Button label={texts.common.retry} icon="refresh" variant="outline" onPress={onRetry} /> : null}
    </View>
  );
}

/**
 * Affiche une requête TanStack Query : squelette pendant le chargement, erreur avec « Réessayer »,
 * puis le contenu. Pendant un rafraîchissement, les données déjà affichées restent visibles.
 */
export function QueryState<T>({ query, loading, errorTitle, fullScreen, children }: { query: UseQueryResult<T>; loading: ReactNode; errorTitle?: string; fullScreen?: boolean; children: (data: T) => ReactNode }) {
  if (query.isPending) return loading;
  if (query.isError) return <ErrorState error={query.error} title={errorTitle} onRetry={() => void query.refetch()} fullScreen={fullScreen} />;
  return children(query.data);
}

const styles = StyleSheet.create({
  screen: { flex: 1, gap: SPACE.lg, paddingHorizontal: SPACE.md, paddingTop: SPACE.md },
  card: { borderRadius: RADIUS.lg, borderWidth: 1, padding: SPACE.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: SPACE.sm },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: SPACE.md, padding: SPACE.xl },
  inline: { flex: 0, paddingVertical: SPACE.xl },
});
