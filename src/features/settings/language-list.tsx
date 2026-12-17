import * as Haptics from 'expo-haptics';
import { Platform, StyleSheet, View } from 'react-native';

import { FormGroup, FormRow } from '@/components/ui/form';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { useTheme } from '@/hooks/use-theme';
import { LANGUAGES, setLocale, useI18n, type Locale } from '@/i18n';

/** Short mark for each language, shown in a circle like a flagless flag. */
const GLYPHS: Record<Locale, string> = { ar: 'ع', fr: 'Fr', en: 'En' };

/**
 * The three languages as radio rows. Each is written in its own language, so a user who
 * can't read the current one still finds theirs. Choosing applies immediately.
 */
export function LanguageList({ title }: { title?: string }) {
  const theme = useTheme();
  const { locale } = useI18n();

  const choose = (code: Locale) => {
    if (code === locale) return;
    if (Platform.OS !== 'web') void Haptics.selectionAsync();
    setLocale(code);
  };

  return (
    <FormGroup title={title}>
      {LANGUAGES.map(({ code, nativeName, englishName }) => {
        const selected = code === locale;
        return (
          <FormRow
            key={code}
            onPress={() => choose(code)}
            accessibilityLabel={`${nativeName}, ${englishName}`}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            style={styles.row}
          >
            <View
              style={[
                styles.glyph,
                { backgroundColor: selected ? theme.primary : theme.surfaceAlt },
              ]}
            >
              <Text
                variant="headline"
                align="center"
                style={{ color: selected ? theme.onPrimary : theme.text }}
              >
                {GLYPHS[code]}
              </Text>
            </View>
            <View style={styles.flex}>
              <Text variant="headline">{nativeName}</Text>
              {nativeName !== englishName && (
                <Text variant="footnote" color="textSecondary">
                  {englishName}
                </Text>
              )}
            </View>
            <View
              style={[
                styles.radio,
                selected
                  ? { backgroundColor: theme.primary, borderColor: theme.primary }
                  : { borderColor: theme.borderStrong },
              ]}
            >
              {selected && <Icon name="check" size={14} tint={theme.onPrimary} weight="bold" />}
            </View>
          </FormRow>
        );
      })}
    </FormGroup>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { minHeight: 68 },
  glyph: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radio: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
