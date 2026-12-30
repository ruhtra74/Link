/**
 * Paramètres (maquette « Configuration & préférences »).
 * Fonctionnel dès maintenant : couleur d'accentuation (aperçu) et mode d'affichage.
 * Étape 2.10 : enregistrement de la couleur dans l'entreprise. Le reste suit les étapes du plan.
 */
import { useEffect, useState, type ReactNode } from 'react';
import { router } from 'expo-router';
import { Alert, Pressable, StyleSheet, View } from 'react-native';

import { useOpenFiscalYear } from '../../../data/queries';
import { LOCK_DELAY_OPTIONS, lockDelayLabel, type LockDelay } from '../../../lib/inactivity';
import { fill, texts } from '../../../i18n';
import { KEYS, readSecure, writeSecure } from '../../../platform/secure-storage';
import { useSession } from '../../../providers/SessionProvider';
import { ACCENT_PRESETS, CUSTOM_ACCENT_GRID, isHexColor } from '../../../theme/presets';
import { useTheme } from '../../../theme/ThemeProvider';
import { RADIUS, SPACE } from '../../../theme/tokens';
import type { DisplayMode } from '../../../theme/types';
import { AccentPresetPicker } from '../../../ui/AccentPicker';
import { AppText } from '../../../ui/AppText';
import { Card } from '../../../ui/Card';
import { Badge, SegmentedControl, Toggle } from '../../../ui/controls';
import { Icon, type IconName } from '../../../ui/Icon';
import { ListRow, PageTitle, Screen, showComingSoon } from '../../../ui/layout';
import { TextField } from '../../../ui/TextField';
import { Deferred, ScreenSkeleton } from '../../../ui/loading';

const comingSoonBadge = <Badge label={texts.common.comingSoon} icon="schedule" />;

/** Squelette affiché le temps de construire l'écran (premier passage sur l'onglet). */
export default function ParametresScreen() {
  return (
    <Deferred fallback={<ScreenSkeleton blocks={['title', 'list', 'card', 'card']} />}>
      <Parametres />
    </Deferred>
  );
}

