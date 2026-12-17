import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui/text';
import { Spacing, type ThemeColor } from '@/constants/theme';
import { DrugThumbnail } from '@/features/drugs/components/drug-thumbnail';
import { STATUS_TONES, StatusPill } from '@/features/drugs/components/status-pill';
import { describeExpiry, getDrugStatus, isLowStock, statusLabel } from '@/features/drugs/status';
import type { DrugSummary } from '@/features/drugs/types';
import { useTheme } from '@/hooks/use-theme';
import { useI18n } from '@/i18n';

export const ROW_THUMB = 48;
/** Where row separators start, so they line up with the text, not the thumbnail. */
export const ROW_TEXT_INSET = Spacing.lg + ROW_THUMB + Spacing.md;

type DrugRowProps = {
  drug: DrugSummary;
  today: Date;
  selected?: boolean;
  onPress: (id: string) => void;
};

/**
 * Shopify product-row anatomy: thumbnail, bold name, one line of metadata
 * (with only the problematic part coloured), status badge on the right.
 */
export const DrugRow = memo(function DrugRow({ drug, today, selected, onPress }: DrugRowProps) {
  const theme = useTheme();
  const { t } = useI18n();
  const status = getDrugStatus(drug, today);
  const expiry = describeExpiry(drug.expirationDate, today, t);
  const stock = t.row.inStock(drug.quantity);

  return (
    <Pressable
      onPress={() => onPress(drug.id)}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={`${drug.name}. ${statusLabel(status, drug.quantity, t)}. ${stock}. ${expiry}.`}
      style={({ pressed }) => [
        styles.row,
        selected && { backgroundColor: theme.selected },
        pressed && !selected && { backgroundColor: theme.surfacePressed },
      ]}
    >
      <DrugThumbnail fileName={drug.coverFileName} size={ROW_THUMB} />
      <View style={styles.body}>
        <Text variant="headline" numberOfLines={1}>
          {drug.name}
        </Text>
        <DrugMeta drug={drug} today={today} />
      </View>
      <StatusPill status={status} quantity={drug.quantity} />
    </Pressable>
  );
});

/** "12 in stock  ·  Expires in 3 months", with only the problematic part coloured. */
export function DrugMeta({ drug, today }: { drug: DrugSummary; today: Date }) {
  const { t } = useI18n();
  const status = getDrugStatus(drug, today);
  const stockColor: ThemeColor = isLowStock(drug, today)
    ? STATUS_TONES.lowStock.fg
    : 'textSecondary';
  const expiryColor: ThemeColor =
    status === 'expired' || status === 'expiringSoon'
      ? STATUS_TONES[status].fg
      : drug.expirationDate
        ? 'textSecondary'
        : 'textTertiary';
  return (
    <Text variant="subhead" color="textSecondary" numberOfLines={1} tabular>
      <Text variant="subhead" color={stockColor} tabular>
        {t.row.inStock(drug.quantity)}
      </Text>
      {'  ·  '}
      <Text variant="subhead" color={expiryColor}>
        {describeExpiry(drug.expirationDate, today, t)}
      </Text>
    </Text>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    minHeight: 72,
  },
  body: { flex: 1, gap: 2 },
});
