import { useSQLiteContext } from 'expo-sqlite';
import { Alert, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { createCategory } from '@/features/categories/category-service';
import { SelectSheet } from '@/features/categories/components/select-sheet';
import { useCategories } from '@/features/categories/hooks';
import { validateCategoryName } from '@/features/categories/names';
import { useTheme } from '@/hooks/use-theme';
import { useI18n } from '@/i18n';

type CategoryPickerProps = {
  visible: boolean;
  selectedIds: readonly string[];
  onClose: () => void;
  /** The ticked ids, when the user taps Save. */
  onDone: (ids: string[]) => void;
};

/**
 * Multi-select sheet for a drug's categories. Typing a name that doesn't exist offers
 * to create it (ticked straight away). Cancel discards the ticks, not created categories.
 */
export function CategoryPicker({ visible, selectedIds, onClose, onDone }: CategoryPickerProps) {
  const db = useSQLiteContext();
  const theme = useTheme();
  const { t } = useI18n();
  const { categories } = useCategories();

  const onCreate = async (name: string) => {
    const problem = validateCategoryName(name, categories, t);
    if (problem) {
      Alert.alert(problem);
      return null;
    }
    try {
      return await createCategory(db, name);
    } catch (error) {
      console.error(error);
      Alert.alert(t.categories.saveFailed, t.common.tryAgain);
      return null;
    }
  };

  return (
    <SelectSheet
      visible={visible}
      title={t.categories.title}
      selectedIds={selectedIds}
      onClose={onClose}
      onSave={onDone}
      searchPlaceholder={t.categories.searchOrCreate}
      emptyText={t.categories.noCategoriesYet}
      create={{ label: t.categories.createNamed, onCreate }}
      items={categories.map((c) => ({
        id: c.id,
        title: c.name,
        subtitle: (
          <Text variant="subhead" color="textSecondary" tabular>
            {t.inventory.drugCount(c.drugCount)}
          </Text>
        ),
        leading: (
          <View style={[styles.icon, { backgroundColor: theme.surfaceAlt }]}>
            <Icon name="tag" size={18} color="textSecondary" />
          </View>
        ),
      }))}
    />
  );
}

const styles = StyleSheet.create({
  icon: {
    width: 40,
    height: 40,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
