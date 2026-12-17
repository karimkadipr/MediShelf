import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { Spacing } from '@/constants/theme';
import { DrugThumbnail } from '@/features/drugs/components/drug-thumbnail';
import { STATUS_TONES, StatusPill } from '@/features/drugs/components/status-pill';
import { describeExpiry, getDrugStatus, statusLabel } from '@/features/drugs/status';
import type { DrugSummary } from '@/features/drugs/types';
import { useTheme } from '@/hooks/use-theme';

type DrugRowProps = {
  drug: DrugSummary;
  today: Date;
  selected?: boolean;
  showChevron?: boolean;
  onPress: (id: string) => void;
};

export const DrugRow = memo(function DrugRow({
  drug,
  today,
  selected,
  showChevron,
  onPress,
}: DrugRowProps) {
  const theme = useTheme();
  const status = getDrugStatus(drug, today);
  const expiryColor =
    status === 'expired' || status === 'expiringSoon' ? STATUS_TONES[status].fg : 'textSecondary';
  const stockColor = status === 'lowStock' ? STATUS_TONES.lowStock.fg : 'textSecondary';
  const expiry = describeExpiry(drug.expirationDate, today);

  return (
    <Pressable
      onPress={() => onPress(drug.id)}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={`${drug.name}, ${drug.quantity} in stock, ${expiry}, ${statusLabel(status, drug.quantity)}`}
      style={({ pressed }) => [
        styles.row,
        selected && { backgroundColor: theme.primarySoft },
        pressed && !selected && { backgroundColor: theme.surfacePressed },
      ]}
    >
      <DrugThumbnail fileName={drug.coverFileName} />
      <View style={styles.body}>
        <Text variant="headline" numberOfLines={1}>
          {drug.name}
        </Text>
        <Text variant="subhead" color={stockColor} numberOfLines={1}>
          {drug.quantity === 0 ? 'Out of stock' : `${drug.quantity} in stock`}
        </Text>
        <Text variant="footnote" color={expiryColor} numberOfLines={1}>
          {expiry}
        </Text>
      </View>
      <View style={styles.trailing}>
        <StatusPill status={status} quantity={drug.quantity} />
        {showChevron && <Icon name="chevronRight" size={14} color="textTertiary" />}
      </View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    minHeight: 80,
  },
  body: { flex: 1, gap: 1 },
  trailing: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
});
