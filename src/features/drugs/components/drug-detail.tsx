import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { Icon } from '@/components/ui/icon';
import { IconButton } from '@/components/ui/icon-button';
import { QuantityStepper } from '@/components/ui/quantity-stepper';
import { ScreenHeader } from '@/components/ui/screen-header';
import { ListRow, Section, SectionStack } from '@/components/ui/section';
import { Text } from '@/components/ui/text';
import { Radius, Spacing, type ThemeColor } from '@/constants/theme';
import { PhotoGallery } from '@/features/drugs/components/photo-gallery';
import { STATUS_TONES, StatusPill } from '@/features/drugs/components/status-pill';
import { removeDrug, setDrugQuantity } from '@/features/drugs/drug-service';
import { useDrug, useToday } from '@/features/drugs/hooks';
import {
  describeExpiry,
  getDrugStatus,
  isExpired,
  isLowStock,
  type DrugStatus,
} from '@/features/drugs/status';
import { formatDate, formatTimestamp } from '@/lib/dates';
import { useTheme } from '@/hooks/use-theme';

type DrugDetailProps = {
  id: string;
  /** Shown on phones, where the detail is a pushed screen. */
  onBack?: () => void;
  onEdit: (id: string) => void;
  onDeleted: () => void;
};

/** Polaris banners for statuses that need action. */
const BANNERS: Partial<Record<DrugStatus, { title: string; message: string }>> = {
  expired: {
    title: 'Do not dispense',
    message: 'This drug has expired. Take it off the shelf and dispose of it safely.',
  },
  expiringSoon: {
    title: 'Use this stock first',
    message: 'Sell or return it before it expires.',
  },
};

/** Scroll distance after which the drug name moves into the header. */
const TITLE_SCROLL_THRESHOLD = 140;

