import * as Haptics from 'expo-haptics';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';
import { EmptyState } from '@/components/ui/empty-state';
import { IconButton } from '@/components/ui/icon-button';
import { OptionSheet } from '@/components/ui/option-sheet';
import { SearchField } from '@/components/ui/search-field';
import { Text } from '@/components/ui/text';
import { ControlHeight, Radius, Spacing } from '@/constants/theme';
import { DrugRow, ROW_TEXT_INSET } from '@/features/drugs/components/drug-row';
import { STATUS_TONES } from '@/features/drugs/components/status-pill';
import { useDrugs, useToday } from '@/features/drugs/hooks';
import { loadSampleData } from '@/features/drugs/sample-data';
import {
  FILTER_LABELS,
  FILTERS,
  queryInventory,
  SORT_LABELS,
  type DrugFilter,
  type DrugSort,
} from '@/features/drugs/status';
import type { DrugSummary } from '@/features/drugs/types';
import { useTheme } from '@/hooks/use-theme';

type InventoryPaneProps = {
  selectedId?: string | null;
  onOpenDrug: (id: string) => void;
  onAddDrug: () => void;
  onBulkAdd: () => void;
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
}: InventoryPaneProps) {
  const theme = useTheme();
  const db = useSQLiteContext();
  const insets = useSafeAreaInsets();
  const today = useToday();
  const { drugs, loading } = useDrugs();

  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<DrugFilter>('all');
  const [sort, setSort] = useState<DrugSort>('expiry');
  const [sortOpen, setSortOpen] = useState(false);

  const { items, counts } = useMemo(
    () => queryInventory(drugs, { search, filter, sort }, today),
    [drugs, search, filter, sort, today],
  );
  const totals = useMemo(
    () => queryInventory(drugs, { search: '', filter: 'all', sort }, today).counts,
    [drugs, sort, today],
  );

  const selectFilter = (next: DrugFilter) => {
    if (next === filter) return;
    if (Platform.OS !== 'web') void Haptics.selectionAsync();
    setFilter(next);
  };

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
    <EmptyState
      icon="pill"
      title="Your shelf is empty"
      message="Add your drugs with their expiry date and how many you have. MediShelf will tell you when something needs attention."
    >
      <Button label="Add your first drug" icon="add" onPress={onAddDrug} />
      <Button label="Add several at once" icon="stack" variant="secondary" onPress={onBulkAdd} />
      {__DEV__ && (
        <Button
          label="Load sample data"
          variant="plain"
          size="md"
          onPress={() => void loadSampleData(db)}
        />
      )}
    </EmptyState>
  ) : (
    <EmptyState
      icon="search"
      title="No results"
      message={
        search.trim()
          ? filter === 'all'
            ? `No drugs match “${search.trim()}”.`
            : `No drugs match “${search.trim()}” under ${FILTER_LABELS[filter]}.`
          : `No drugs under ${FILTER_LABELS[filter]} right now.`
      }
    >
      <Button
        label="Clear search and filters"
        variant="secondary"
        size="md"
        onPress={() => {
          setSearch('');
          setFilter('all');
        }}
      />
    </EmptyState>
  );

  return (
    <View style={[styles.container, { backgroundColor: theme.background, paddingTop: insets.top }]}>
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text variant="largeTitle" accessibilityRole="header">
            Inventory
          </Text>
          {hasDrugs && (
            <Text variant="subhead" color="textSecondary" tabular>
              {drugs.length} {drugs.length === 1 ? 'drug' : 'drugs'}
              {attention > 0 ? (
                <Text variant="subhead" color="danger" weight="600" tabular>
                  {'  ·  '}
                  {attention} need attention
                </Text>
              ) : (
                '  ·  All good'
              )}
            </Text>
          )}
        </View>
        {hasDrugs && (
          <View style={styles.headerActions}>
            <Button
              label="Bulk add"
              icon="stack"
              variant="secondary"
              size="sm"
              onPress={onBulkAdd}
              style={{ backgroundColor: theme.surface }}
            />
            <Button label="Add" icon="add" size="sm" onPress={onAddDrug} />
          </View>
        )}
      </View>

      <View style={[styles.sheet, { backgroundColor: theme.surface }]}>
        {hasDrugs && (
          <>
            <View style={styles.searchRow}>
              <SearchField value={search} onChangeText={setSearch} placeholder="Search by name" />
              <IconButton
                icon="sort"
                shape="rounded"
                size={ControlHeight.md}
                iconSize={20}
                onPress={() => setSortOpen(true)}
                accessibilityLabel={`Sort. Currently ${SORT_LABELS[sort]}`}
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
                  label={FILTER_LABELS[f]}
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

        <FlatList
          data={items}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          extraData={selectedId}
          ItemSeparatorComponent={() => (
            <View style={[styles.separator, { backgroundColor: theme.border }]} />
          )}
          ListEmptyComponent={listEmpty}
          keyboardDismissMode="on-drag"
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[
            styles.listContent,
            { paddingBottom: insets.bottom + Spacing.xl },
            items.length === 0 && styles.listEmpty,
          ]}
          initialNumToRender={14}
          windowSize={11}
        />
      </View>

      <OptionSheet
        visible={sortOpen}
        title="Sort by"
        onClose={() => setSortOpen(false)}
        onSelect={(key) => setSort(key as DrugSort)}
        options={(Object.keys(SORT_LABELS) as DrugSort[]).map((key) => ({
          key,
          label: SORT_LABELS[key],
          selected: key === sort,
        }))}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.lg,
  },
  headerText: { flex: 1, gap: Spacing.xxs },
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
  chipsScroll: { flexGrow: 0 },
  chips: {
    gap: Spacing.xs,
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.sm,
  },
  divider: { height: StyleSheet.hairlineWidth },
  separator: { height: StyleSheet.hairlineWidth, marginLeft: ROW_TEXT_INSET },
  listContent: { paddingTop: Spacing.xs },
  listEmpty: { flexGrow: 1, justifyContent: 'center' },
  loading: { paddingVertical: Spacing.xxxl },
});
