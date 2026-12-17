import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { Icon, type IconName } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { Radius, Spacing, type ThemeColor } from '@/constants/theme';
import { useLayout } from '@/hooks/use-layout';
import { useTheme } from '@/hooks/use-theme';
import { useI18n } from '@/i18n';

/**
 * Grouped content, as in Shopify's product screens: white blocks on a grey canvas.
 * Edge-to-edge bands on phones, rounded cards on tablets (Polaris web cards).
 */
export function SectionStack({
  children,
  maxWidth = 720,
  style,
}: {
  children: ReactNode;
  maxWidth?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const { isTablet } = useLayout();
  return (
    <View
      style={[
        styles.stack,
        isTablet ? { gap: Spacing.lg, padding: Spacing.xl, maxWidth } : { gap: Spacing.sm },
        style,
      ]}
    >
      {children}
    </View>
  );
}

type SectionProps = {
  title?: string;
  subtitle?: string;
  action?: { label: string; onPress: () => void };
  children?: ReactNode;
  /** Remove inner padding (for edge-to-edge rows). */
  flush?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function Section({ title, subtitle, action, children, flush, style }: SectionProps) {
  const theme = useTheme();
  const { isTablet } = useLayout();
  return (
    <View
      style={[
        styles.section,
        { backgroundColor: theme.surface },
        isTablet && [styles.card, { borderColor: theme.border }],
        flush ? styles.flush : styles.padded,
        style,
      ]}
    >
      {(title || action) && (
        <View style={[styles.header, flush && styles.flushHeader]}>
          <View style={styles.headerText}>
            {title && (
              <Text variant="headline" accessibilityRole="header">
                {title}
              </Text>
            )}
            {subtitle && (
              <Text variant="footnote" color="textSecondary">
                {subtitle}
              </Text>
            )}
          </View>
          {action && (
            <Pressable onPress={action.onPress} hitSlop={12} accessibilityRole="button">
              {({ pressed }) => (
                <Text variant="subhead" weight="500" color="link" style={pressed && styles.pressed}>
                  {action.label}
                </Text>
              )}
            </Pressable>
          )}
        </View>
      )}
      {children}
    </View>
  );
}

type ListRowProps = {
  label: string;
  value?: string;
  valueColor?: ThemeColor;
  detail?: string;
  detailColor?: ThemeColor;
  icon?: IconName;
  onPress?: () => void;
  destructive?: boolean;
  trailing?: ReactNode;
  /** Draw a hairline above the row (for rows after the first in a flush section). */
  separator?: boolean;
};

/** A settings-style row: label left, value or control right. */
export function ListRow({
  label,
  value,
  valueColor = 'textSecondary',
  detail,
  detailColor = 'textSecondary',
  icon,
  onPress,
  destructive,
  trailing,
  separator,
}: ListRowProps) {
  const theme = useTheme();
  const { isRTL } = useI18n();
  const tone: ThemeColor = destructive ? 'danger' : 'text';
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: theme.surfacePressed }]}
    >
      {separator && (
        <View
          style={[
            styles.separator,
            { backgroundColor: theme.border, start: icon ? 52 : Spacing.lg },
          ]}
        />
      )}
      {icon && <Icon name={icon} size={20} color={destructive ? 'danger' : 'textSecondary'} />}
      <View style={styles.rowText}>
        <Text variant="body" color={tone}>
          {label}
        </Text>
        {detail && (
          <Text variant="footnote" color={detailColor}>
            {detail}
          </Text>
        )}
      </View>
      {value !== undefined && (
        <Text
          variant="body"
          color={valueColor}
          tabular
          style={[styles.value, { textAlign: isRTL ? 'left' : 'right' }]}
          numberOfLines={1}
        >
          {value}
        </Text>
      )}
      {trailing}
      {onPress && !destructive && <Icon name="chevronRight" size={14} color="textTertiary" />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  stack: { width: '100%', alignSelf: 'center' },
  section: { gap: Spacing.md },
  card: { borderRadius: Radius.lg, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  padded: { padding: Spacing.lg },
  flush: { paddingVertical: Spacing.xs, gap: 0 },
  header: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.md },
  flushHeader: { paddingHorizontal: Spacing.lg, paddingTop: Spacing.md, paddingBottom: Spacing.xs },
  headerText: { flex: 1, gap: 1 },
  pressed: { opacity: 0.6 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    minHeight: 52,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
  },
  separator: { position: 'absolute', top: 0, end: 0, height: StyleSheet.hairlineWidth },
  rowText: { flex: 1, gap: 1 },
  value: { flexShrink: 1 },
});