export function DrugDetail({ id, onBack, onEdit, onDeleted }: DrugDetailProps) {
  const theme = useTheme();
  const db = useSQLiteContext();
  const insets = useSafeAreaInsets();
  const today = useToday();
  const drug = useDrug(id);
  const [pendingQty, setPendingQty] = useState<number | null>(null);
  const [scrolled, setScrolled] = useState(false);

  const back = onBack && (
    <IconButton icon="chevronLeft" onPress={onBack} accessibilityLabel="Back to inventory" />
  );

  if (!drug) {
    return (
      <View style={[styles.flex, { backgroundColor: theme.background }]}>
        <ScreenHeader topInset={insets.top} left={back} />
        {drug === undefined ? (
          <ActivityIndicator style={styles.loading} color={theme.textSecondary} />
        ) : (
          <EmptyState icon="pill" title="Drug not found" message="It may have been deleted." />
        )}
      </View>
    );
  }

  const status = getDrugStatus(drug, today);
  const quantity = pendingQty ?? drug.quantity;
  const live = { ...drug, quantity };
  const banner = BANNERS[status];
  const expiryTone: ThemeColor =
    status === 'expired' || status === 'expiringSoon' ? STATUS_TONES[status].fg : 'textSecondary';
  const edit = () => {
    setPendingQty(null);
    onEdit(drug.id);
  };

  const confirmDelete = () => {
    Alert.alert(
      `Delete “${drug.name}”?`,
      'This permanently removes the drug and its photos from this device.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await removeDrug(db, drug.id);
              onDeleted();
            } catch (error) {
              console.error(error);
              Alert.alert('Could not delete', 'Something went wrong. Please try again.');
            }
          },
        },
      ],
    );
  };

  const changeQuantity = (next: number) => {
    setPendingQty(next);
    setDrugQuantity(db, drug.id, next).catch((error) => {
      console.error(error);
      setPendingQty(null);
      Alert.alert('Could not update quantity', 'Please try again.');
    });
  };

  const stockNote = isExpired(live, today)
    ? null
    : quantity === 0
      ? { text: 'Out of stock. Reorder now.', color: STATUS_TONES.lowStock.fg }
      : isLowStock(live, today)
        ? { text: 'Running low. Consider reordering.', color: STATUS_TONES.lowStock.fg }
        : null;

  return (
    <View style={[styles.flex, { backgroundColor: theme.background }]}>
      <ScreenHeader
        topInset={insets.top}
        title={scrolled ? drug.name : undefined}
        bordered={scrolled}
        tone={onBack ? 'surface' : 'canvas'}
        left={back}
        right={
          <Button
            label="Edit"
            variant="secondary"
            size="sm"
            onPress={edit}
            // On the grey tablet canvas a grey pill disappears; lift it onto white.
            style={!onBack && { backgroundColor: theme.surface }}
          />
        }
      />

      <ScrollView
        contentContainerStyle={{ paddingBottom: insets.bottom + Spacing.xxl }}
        scrollEventThrottle={16}
        onScroll={(e) => {
          const next = e.nativeEvent.contentOffset.y > TITLE_SCROLL_THRESHOLD;
          if (next !== scrolled) setScrolled(next);
        }}
      >
        <SectionStack>
          <Section>
            <PhotoGallery
              key={drug.photos.map((p) => p.fileName).join('|')}
              fileNames={drug.photos.map((p) => p.fileName)}
            />
            <View style={styles.titleBlock}>
              <Text variant="title" selectable accessibilityRole="header">
                {drug.name}
              </Text>
              <StatusPill status={status} quantity={quantity} size="md" />
            </View>
            {banner && (
              <View style={[styles.banner, { backgroundColor: theme[STATUS_TONES[status].bg] }]}>
                <Icon name={STATUS_TONES[status].icon} size={20} color={STATUS_TONES[status].fg} />
                <View style={styles.flex}>
                  <Text variant="label" color={STATUS_TONES[status].fg}>
                    {banner.title}
                  </Text>
                  <Text variant="subhead" color={STATUS_TONES[status].fg}>
                    {banner.message}
                  </Text>
                </View>
              </View>
            )}
          </Section>

          <Section title="Stock & expiry" subtitle="Stock changes save automatically" flush>
            <ListRow
              label="In stock"
              trailing={
                <QuantityStepper value={quantity} onChange={changeQuantity} label="Stock" />
              }
            />
            {stockNote && (
              <View style={styles.note}>
                <Icon name="info" size={16} color={stockNote.color} />
                <Text variant="footnote" color={stockNote.color}>
                  {stockNote.text}
                </Text>
              </View>
            )}
            <ListRow
              separator
              label="Expiration date"
              value={drug.expirationDate ? formatDate(drug.expirationDate) : 'Add'}
              valueColor={drug.expirationDate ? 'text' : 'link'}
              detail={
                drug.expirationDate ? describeExpiry(drug.expirationDate, today) : 'Not recorded'
              }
              detailColor={drug.expirationDate ? expiryTone : 'textTertiary'}
              onPress={drug.expirationDate ? undefined : edit}
            />
          </Section>

          <Section
            title="Description"
            action={{ label: drug.description ? 'Edit' : 'Add', onPress: edit }}
          >
            <Text variant="body" color={drug.description ? 'text' : 'textTertiary'} selectable>
              {drug.description || 'No description yet.'}
            </Text>
          </Section>

          <Section title="History" flush>
            <ListRow label="Added" value={formatTimestamp(drug.createdAt)} />
            <ListRow separator label="Last updated" value={formatTimestamp(drug.updatedAt)} />
          </Section>

          <Section flush>
            <ListRow label="Delete drug" icon="trash" destructive onPress={confirmDelete} />
          </Section>
        </SectionStack>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  loading: { marginTop: Spacing.xxxl },
  titleBlock: { gap: Spacing.sm, paddingTop: Spacing.xs, alignItems: 'flex-start' },
  banner: {
    flexDirection: 'row',
    gap: Spacing.md,
    padding: Spacing.md,
    borderRadius: Radius.md,
  },
  note: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs + 2,
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.sm,
    marginTop: -Spacing.xs,
  },
});