function Parametres() {
  const s = texts.settings;
  const { theme, displayMode, setDisplayMode, setAccent } = useTheme();
  const c = theme.colors;
  const [customOpen, setCustomOpen] = useState(false);
  const [hexInput, setHexInput] = useState('');
  const [push, setPush] = useState(false);
  const { signOut, lockDelay, setLockDelay } = useSession();
  const openYear = useOpenFiscalYear();

  useEffect(() => {
    readSecure(KEYS.pushNotifications).then((v) => setPush(v === '1')).catch(() => undefined);
  }, []);

  const isPreset = ACCENT_PRESETS.some((p) => p.hex === theme.accentHex);
  const hexValue = hexInput.startsWith('#') ? hexInput : `#${hexInput}`;

  return (
    <Screen>
      <PageTitle overline={s.overline} title={s.title} subtitle={s.subtitle} />

      <Section icon="storefront" title={s.company}>
        <ListRow icon="edit" title="Nom, activité et coordonnées" subtitle="Étape 2.10" onPress={showComingSoon} />
        <ListRow icon="photo-camera" title="Logo de l’entreprise" right={comingSoonBadge} onPress={showComingSoon} />
      </Section>

      <Section icon="palette" title={s.appearance}>
        <AppText variant="labelMd" color="onSurfaceVariant">
          {s.accent}
        </AppText>
        <AccentPresetPicker value={theme.accentHex} onChange={setAccent} />
        <Pressable
          onPress={() => setCustomOpen((o) => !o)}
          accessibilityRole="button"
          accessibilityState={{ selected: !isPreset, expanded: customOpen }}
          style={[styles.customButton, { backgroundColor: !isPreset ? c.actionContainer : 'transparent', borderColor: !isPreset ? c.actionInk : c.outline }]}
        >
          <View style={[styles.swatchDot, { backgroundColor: !isPreset ? theme.accentHex : c.surfaceHigh }]}>
            <Icon name={!isPreset ? 'check' : 'colorize'} size={16} rawColor={!isPreset ? '#FFFFFF' : c.onSurfaceVariant} />
          </View>
          <AppText variant="labelLg" style={{ color: !isPreset ? c.onActionContainer : c.onSurface }}>
            {s.customAccent}
          </AppText>
          <Icon name={customOpen ? 'expand-less' : 'expand-more'} color="onSurfaceVariant" />
        </Pressable>
        {customOpen ? (
          <View style={{ gap: SPACE.sm }}>
            <View style={styles.grid}>
              {CUSTOM_ACCENT_GRID.map((hex) => {
                const selected = theme.accentHex === hex;
                return (
                  <Pressable
                    key={hex}
                    accessibilityRole="radio"
                    accessibilityState={{ selected }}
                    accessibilityLabel={`Couleur ${hex}`}
                    onPress={() => setAccent(hex)}
                    style={[styles.gridRing, { borderColor: selected ? c.actionInk : 'transparent' }]}
                  >
                    <View style={[styles.gridDot, { backgroundColor: hex }]}>{selected ? <Icon name="check" size={18} rawColor="#FFFFFF" /> : null}</View>
                  </Pressable>
                );
              })}
            </View>
            <TextField
              label="Code couleur (#RRGGBB)"
              value={hexInput}
              onChangeText={(v) => {
                setHexInput(v);
                const value = v.startsWith('#') ? v : `#${v}`;
                if (isHexColor(value)) setAccent(value);
              }}
              autoCapitalize="characters"
              autoCorrect={false}
              maxLength={7}
              placeholder="#FC6018"
              error={hexInput && !isHexColor(hexValue) ? 'Format attendu : # suivi de 6 caractères (0-9, A-F).' : null}
            />
          </View>
        ) : null}

        {/* Couleur réellement utilisée pour les boutons dans ce mode. */}
        <View style={[styles.preview, { backgroundColor: c.surfaceLow }]}>
          <View style={[styles.previewButton, { backgroundColor: c.action }]}>
            <AppText variant="labelMd" style={{ color: c.onAction }}>
              Bouton
            </AppText>
          </View>
          <AppText variant="bodySm" color="onSurfaceVariant" style={{ flex: 1 }}>
            {theme.accentAdjusted
              ? `Couleur ajustée pour rester lisible en mode ${theme.mode === 'dark' ? 'sombre' : 'clair'}.`
              : 'Couleur utilisée telle quelle.'}{' '}
            Enregistrement pour toute l’entreprise : étape 2.10.
          </AppText>
        </View>

        <AppText variant="labelMd" color="onSurfaceVariant" style={{ marginTop: SPACE.xs }}>
          {s.displayMode}
        </AppText>
        <SegmentedControl<DisplayMode>
          value={displayMode}
          onChange={setDisplayMode}
          options={[
            { value: 'light', label: s.modeLight, icon: 'light-mode' },
            { value: 'dark', label: s.modeDark, icon: 'dark-mode' },
            { value: 'auto', label: s.modeAuto, icon: 'brightness-auto' },
          ]}
        />
      </Section>

      <Section icon="language" title={s.language}>
        <ListRow icon="translate" title={s.languageValue} subtitle="Anglais : bientôt disponible" onPress={showComingSoon} />
      </Section>

      <Section icon="lock-outline" title={s.security}>
        <View style={{ gap: SPACE.xs, paddingVertical: SPACE.xs }}>
          <AppText variant="titleMd">{texts.session.autoLock}</AppText>
          <AppText variant="bodySm" color="onSurfaceVariant">
            {texts.session.autoLockDetail}
          </AppText>
          <SegmentedControl<LockDelay>
            value={lockDelay}
            onChange={setLockDelay}
            options={LOCK_DELAY_OPTIONS.map((m) => ({ value: m, label: lockDelayLabel(m) }))}
          />
        </View>
        <ListRow icon="key" title={s.password} subtitle={s.passwordDetail} onPress={() => router.push('/mot-de-passe')} />
        <ListRow
          icon="logout"
          title={texts.session.signOut}
          subtitle={texts.session.signOutDetail}
          onPress={() =>
            Alert.alert(texts.session.signOut, texts.session.signOutConfirm, [
              { text: texts.common.cancel, style: 'cancel' },
              { text: texts.session.signOut, style: 'destructive', onPress: signOut },
            ])
          }
        />
      </Section>

      <Section icon="notifications-none" title={s.notifications}>
        <SettingSwitch
          title={s.pushStock}
          detail={s.pushStockDetail}
          value={push}
          onChange={(v) => {
            setPush(v);
            writeSecure(KEYS.pushNotifications, v ? '1' : '0').catch(() => undefined);
          }}
          badge
        />
        <SettingSwitch title={s.deleteAfterSync} detail={s.deleteAfterSyncDetail} value={false} disabled badge />
      </Section>

      <Section icon="calendar-month" title={s.fiscalYears}>
        {openYear.data ? (
          <ListRow icon="event-available" title={fill(texts.fiscalYear.current, { name: openYear.data.name })} subtitle="Clôture et historique : étape 2.8" onPress={showComingSoon} />
        ) : openYear.data === null ? (
          <ListRow icon="event-busy" title={texts.fiscalYear.noneTitle} subtitle={texts.fiscalYear.noneDetail} onPress={() => router.push('/nouvel-exercice')} />
        ) : null}
      </Section>

      <Section icon="build" title={s.maintenance}>
        <ListRow icon="cloud-upload" title={s.backup} right={comingSoonBadge} onPress={showComingSoon} />
        <ListRow icon="file-download" title={s.export} right={comingSoonBadge} onPress={showComingSoon} />
        <ListRow icon="support-agent" title={s.support} right={comingSoonBadge} onPress={showComingSoon} />
      </Section>
    </Screen>
  );
}

