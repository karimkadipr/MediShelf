import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Icon, type IconName } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type EmptyStateProps = {
  icon: IconName;
  title: string;
  message?: string;
  children?: ReactNode;
};

export function EmptyState({ icon, title, message, children }: EmptyStateProps) {
  const theme = useTheme();
  return (
    <View style={styles.container}>
      <View style={[styles.iconCircle, { backgroundColor: theme.surfaceAlt }]}>
        <Icon name={icon} size={28} color="textSecondary" />
      </View>
      <Text variant="headline" align="center" style={styles.title}>
        {title}
      </Text>
      {message && (
        <Text variant="subhead" color="textSecondary" align="center" style={styles.message}>
          {message}
        </Text>
      )}
      {children && <View style={styles.actions}>{children}</View>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.xxl,
    paddingVertical: Spacing.xxxl,
    gap: Spacing.xs + 2,
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.md,
  },
  title: { fontSize: 18, lineHeight: 24 },
  message: { maxWidth: 340 },
  actions: {
    marginTop: Spacing.lg,
    gap: Spacing.xs,
    alignSelf: 'stretch',
    maxWidth: 320,
    width: '100%',
    alignItems: 'stretch',
  },
});
