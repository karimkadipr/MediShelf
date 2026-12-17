import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { FormRow } from '@/components/ui/form';
import { Text } from '@/components/ui/text';
import { CategoryPicker } from '@/features/categories/components/category-picker';
import { CategoryTags } from '@/features/categories/components/category-tags';
import { useCategories } from '@/features/categories/hooks';
import { categoryNames } from '@/features/categories/names';
import { useI18n } from '@/i18n';

type CategoryFieldProps = {
  value: readonly string[];
  onChange: (ids: string[]) => void;
};

/** Form row showing the chosen categories; tapping it opens the picker. Use inside a FormGroup. */
export function CategoryField({ value, onChange }: CategoryFieldProps) {
  const { t } = useI18n();
  const { categories } = useCategories();
  const [open, setOpen] = useState(false);
  const names = categoryNames(value, categories);

  return (
    <>
      <FormRow
        onPress={() => setOpen(true)}
        accessibilityLabel={`${t.categories.title}: ${
          names.length > 0 ? names.join(', ') : t.categories.noneAssigned
        }`}
      >
        <View style={styles.flex}>
          {names.length > 0 ? (
            <CategoryTags names={names} />
          ) : (
            <Text variant="body" color="textTertiary">
              {t.categories.noneAssigned}
            </Text>
          )}
        </View>
        <Text variant="subhead" weight="500" color="link">
          {t.categories.choose}
        </Text>
      </FormRow>
      <CategoryPicker
        visible={open}
        selectedIds={value}
        onClose={() => setOpen(false)}
        onDone={onChange}
      />
    </>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
});
