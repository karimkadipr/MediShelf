import { StyleSheet, View } from 'react-native';

import { Icon, type IconName } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { Radius, Spacing, type ThemeColor } from '@/constants/theme';
import { statusLabel, type DrugStatus } from '@/features/drugs/status';
import { useTheme } from '@/hooks/use-theme';

export const STATUS_TONES: Record<DrugStatus, { fg: ThemeColor; bg: ThemeColor; icon: IconName }> =
  {
    expired: { fg: 'danger', bg: 'dangerSoft', icon: 'expired' },
    expiringSoon: { fg: 'warning', bg: 'warningSoft', icon: 'clock' },
    lowStock: { fg: 'lowStock', bg: 'lowStockSoft', icon: 'box' },
    ok: { fg: 'success', bg: 'successSoft', icon: 'ok' },
  };

type StatusPillProps = {
  status: DrugStatus;
  quantity: number;
  size?: 'sm' | 'md';
};

export function StatusPill({ status, quantity, size = 'sm' }: StatusPillProps) {
  const theme = useTheme();
  const tone = STATUS_TONES[status];
  return (
    <View
      style={[styles.pill, size === 'md' && styles.pillMd, { backgroundColor: theme[tone.bg] }]}
    >
      {size === 'md' && <Icon name={tone.icon} size={14} color={tone.fg} weight="semibold" />}
      <Text variant={size === 'md' ? 'footnote' : 'caption'} weight="600" color={tone.fg}>
        {statusLabel(status, quantity)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 3,
    borderRadius: Radius.pill,
    alignSelf: 'flex-start',
  },
  pillMd: { paddingHorizontal: Spacing.md - 2, paddingVertical: Spacing.xs + 1 },
});
