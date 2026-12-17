import * as Haptics from 'expo-haptics';
import { useSQLiteContext } from 'expo-sqlite';
import { FlashList } from '@shopify/flash-list';
import { useCallback, useDeferredValue, useMemo, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';
import { EmptyState } from '@/components/ui/empty-state';
import { Icon } from '@/components/ui/icon';
import { IconButton } from '@/components/ui/icon-button';
import { OptionSheet } from '@/components/ui/option-sheet';
import { SearchField } from '@/components/ui/search-field';
import { Text } from '@/components/ui/text';
import { ControlHeight, Radius, Spacing } from '@/constants/theme';
import { useCategories } from '@/features/categories/hooks';
import { DrugRow, ROW_TEXT_INSET } from '@/features/drugs/components/drug-row';
import { STATUS_TONES } from '@/features/drugs/components/status-pill';
import { useDrugs, useToday } from '@/features/drugs/hooks';
import { loadSampleData } from '@/features/drugs/sample-data';
import {
  FILTERS,
  indexInventory,
  queryIndex,
  SORTS,
  type DrugFilter,
  type DrugSort,
} from '@/features/drugs/status';
import type { DrugSummary } from '@/features/drugs/types';
import { useTheme } from '@/hooks/use-theme';
import { useI18n } from '@/i18n';

// Menu keys; category ids are UUIDs, so these can't clash.
const ALL = 'all';
const MANAGE = 'manage';

type InventoryPaneProps = {
  selectedId?: string | null;
  onOpenDrug: (id: string) => void;
  /** `categoryId`: the category being viewed, ticked on the new drug. */
  onAddDrug: (categoryId?: string) => void;
  onBulkAdd: () => void;
  onOpenSettings: () => void;
  onManageCategories: () => void;
  onOpenCategory: (id: string) => void;
};

/**
 * Shopify "Products" layout: large title and primary action on the grey canvas,
 * then a white sheet holding search + sort, view tabs and the product rows.
 */
export function InventoryPane({
  selectedId,
  onOpenDrug,
  onAddDrug,
  onBulkAdd,
  onOpenSettings,
  onManageCategories,
  onOpenCategory,
}: InventoryPaneProps) {
  const theme = useTheme();
  const { t } = useI18n();
  const db = useSQLiteContext();
  const insets = useSafeAreaInsets();
  const today = useToday();
  const { drugs, loading } = useDrugs();
  const { categories } = useCategories();

  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<DrugFilter>('all');
  const [sort, setSort] = useState<DrugSort>('expiry');
  const [sortOpen, setSortOpen] = useState(false);
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [viewOpen, setViewOpen] = useState(false);
  // Falls back to every drug if the chosen category is deleted.
  const activeCategory = useMemo(
    () => categories.find((c) => c.id === categoryId) ?? null,
    [categories, categoryId],
  );
  const activeCategoryId = activeCategory?.id ?? null;

  // Statuses, search keys and sort orders are worked out once per data load, so typing and
  // tapping tabs only run a cheap pass over the prepared list, even with thousands of drugs.
  const index = useMemo(() => indexInventory(drugs, today), [drugs, today]);
  // Typing stays responsive: the list catches up with the search box between keystrokes.
  const deferredSearch = useDeferredValue(search);
  const { items, counts } = useMemo(
    () => queryIndex(index, { search: deferredSearch, filter, sort, categoryId: activeCategoryId }),
    [index, deferredSearch, filter, sort, activeCategoryId],
  );
  // Header numbers: the category being shown, ignoring search and tabs.
  const totals = useMemo(
    () =>
      queryIndex(index, { search: '', filter: 'all', sort, categoryId: activeCategoryId }).counts,
    [index, sort, activeCategoryId],
  );

  const selectFilter = (next: DrugFilter) => {
    if (next === filter) return;
    if (Platform.OS !== 'web') void Haptics.selectionAsync();
    setFilter(next);
  };

  const selectView = (key: string) => {
    if (key === MANAGE) return onManageCategories();
    const next = key === ALL ? null : key;
    if (next === activeCategoryId) return;
    if (Platform.OS !== 'web') void Haptics.selectionAsync();
    setCategoryId(next);
  };

  const addDrug = () => onAddDrug(activeCategoryId ?? undefined);

  const renderItem = useCallback(
    ({ item }: { item: DrugSummary }) => (
      <DrugRow drug={item} today={today} selected={item.id === selectedId} onPress={onOpenDrug} />
    ),
    [today, selectedId, onOpenDrug],
  );

  const attention = totals.expired + totals.expiringSoon;
  const hasDrugs = drugs.length > 0;

  const listEmpty = loading ? (
    <View style={styles.loading}>
      <ActivityIndicator color={theme.textSecondary} />
    </View>
  ) : !hasDrugs ? (
    <EmptyState icon="pill" title={t.inventory.emptyTitle} message={t.inventory.emptyMessage}>
      <Button label={t.inventory.addFirst} icon="add" onPress={() => onAddDrug()} />
      <Button label={t.inventory.addSeveral} icon="stack" variant="secondary" onPress={onBulkAdd} />
      {__DEV__ && (
        <Button
          label={t.inventory.loadSample}
          variant="plain"
          size="md"
          onPress={() => void loadSampleData(db)}
        />
      )}
    </EmptyState>
  ) : (
    <EmptyState
      icon="search"
      title={t.inventory.noResults}
      message={
        search.trim()
          ? filter === 'all'
            ? t.inventory.noMatch(search.trim())
            : t.inventory.noMatchIn(search.trim(), t.filters[filter])
          : filter !== 'all'
            ? t.inventory.noneIn(t.filters[filter])
            : t.categories.emptyIn(activeCategory?.name ?? '')
      }
    >
      {activeCategory && !search.trim() && filter === 'all' && (
        <Button
          label={t.categories.addDrugs}
          icon="tag"
          size="md"
          onPress={() => onOpenCategory(activeCategory.id)}
        />
      )}
      <Button
        label={t.inventory.clearAll}
        variant="secondary"
        size="md"
        onPress={() => {
          setSearch('');
          setFilter('all');
          setCategoryId(null);
        }}
      />
    </EmptyState>
  );

  return (
    <View style={[styles.container, { backgroundColor: theme.background, paddingTop: insets.top }]}>
      {/* Large-title layout: actions on a bar above, so a long category name has the full width. */}
      <View style={styles.header}>
        <View style={styles.toolbar}>
          <IconButton
            icon="settings"
            shape="rounded"
            size={ControlHeight.sm}
            iconSize={18}
            onPress={onOpenSettings}
            accessibilityLabel={t.settings.open}
            style={{ backgroundColor: theme.surface }}
          />
          {hasDrugs && (
            <View style={styles.headerActions}>
              <Button
                label={t.inventory.bulkAdd}
                icon="stack"
                variant="secondary"
                size="sm"
                onPress={onBulkAdd}
                style={{ backgroundColor: theme.surface }}
              />
              <Button label={t.common.add} icon="add" size="sm" onPress={addDrug} />
            </View>
          )}
        </View>
        <View style={styles.headerText}>
          {/* Shopify view switcher: "Inventory ⌄" lists the categories to show. */}
          <Pressable
            onPress={() => setViewOpen(true)}
            disabled={!hasDrugs}
            accessibilityRole="button"
            accessibilityLabel={`${activeCategory?.name ?? t.inventory.title}, ${t.categories.view}`}
            style={({ pressed }) => [styles.titleButton, pressed && styles.pressed]}
          >
            <Text
              variant="largeTitle"
              accessibilityRole="header"
              numberOfLines={1}
              style={styles.title}
            >
              {activeCategory?.name ?? t.inventory.title}
            </Text>
            {hasDrugs && <Icon name="chevronDown" size={20} color="text" weight="semibold" />}
          </Pressable>
          {hasDrugs && (
            <Text variant="subhead" color="textSecondary" tabular>
              {t.inventory.drugCount(totals.all)}
              {attention > 0 ? (
                <Text variant="subhead" color="danger" weight="600" tabular>
                  {'  ·  '}
                  {t.inventory.needAttention(attention)}
                </Text>
              ) : (
                `  ·  ${t.inventory.allGood}`
              )}
            </Text>
          )}
        </View>
      </View>

      <View style={[styles.sheet, { backgroundColor: theme.surface }]}>
        {hasDrugs && (
          <>
            <View style={styles.searchRow}>
              <SearchField
                value={search}
                onChangeText={setSearch}
                placeholder={t.inventory.searchPlaceholder}
              />
              <IconButton
                icon="sort"
                shape="rounded"
                size={ControlHeight.md}
                iconSize={20}
                onPress={() => setSortOpen(true)}
                accessibilityLabel={t.inventory.sortA11y(t.sorts[sort])}
              />
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chips}
              style={styles.chipsScroll}
              accessibilityRole="tablist"
            >
              {FILTERS.map((f) => (
                <Chip
                  key={f}
                  label={t.filters[f]}
                  count={counts[f]}
                  selected={filter === f}
                  dotColor={f === 'all' ? undefined : theme[STATUS_TONES[f].fg]}
                  onPress={() => selectFilter(f)}
                />
              ))}
            </ScrollView>

            <View style={[styles.divider, { backgroundColor: theme.border }]} />
          </>
        )}

        {items.length === 0 ? (
          <ScrollView
            keyboardDismissMode="on-drag"
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={[
              styles.listEmpty,
              { paddingBottom: insets.bottom + Spacing.xl },
            ]}
          >
            {listEmpty}
          </ScrollView>
        ) : (
          // FlashList recycles row views while scrolling, so a long list stays smooth.
          <FlashList
            data={items}
            keyExtractor={keyOf}
            renderItem={renderItem}
            extraData={selectedId}
            ItemSeparatorComponent={RowSeparator}
            keyboardDismissMode="on-drag"
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{
              paddingTop: Spacing.xs,
              paddingBottom: insets.bottom + Spacing.xl,
            }}
          />
        )}
      </View>

      <OptionSheet
        visible={viewOpen}
        title={t.categories.view}
        onClose={() => setViewOpen(false)}
        onSelect={selectView}
        options={[
          {
            key: ALL,
            label: t.categories.allDrugs,
            icon: 'pill',
            detail: String(drugs.length),
            selected: activeCategoryId === null,
          },
          ...categories.map((c) => ({
            key: c.id,
            label: c.name,
            icon: 'tag' as const,
            detail: String(c.drugCount),
            selected: c.id === activeCategoryId,
          })),
          {
            key: MANAGE,
            label: categories.length === 0 ? t.categories.organize : t.categories.manage,
            icon: 'edit',
          },
        ]}
      />

      <OptionSheet
        visible={sortOpen}
        title={t.inventory.sortBy}
        onClose={() => setSortOpen(false)}
        onSelect={(key) => setSort(key as DrugSort)}
        options={SORTS.map((key) => ({
          key,
          label: t.sorts[key],
          selected: key === sort,
        }))}
      />
    </View>
  );
}

const keyOf = (drug: DrugSummary) => drug.id;

function RowSeparator() {
  const theme = useTheme();
  return <View style={[styles.separator, { backgroundColor: theme.border }]} />;
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    gap: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.lg,
  },
  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  headerText: { gap: Spacing.xxs },
  titleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    alignSelf: 'flex-start',
  },
  title: { flexShrink: 1 },
  pressed: { opacity: 0.6 },
  headerActions: { flexDirection: 'row', gap: Spacing.sm },
  sheet: {
    flex: 1,
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    overflow: 'hidden',
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
  },
  // ScrollViews shrink by default: without flexShrink 0, a long list squeezes this row's padding.
  chipsScroll: { flexGrow: 0, flexShrink: 0 },
  chips: {
    gap: Spacing.xs,
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.sm,
  },
  divider: { height: StyleSheet.hairlineWidth },
  separator: { height: StyleSheet.hairlineWidth, marginStart: ROW_TEXT_INSET },
  listEmpty: { flexGrow: 1, justifyContent: 'center' },
  loading: { paddingVertical: Spacing.xxxl },
});
