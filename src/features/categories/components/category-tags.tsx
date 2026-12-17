import { StyleSheet, View } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/** Read-only category names as small grey tags that wrap onto several lines. */
export function CategoryTags({ names }: { names: readonly string[] }) {
  const theme = useTheme();
  return (
    <View style={styles.wrap}>
      {names.map((name) => (
        <View key={name} style={[styles.tag, { backgroundColor: theme.surfaceAlt }]}>
          <Icon name="tag" size={12} color="textSecondary" />
          <Text variant="footnote" weight="500" numberOfLines={1}>
            {name}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.xs + 2 },
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: Radius.sm,
    maxWidth: '100%',
  },
});
