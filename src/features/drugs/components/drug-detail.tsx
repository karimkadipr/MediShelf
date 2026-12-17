import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { EmptyState } from '@/components/ui/empty-state';
import { Icon, type IconName } from '@/components/ui/icon';
import { IconButton } from '@/components/ui/icon-button';
import { QuantityStepper } from '@/components/ui/quantity-stepper';
import { Text } from '@/components/ui/text';
import { Radius, Spacing, type ThemeColor } from '@/constants/theme';
import { PhotoGallery } from '@/features/drugs/components/photo-gallery';
import { STATUS_TONES, StatusPill } from '@/features/drugs/components/status-pill';
import { removeDrug, setDrugQuantity } from '@/features/drugs/drug-service';
import { useDrug, useToday } from '@/features/drugs/hooks';
import {
  describeExpiry,
  getDrugStatus,
  LOW_STOCK_THRESHOLD,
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
  /** Whether to pad for the top safe area (false when embedded below another header). */
  padTop?: boolean;
};

const BANNERS: Partial<Record<DrugStatus, { title: string; message: string }>> = {
  expired: {
    title: 'Expired',
    message: 'Remove this drug from the shelf and dispose of it safely.',
  },
  expiringSoon: { title: 'Expiring soon', message: 'Sell or return this stock first.' },
};

export function DrugDetail({ id, onBack, onEdit, onDeleted, padTop = true }: DrugDetailProps) {
  const theme = useTheme();
  const db = useSQLiteContext();
  const insets = useSafeAreaInsets();
  const today = useToday();
  const drug = useDrug(id);
  const [pendingQty, setPendingQty] = useState<number | null>(null);

  const topBar = (actions: boolean) => (
    <View style={[styles.topBar, { paddingTop: (padTop ? insets.top : 0) + Spacing.sm }]}>
      {onBack ? (
        <IconButton icon="chevronLeft" onPress={onBack} accessibilityLabel="Back to inventory" />
      ) : (
        <View />
      )}
      {actions && drug && (
        <View style={styles.actions}>
          <IconButton
            icon="edit"
            onPress={() => {
              setPendingQty(null);
              onEdit(drug.id);
            }}
            accessibilityLabel="Edit drug"
          />
          <IconButton
            icon="delete"
            variant="danger"
            onPress={() => confirmDelete()}
            accessibilityLabel="Delete drug"
          />
        </View>
      )}
    </View>
  );

  if (drug === undefined) {
    return (
      <View style={[styles.flex, { backgroundColor: theme.background }]}>
        {topBar(false)}
        <ActivityIndicator style={styles.loading} color={theme.textSecondary} />
      </View>
    );
  }

  if (drug === null) {
    return (
      <View style={[styles.flex, { backgroundColor: theme.background }]}>
        {topBar(false)}
        <EmptyState icon="pill" title="Drug not found" message="It may have been deleted." />
      </View>
    );
  }

  const status = getDrugStatus(drug, today);
  const quantity = pendingQty ?? drug.quantity;
  const banner = BANNERS[status];
  const expiryTone: ThemeColor =
    status === 'expired' || status === 'expiringSoon' ? STATUS_TONES[status].fg : 'textSecondary';

  function confirmDelete() {
    if (!drug) return;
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
  }

  const changeQuantity = (next: number) => {
    setPendingQty(next);
    setDrugQuantity(db, drug.id, next).catch((error) => {
      console.error(error);
      setPendingQty(null);
      Alert.alert('Could not update quantity', 'Please try again.');
    });
  };

  return (
    <View style={[styles.flex, { backgroundColor: theme.background }]}>
      {topBar(true)}
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.content}>
          <PhotoGallery
            key={drug.photos.map((p) => p.fileName).join('|')}
            fileNames={drug.photos.map((p) => p.fileName)}
          />

          <View style={styles.titleBlock}>
            <StatusPill status={status} quantity={quantity} size="md" />
            <Text variant="title" selectable>
              {drug.name}
            </Text>
          </View>

          {banner && (
            <View style={[styles.banner, { backgroundColor: theme[STATUS_TONES[status].bg] }]}>
              <Icon name={STATUS_TONES[status].icon} size={20} color={STATUS_TONES[status].fg} />
              <View style={styles.flex}>
                <Text variant="headline" color={STATUS_TONES[status].fg}>
                  {banner.title}
                </Text>
                <Text variant="subhead" color={STATUS_TONES[status].fg}>
                  {banner.message}
                </Text>
              </View>
            </View>
          )}

          <View style={styles.cards}>
            <InfoCard
              icon="calendar"
              label="Expires"
              value={formatDate(drug.expirationDate)}
              detail={describeExpiry(drug.expirationDate, today)}
              detailColor={expiryTone}
            />
            <InfoCard
              icon="box"
              label="In stock"
              value={`${quantity} ${quantity === 1 ? 'unit' : 'units'}`}
              detail={
                quantity === 0
                  ? 'Out of stock'
                  : quantity <= LOW_STOCK_THRESHOLD
                    ? 'Low stock, consider reordering'
                    : 'Stock level is fine'
              }
              detailColor={quantity <= LOW_STOCK_THRESHOLD ? 'lowStock' : 'textSecondary'}
            />
          </View>

          <View
            style={[styles.section, { backgroundColor: theme.surface, borderColor: theme.border }]}
          >
            <Text variant="label" color="textSecondary">
              Description
            </Text>
            <Text variant="body" color={drug.description ? 'text' : 'textTertiary'} selectable>
              {drug.description || 'No description'}
            </Text>
          </View>

          <Text variant="footnote" color="textTertiary" align="center">
            Added {formatTimestamp(drug.createdAt)} · Updated {formatTimestamp(drug.updatedAt)}
          </Text>
        </View>
      </ScrollView>

      <View
        style={[
          styles.bottomBar,
          {
            backgroundColor: theme.surface,
            borderColor: theme.border,
            paddingBottom: insets.bottom + Spacing.md,
          },
        ]}
      >
        <View style={styles.flex}>
          <Text variant="headline">Adjust stock</Text>
          <Text variant="footnote" color="textSecondary">
            Saved automatically
          </Text>
        </View>
        <QuantityStepper value={quantity} onChange={changeQuantity} />
      </View>
    </View>
  );
}

