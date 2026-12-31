/** Navigation entre les pages d'une liste : « Précédente · Page 2 sur 7 · Suivante ». Rien s'il n'y a qu'une page. */
import { StyleSheet, View } from 'react-native';

import { fill, texts } from '../i18n';
import { SPACE } from '../theme/tokens';
import { AppText } from './AppText';
import { Button } from './Button';

const h = texts.history;

export function Pager({ page, pageCount, onChange }: { page: number; pageCount: number; onChange: (page: number) => void }) {
  if (pageCount <= 1) return null;
  return (
    <View style={styles.pager}>
      <Button label={h.previous} icon="chevron-left" variant="outline" size="sm" onPress={() => onChange(page - 1)} disabled={page === 0} />
      <AppText variant="labelLg" color="onSurfaceVariant" accessibilityLiveRegion="polite">
        {fill(h.page, { page: page + 1, pages: pageCount })}
      </AppText>
      <Button label={h.next} icon="chevron-right" variant="outline" size="sm" onPress={() => onChange(page + 1)} disabled={page >= pageCount - 1} />
    </View>
  );
}

const styles = StyleSheet.create({
  pager: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: SPACE.sm },
});
