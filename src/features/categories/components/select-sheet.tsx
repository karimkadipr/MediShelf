import { FlashList } from '@shopify/flash-list';
import * as Haptics from 'expo-haptics';
import { useState, type ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { ScreenHeader } from '@/components/ui/screen-header';
import { SearchField } from '@/components/ui/search-field';
import { Text } from '@/components/ui/text';
import { Spacing } from '@/constants/theme';
import { normalizeSearch } from '@/features/drugs/status';
import { useTheme } from '@/hooks/use-theme';
import { useI18n } from '@/i18n';

export type SelectItem = {
  id: string;
  title: string;
  subtitle?: ReactNode;
  /** Thumbnail or icon before the title. */
  leading?: ReactNode;
};

type SelectSheetProps = {
  visible: boolean;
  title: string;
  items: readonly SelectItem[];
  selectedIds: readonly string[];
  onClose: () => void;
  /** The ticked ids, when the user taps Save. */
  onSave: (ids: string[]) => void;
  searchPlaceholder: string;
  /** Shown when there are no items at all. */
  emptyText: string;
  /**
   * Offers a "Create “query”" row when the search matches no item exactly.
   * `onCreate` returns the new item's id (ticked straight away), or null if it failed.
   */
  create?: {
    label: (query: string) => string;
    onCreate: (name: string) => Promise<string | null>;
  };
};

/**
 * Shopify "Add products" sheet: Cancel / title / Save, a search field, rows with
 * square checkboxes, and a count of what's selected at the bottom.
 */
export function SelectSheet({
  visible,
  title,
  items,
  selectedIds,
  onClose,
  onSave,
  searchPlaceholder,
  emptyText,
  create,
}: SelectSheetProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { t, direction } = useI18n();
  const [selected, setSelected] = useState<string[]>([...selectedIds]);
  const [search, setSearch] = useState('');
  const [creating, setCreating] = useState(false);
  const [wasVisible, setWasVisible] = useState(visible);

  // Start from the caller's selection, with an empty search, each time the sheet opens.
  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible) {
      setSelected([...selectedIds]);
      setSearch('');
    }
  }

  const query = search.trim();
  // React Compiler memoizes these: search keys are normalized once per item list, not on every
  // keystroke, and the sets make checking a row O(1) however many drugs there are.
  const keys = items.map((i) => normalizeSearch(i.title));
  const itemIds = new Set(items.map((i) => i.id));
  const needle = normalizeSearch(query);
  const shown = needle ? items.filter((_, index) => keys[index].includes(needle)) : items;
  const exactMatch = needle !== '' && keys.includes(needle);
  const selectedSet = new Set(selected);
  // Ids of items deleted while the sheet was open don't count.
  const count = selected.filter((id) => itemIds.has(id)).length;

  const toggle = (id: string) => {
    if (Platform.OS !== 'web') void Haptics.selectionAsync();
    setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  };

  const runCreate = async () => {
    if (!create || creating) return;
    setCreating(true);
    try {
      const id = await create.onCreate(query);
      if (id) {
        setSelected((s) => [...s, id]);
        setSearch('');
      }
    } finally {
      setCreating(false);
    }
  };

  const save = () => {
    onSave(selected.filter((id) => itemIds.has(id)));
    onClose();
  };

  const createRow =
    create && query && !exactMatch ? (
      <Pressable
        onPress={() => void runCreate()}
        disabled={creating}
        accessibilityRole="button"
        style={({ pressed }) => [styles.row, pressed && { backgroundColor: theme.surfacePressed }]}
      >
        <View style={[styles.createIcon, { backgroundColor: theme.surfaceAlt }]}>
          <Icon name="add" size={16} color="text" weight="bold" />
        </View>
        <Text variant="headline" color="link" style={styles.flex} numberOfLines={1}>
          {create.label(query)}
        </Text>
      </Pressable>
    ) : undefined;

  const renderItem = ({ item }: { item: SelectItem }) => {
    const checked = selectedSet.has(item.id);
    return (
      <Pressable
        onPress={() => toggle(item.id)}
        accessibilityRole="checkbox"
        accessibilityState={{ checked }}
        accessibilityLabel={item.title}
        style={({ pressed }) => [styles.row, pressed && { backgroundColor: theme.surfacePressed }]}
      >
        <View
          style={[
            styles.checkbox,
            checked
              ? { backgroundColor: theme.primary, borderColor: theme.primary }
              : { borderColor: theme.borderStrong },
          ]}
        >
          {checked && <Icon name="check" size={14} color="onPrimary" weight="bold" />}
        </View>
        {item.leading}
        <View style={styles.flex}>
          <Text variant="headline" numberOfLines={1}>
            {item.title}
          </Text>
          {item.subtitle}
        </View>
      </Pressable>
    );
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      // A native sheet on iOS (swipe down to cancel); full screen on Android.
      presentationStyle={Platform.OS === 'ios' ? 'pageSheet' : undefined}
      onRequestClose={onClose}
      statusBarTranslucent
      navigationBarTranslucent
      supportedOrientations={['portrait', 'landscape']}
    >
      {/* A modal is a separate native window: it doesn't inherit the app's direction. */}
      <View style={[styles.flex, { direction, backgroundColor: theme.surface }]}>
        <ScreenHeader
          topInset={Platform.OS === 'ios' ? Spacing.xs : insets.top}
          title={title}
          left={<Button label={t.common.cancel} variant="secondary" size="sm" onPress={onClose} />}
          right={<Button label={t.common.save} size="sm" onPress={save} />}
        />
        <KeyboardAvoidingView style={styles.flex} behavior="padding">
          <View style={styles.search}>
            <SearchField value={search} onChangeText={setSearch} placeholder={searchPlaceholder} />
          </View>
          <FlashList
            data={shown}
            keyExtractor={keyOf}
            renderItem={renderItem}
            extraData={selectedSet}
            ListHeaderComponent={createRow}
            ItemSeparatorComponent={RowSeparator}
            ListEmptyComponent={
              createRow ? undefined : (
                <Text variant="subhead" color="textSecondary" align="center" style={styles.empty}>
                  {items.length === 0 ? emptyText : t.inventory.noMatch(query)}
                </Text>
              )
            }
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
          />
          <View
            style={[
              styles.footer,
              {
                borderTopColor: theme.border,
                paddingBottom: insets.bottom + Spacing.md,
              },
            ]}
          >
            <Text variant="subhead" color="textSecondary" tabular>
              {t.categories.selected(count)}
            </Text>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

const keyOf = (item: SelectItem) => item.id;

function RowSeparator() {
  const theme = useTheme();
  return <View style={[styles.separator, { backgroundColor: theme.border }]} />;
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  search: { flexDirection: 'row', paddingHorizontal: Spacing.lg, paddingBottom: Spacing.sm },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    minHeight: 60,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  createIcon: {
    width: 22,
    height: 22,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  separator: { height: StyleSheet.hairlineWidth, marginStart: Spacing.lg + 22 + Spacing.md },
  empty: { padding: Spacing.xxl },
  footer: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
  },
});