type InfoCardProps = {
  icon: IconName;
  label: string;
  value: string;
  detail: string;
  detailColor: ThemeColor;
};

function InfoCard({ icon, label, value, detail, detailColor }: InfoCardProps) {
  const theme = useTheme();
  return (
    <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
      <View style={styles.cardLabel}>
        <Icon name={icon} size={16} color="textSecondary" />
        <Text variant="label" color="textSecondary">
          {label}
        </Text>
      </View>
      <Text variant="headline" style={styles.cardValue}>
        {value}
      </Text>
      <Text variant="footnote" color={detailColor}>
        {detail}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  loading: { marginTop: Spacing.xxxl },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.sm,
  },
  actions: { flexDirection: 'row', gap: Spacing.sm },
  scrollContent: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xxl,
    paddingTop: Spacing.xs,
  },
  content: { width: '100%', maxWidth: 720, alignSelf: 'center', gap: Spacing.lg },
  titleBlock: { gap: Spacing.sm },
  banner: {
    flexDirection: 'row',
    gap: Spacing.md,
    padding: Spacing.lg,
    borderRadius: Radius.lg,
  },
  cards: { flexDirection: 'row', gap: Spacing.md },
  card: {
    flex: 1,
    padding: Spacing.lg,
    borderRadius: Radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    gap: Spacing.xs,
  },
  cardLabel: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs + 2 },
  cardValue: { fontSize: 18, marginTop: Spacing.xs },
  section: {
    padding: Spacing.lg,
    borderRadius: Radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    gap: Spacing.sm,
  },
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.lg,
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
});
