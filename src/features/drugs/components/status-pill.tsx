import { StyleSheet, View } from 'react-native';

import { Icon, type IconName } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { Radius, Spacing, type ThemeColor } from '@/constants/theme';
import { statusLabel, type DrugStatus } from '@/features/drugs/status';
import { useTheme } from '@/hooks/use-theme';
import { useI18n } from '@/i18n';

/** Polaris badge tones: critical, warning, info, success. */
export const STATUS_TONES: Record<DrugStatus, { fg: ThemeColor; bg: ThemeColor; icon: IconName }> =
  {
    expired: { fg: 'danger', bg: 'dangerSoft', icon: 'expired' },
    expiringSoon: { fg: 'warning', bg: 'warningSoft', icon: 'clock' },
    lowStock: { fg: 'info', bg: 'infoSoft', icon: 'box' },
    ok: { fg: 'success', bg: 'successSoft', icon: 'ok' },
  };

type StatusPillProps = {
  status: DrugStatus;
  quantity: number;
  size?: 'sm' | 'md';
};

/** Polaris-style badge: small rounded rectangle, soft fill, dark tinted text. */
export function StatusPill({ status, quantity, size = 'sm' }: StatusPillProps) {
  const theme = useTheme();
  const { t } = useI18n();
  const tone = STATUS_TONES[status];
  const md = size === 'md';
  return (
    <View style={[styles.badge, md && styles.badgeMd, { backgroundColor: theme[tone.bg] }]}>
      {md && <Icon name={tone.icon} size={14} color={tone.fg} weight="semibold" />}
      <Text variant={md ? 'label' : 'caption'} weight="600" color={tone.fg} numberOfLines={1}>
        {statusLabel(status, quantity, t)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: Radius.sm,
  },
  badgeMd: { paddingHorizontal: Spacing.sm + 2, paddingVertical: Spacing.xs, gap: Spacing.xs + 1 },
});
