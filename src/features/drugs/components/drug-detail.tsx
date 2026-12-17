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
import { setDrugCategories } from '@/features/categories/category-service';
import { CategoryPicker } from '@/features/categories/components/category-picker';
import { CategoryTags } from '@/features/categories/components/category-tags';
import { useCategories } from '@/features/categories/hooks';
import { categoryNames } from '@/features/categories/names';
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
import { useI18n, type Strings } from '@/i18n';

type DrugDetailProps = {
  id: string;
  /** Shown on phones, where the detail is a pushed screen. */
  onBack?: () => void;
  onEdit: (id: string) => void;
  onDeleted: () => void;
};

/** Polaris banners for statuses that need action. */
function bannerFor(status: DrugStatus, t: Strings): { title: string; message: string } | null {
  if (status === 'expired')
    return { title: t.detail.expiredBannerTitle, message: t.detail.expiredBannerMessage };
  if (status === 'expiringSoon')
    return { title: t.detail.soonBannerTitle, message: t.detail.soonBannerMessage };
  return null;
}

/** Scroll distance after which the drug name moves into the header. */
const TITLE_SCROLL_THRESHOLD = 140;

export function DrugDetail({ id, onBack, onEdit, onDeleted }: DrugDetailProps) {
  const theme = useTheme();
  const db = useSQLiteContext();
  const insets = useSafeAreaInsets();
  const today = useToday();
  const { t } = useI18n();
  const drug = useDrug(id);
  const [pendingQty, setPendingQty] = useState<number | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const { categories } = useCategories();

  const back = onBack && (
    <IconButton icon="chevronLeft" onPress={onBack} accessibilityLabel={t.detail.back} />
  );

  if (!drug) {
    return (
      <View style={[styles.flex, { backgroundColor: theme.background }]}>
        <ScreenHeader topInset={insets.top} left={back} />
        {drug === undefined ? (
          <ActivityIndicator style={styles.loading} color={theme.textSecondary} />
        ) : (
          <EmptyState icon="pill" title={t.detail.notFound} message={t.detail.notFoundMessage} />
        )}
      </View>
    );
  }

  const status = getDrugStatus(drug, today);
  const quantity = pendingQty ?? drug.quantity;
  const live = { ...drug, quantity };
  const banner = bannerFor(status, t);
  const expiryTone: ThemeColor =
    status === 'expired' || status === 'expiringSoon' ? STATUS_TONES[status].fg : 'textSecondary';
  const edit = () => {
    setPendingQty(null);
    onEdit(drug.id);
  };

  const confirmDelete = () => {
    Alert.alert(t.detail.deleteTitle(drug.name), t.detail.deleteMessage, [
      { text: t.common.cancel, style: 'cancel' },
      {
        text: t.common.delete,
        style: 'destructive',
        onPress: async () => {
          try {
            await removeDrug(db, drug.id);
            onDeleted();
          } catch (error) {
            console.error(error);
            Alert.alert(t.detail.deleteFailed, t.common.somethingWrong);
          }
        },
      },
    ]);
  };

  const changeQuantity = (next: number) => {
    setPendingQty(next);
    setDrugQuantity(db, drug.id, next).catch((error) => {
      console.error(error);
      setPendingQty(null);
      Alert.alert(t.detail.quantityFailed, t.common.tryAgain);
    });
  };

  const names = categoryNames(drug.categoryIds, categories);
  const changeCategories = (ids: string[]) => {
    setDrugCategories(db, drug.id, ids).catch((error) => {
      console.error(error);
      Alert.alert(t.categories.saveFailed, t.common.tryAgain);
    });
  };

  const stockNote = isExpired(live, today)
    ? null
    : quantity === 0
      ? { text: t.detail.outOfStockNote, color: STATUS_TONES.lowStock.fg }
      : isLowStock(live, today)
        ? { text: t.detail.lowStockNote, color: STATUS_TONES.lowStock.fg }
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
            label={t.common.edit}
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

          <Section title={t.detail.stockSection} subtitle={t.detail.stockSectionNote} flush>
            <ListRow
              label={t.detail.inStock}
              trailing={
                <QuantityStepper
                  value={quantity}
                  onChange={changeQuantity}
                  label={t.detail.stock}
                />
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
              label={t.detail.expirationDate}
              value={drug.expirationDate ? formatDate(drug.expirationDate, t.months) : t.common.add}
              valueColor={drug.expirationDate ? 'text' : 'link'}
              detail={
                drug.expirationDate
                  ? describeExpiry(drug.expirationDate, today, t)
                  : t.detail.notRecorded
              }
              detailColor={drug.expirationDate ? expiryTone : 'textTertiary'}
              onPress={drug.expirationDate ? undefined : edit}
            />
          </Section>

          <Section
            title={t.categories.title}
            action={{
              label: names.length > 0 ? t.common.edit : t.common.add,
              onPress: () => setCategoriesOpen(true),
            }}
          >
            {names.length > 0 ? (
              <CategoryTags names={names} />
            ) : (
              <Text variant="body" color="textTertiary">
                {t.categories.noneAssigned}
              </Text>
            )}
          </Section>

          <Section
            title={t.detail.description}
            action={{ label: drug.description ? t.common.edit : t.common.add, onPress: edit }}
          >
            <Text variant="body" color={drug.description ? 'text' : 'textTertiary'} selectable>
              {drug.description || t.detail.noDescription}
            </Text>
          </Section>

          <Section title={t.detail.history} flush>
            <ListRow label={t.detail.added} value={formatTimestamp(drug.createdAt, t.months)} />
            <ListRow
              separator
              label={t.detail.updated}
              value={formatTimestamp(drug.updatedAt, t.months)}
            />
          </Section>

          <Section flush>
            <ListRow label={t.detail.deleteDrug} icon="trash" destructive onPress={confirmDelete} />
          </Section>
        </SectionStack>
      </ScrollView>

      <CategoryPicker
        visible={categoriesOpen}
        selectedIds={drug.categoryIds}
        onClose={() => setCategoriesOpen(false)}
        onDone={changeCategories}
      />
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
