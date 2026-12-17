import { Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui/text';
import { ControlHeight, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type ChipProps = {
  label: string;
  count?: number;
  selected: boolean;
  onPress: () => void;
  /** Small colored dot shown before the label, matching the status badge colour. */
  dotColor?: string;
};

/** Shopify-style view tab: plain text, grey pill fill when selected. */
export function Chip({ label, count, selected, onPress, dotColor }: ChipProps) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="tab"
      accessibilityState={{ selected }}
      accessibilityLabel={count === undefined ? label : `${label}, ${count}`}
      hitSlop={{ top: 4, bottom: 4 }}
      style={({ pressed }) => [
        styles.chip,
        selected && { backgroundColor: theme.surfaceAlt },
        pressed && !selected && { backgroundColor: theme.surfacePressed },
      ]}
    >
      {dotColor && <View style={[styles.dot, { backgroundColor: dotColor }]} />}
      <Text
        variant="subhead"
        weight={selected ? '600' : '500'}
        color={selected ? 'text' : 'textSecondary'}
      >
        {label}
      </Text>
      {count !== undefined && (
        <Text variant="footnote" weight="500" color="textTertiary" tabular>
          {count}
        </Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs + 2,
    height: ControlHeight.sm,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.pill,
  },
  dot: { width: 7, height: 7, borderRadius: 4 },
});