/** Section de réglages : carte neutre, titre avec icône décorative (neutre). */
function Section({ icon, title, children }: { icon: IconName; title: string; children: ReactNode }) {
  return (
    <Card>
      <View style={{ gap: SPACE.sm }}>
        <View style={styles.sectionTitle}>
          <Icon name={icon} color="onSurfaceVariant" />
          <AppText variant="titleMd">{title}</AppText>
        </View>
        {children}
      </View>
    </Card>
  );
}

function SettingSwitch({ title, detail, value, onChange, disabled, badge }: { title: string; detail: string; value: boolean; onChange?: (v: boolean) => void; disabled?: boolean; badge?: boolean }) {
  return (
    <View style={styles.switchRow}>
      <View style={{ flex: 1, gap: 4 }}>
        <AppText variant="titleMd">{title}</AppText>
        <AppText variant="bodySm" color="onSurfaceVariant">
          {detail}
        </AppText>
        {badge ? comingSoonBadge : null}
      </View>
      <Toggle value={value} onValueChange={onChange} disabled={disabled} label={title} />
    </View>
  );
}

const styles = StyleSheet.create({
  sectionTitle: { flexDirection: 'row', alignItems: 'center', gap: SPACE.xs },
  swatchDot: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  customButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: SPACE.xs, padding: SPACE.sm, borderRadius: RADIUS.md, borderWidth: 1.5 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACE.xs, justifyContent: 'space-between' },
  gridRing: { width: 48, height: 48, borderRadius: 24, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  gridDot: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  preview: { flexDirection: 'row', alignItems: 'center', gap: SPACE.sm, padding: SPACE.sm, borderRadius: RADIUS.md },
  previewButton: { paddingHorizontal: SPACE.md, paddingVertical: SPACE.xs, borderRadius: RADIUS.full },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: SPACE.sm, paddingVertical: SPACE.xs },
});
