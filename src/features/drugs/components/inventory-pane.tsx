import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';
import { EmptyState } from '@/components/ui/empty-state';
import { IconButton } from '@/components/ui/icon-button';
import { OptionSheet } from '@/components/ui/option-sheet';
import { SearchField } from '@/components/ui/search-field';
import { Text } from '@/components/ui/text';
import { Radius, Spacing } from '@/constants/theme';
import { DrugRow } from '@/features/drugs/components/drug-row';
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
  /** Phone layout shows a chevron on rows (they push a screen). */
  showChevrons?: boolean;
  onOpenDrug: (id: string) => void;
  onAddDrug: () => void;
};

const THUMB_INSET = Spacing.lg + 56 + Spacing.md;

export function InventoryPane({
  selectedId,
  showChevrons,
  onOpenDrug,
  onAddDrug,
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

  const renderItem = useCallback(
    ({ item }: { item: DrugSummary }) => (
      <DrugRow
        drug={item}
        today={today}
        selected={item.id === selectedId}
        showChevron={showChevrons}
        onPress={onOpenDrug}
      />
    ),
    [today, selectedId, showChevrons, onOpenDrug],
  );

  const attention = totals.expired + totals.expiringSoon;

  const listEmpty = loading ? (
    <View style={styles.loading}>
      <ActivityIndicator color={theme.textSecondary} />
    </View>
  ) : drugs.length === 0 ? (
    <EmptyState
      icon="pill"
      title="No drugs yet"
      message="Add your first drug to start tracking stock and expiry dates."
    >
      <Button label="Add drug" icon="add" onPress={onAddDrug} />
      {__DEV__ && (
        <Button
          label="Load sample data"
          variant="ghost"
          size="md"
          onPress={() => void loadSampleData(db)}
        />
      )}
    </EmptyState>
  ) : (
    <EmptyState
      icon="search"
      title="No matches"
      message={
        search
          ? `Nothing in “${FILTER_LABELS[filter]}” matches “${search.trim()}”.`
          : `No drugs in “${FILTER_LABELS[filter]}” right now.`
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
          {drugs.length > 0 && (
            <Text variant="subhead" color="textSecondary">
              {drugs.length} {drugs.length === 1 ? 'drug' : 'drugs'}
              {attention > 0 && (
                <Text variant="subhead" color="danger" weight="600">
                  {'  ·  '}
                  {attention} need attention
                </Text>
              )}
            </Text>
          )}
        </View>
        <IconButton icon="add" variant="filled" onPress={onAddDrug} accessibilityLabel="Add drug" />
      </View>

      <View style={[styles.sheet, { backgroundColor: theme.surface }]}>
        <View style={styles.searchRow}>
          <SearchField value={search} onChangeText={setSearch} placeholder="Search drugs by name" />
          <IconButton
            icon="sort"
            onPress={() => setSortOpen(true)}
            accessibilityLabel={`Sort, currently ${SORT_LABELS[sort]}`}
          />
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chips}
          style={styles.chipsScroll}
        >
          {FILTERS.map((f) => (
            <Chip
              key={f}
              label={FILTER_LABELS[f]}
              count={counts[f]}
              selected={filter === f}
              dotColor={f === 'all' ? undefined : theme[STATUS_TONES[f].fg]}
              onPress={() => setFilter(f)}
            />
          ))}
        </ScrollView>

        <View style={[styles.divider, { backgroundColor: theme.border }]} />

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
          contentContainerStyle={{ paddingBottom: insets.bottom + Spacing.xl, flexGrow: 1 }}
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
  headerText: { flex: 1, gap: 2 },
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
  chips: { gap: Spacing.sm, paddingHorizontal: Spacing.lg, paddingVertical: Spacing.md },
  divider: { height: StyleSheet.hairlineWidth },
  separator: { height: StyleSheet.hairlineWidth, marginLeft: THUMB_INSET },
  loading: { paddingVertical: Spacing.xxxl },
});
