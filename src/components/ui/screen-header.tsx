import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui/text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type ScreenHeaderProps = {
  title?: string;
  left?: ReactNode;
  right?: ReactNode;
  /** Extra top padding, e.g. the status-bar inset. */
  topInset?: number;
  /** Show a hairline under the header (once content scrolls beneath it). */
  bordered?: boolean;
  /** surface: white bar (phones, modals); canvas: blends into the grey canvas (tablet panes). */
  tone?: 'surface' | 'canvas';
};

/** Shopify-style navigation bar: pill actions on both sides, centred title. */
export function ScreenHeader({
  title,
  left,
  right,
  topInset = 0,
  bordered,
  tone = 'surface',
}: ScreenHeaderProps) {
  const theme = useTheme();
  return (
    <View
      style={[
        styles.bar,
        {
          paddingTop: topInset + Spacing.sm,
          backgroundColor: tone === 'surface' ? theme.surface : theme.background,
          borderBottomColor: bordered ? theme.border : 'transparent',
        },
      ]}
    >
      <View style={[styles.side, styles.left]}>{left}</View>
      <Text variant="headline" numberOfLines={1} style={styles.title} accessibilityRole="header">
        {title}
      </Text>
      <View style={[styles.side, styles.right]}>{right}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    minHeight: 52,
  },
  side: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  left: { justifyContent: 'flex-start' },
  right: { justifyContent: 'flex-end' },
  title: { flexShrink: 1, textAlign: 'center', paddingHorizontal: Spacing.sm },
});
