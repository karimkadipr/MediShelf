import { StyleSheet, Text as RNText, type TextProps as RNTextProps } from 'react-native';

import type { ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useI18n } from '@/i18n';

/**
 * Type scale (Polaris-mobile flavoured):
 * - largeTitle: screen titles
 * - title: the drug name on the detail screen
 * - headline: section titles, row titles, buttons
 * - body / subhead / footnote / caption: content, from primary to smallest
 * - label: field labels and small emphasised metadata
 */
export type TextVariant =
  'largeTitle' | 'title' | 'headline' | 'body' | 'subhead' | 'footnote' | 'caption' | 'label';

export type TextProps = RNTextProps & {
  variant?: TextVariant;
  color?: ThemeColor;
  weight?: '400' | '500' | '600' | '700';
  align?: 'left' | 'center' | 'right';
  /** Tabular figures, so changing numbers don't jitter. */
  tabular?: boolean;
};

export function Text({
  variant = 'body',
  color = 'text',
  weight,
  align,
  tabular,
  style,
  ...rest
}: TextProps) {
  const theme = useTheme();
  const { isRTL } = useI18n();
  return (
    <RNText
      maxFontSizeMultiplier={1.6}
      style={[
        styles[variant],
        // Paragraphs follow the app's language, not the device's (Arabic UI on an
        // English phone, or the reverse), so the natural alignment is set explicitly.
        isRTL ? styles.rtl : styles.ltr,
        { color: theme[color] },
        weight && { fontWeight: weight },
        align && { textAlign: align },
        tabular && styles.tabular,
        style,
      ]}
      {...rest}
    />
  );
}

const styles = StyleSheet.create({
  largeTitle: { fontSize: 28, lineHeight: 34, fontWeight: '700', letterSpacing: -0.6 },
  title: { fontSize: 22, lineHeight: 28, fontWeight: '700', letterSpacing: -0.4 },
  headline: { fontSize: 16, lineHeight: 22, fontWeight: '600', letterSpacing: -0.1 },
  body: { fontSize: 16, lineHeight: 22, fontWeight: '400' },
  subhead: { fontSize: 14, lineHeight: 20, fontWeight: '400' },
  footnote: { fontSize: 13, lineHeight: 18, fontWeight: '400' },
  caption: { fontSize: 12, lineHeight: 16, fontWeight: '500' },
  label: { fontSize: 13, lineHeight: 18, fontWeight: '600' },
  tabular: { fontVariant: ['tabular-nums'] },
  ltr: { textAlign: 'left', writingDirection: 'ltr' },
  rtl: { textAlign: 'right', writingDirection: 'rtl' },
});
