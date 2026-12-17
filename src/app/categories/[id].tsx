import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useMemo, useState, type ReactNode } from 'react';
import { ActivityIndicator, Alert, Platform, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { FormGroup, FormRow, FormTextField } from '@/components/ui/form';
import { FormScreen } from '@/components/ui/form-screen';
import { Icon } from '@/components/ui/icon';
import { IconButton } from '@/components/ui/icon-button';
import { ScreenHeader } from '@/components/ui/screen-header';
import { Text } from '@/components/ui/text';
import { Radius, Spacing } from '@/constants/theme';
import {
  deleteCategory,
  renameCategory,
  setCategoryDrugs,
  setDrugInCategory,
} from '@/features/categories/category-service';
import { SelectSheet } from '@/features/categories/components/select-sheet';
import { useCategories } from '@/features/categories/hooks';
import {
  CATEGORY_NAME_MAX,
  cleanCategoryName,
  validateCategoryName,
} from '@/features/categories/names';
import type { Category } from '@/features/categories/types';
import { DrugMeta } from '@/features/drugs/components/drug-row';
import { DrugThumbnail } from '@/features/drugs/components/drug-thumbnail';
import { useDrugs, useToday } from '@/features/drugs/hooks';
import { queryInventory } from '@/features/drugs/status';
import { useTheme } from '@/hooks/use-theme';
import { useI18n } from '@/i18n';

const THUMB = 40;

export default function CategoryScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { t } = useI18n();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { categories, loading } = useCategories();
  const category = categories.find((c) => c.id === id);

  const back = (
    <IconButton
      icon="chevronLeft"
      onPress={() => router.back()}
      accessibilityLabel={t.categories.back}
    />
  );

  if (!category) {
    return (
      <View style={[styles.flex, { backgroundColor: theme.background }]}>
        <ScreenHeader
          // iOS modals are sheets below the status bar; Android modals are full screen.
          topInset={Platform.OS === 'ios' ? Spacing.xs : insets.top}
          tone="canvas"
          left={back}
        />
        {loading ? (
          <ActivityIndicator style={styles.loading} color={theme.textSecondary} />
        ) : (
          <EmptyState
            icon="tag"
            title={t.categories.notFound}
            message={t.categories.notFoundMessage}
          />
        )}
      </View>
    );
  }

  // Keyed so the name field starts from this category's saved name.
  return (
    <CategoryEditor key={category.id} category={category} categories={categories} back={back} />
  );
}

/**
 * Shopify collection layout: the name, the drugs in it (each removable), a dashed
 * "Add drugs" button that opens a picker over the whole inventory, then Delete.
 */
function CategoryEditor({
  category,
  categories,
  back,
}: {
  category: Category;
  categories: readonly Category[];
  back: ReactNode;
}) {
  const theme = useTheme();
  const db = useSQLiteContext();
  const today = useToday();
  const { t } = useI18n();
  const { drugs, loading } = useDrugs();
  const [name, setName] = useState(category.name);
  const [nameError, setNameError] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);

  const sorted = useMemo(
    () => queryInventory(drugs, { search: '', filter: 'all', sort: 'name' }, today).items,
    [drugs, today],
  );
  const members = sorted.filter((d) => d.categoryIds.includes(category.id));

  const fail = (error: unknown) => {
    console.error(error);
    Alert.alert(t.categories.saveFailed, t.common.tryAgain);
  };

  const saveName = async () => {
    const clean = cleanCategoryName(name);
    if (clean === category.name) {
      setName(clean);
      return setNameError(null);
    }
    const problem = validateCategoryName(clean, categories, t, category.id);
    setNameError(problem);
    if (problem) return;
    try {
      await renameCategory(db, category.id, clean);
      setName(clean);
    } catch (error) {
      fail(error);
    }
  };

  const confirmDelete = () => {
    Alert.alert(t.categories.deleteTitle(category.name), t.categories.deleteMessage, [
      { text: t.common.cancel, style: 'cancel' },
      {
        text: t.common.delete,
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteCategory(db, category.id);
            router.back();
          } catch (error) {
            console.error(error);
            Alert.alert(t.categories.deleteFailed, t.common.somethingWrong);
          }
        },
      },
    ]);
  };

  return (
    <>
      <FormScreen title={category.name} left={back} right={undefined}>
        <FormGroup>
          <FormTextField
            label={t.categories.name}
            value={name}
            onChangeText={(text) => {
              setName(text);
              if (nameError) setNameError(null);
            }}
            onBlur={() => void saveName()}
            onSubmitEditing={() => void saveName()}
            returnKeyType="done"
            autoCapitalize="sentences"
            autoCorrect={false}
            maxLength={CATEGORY_NAME_MAX + 10}
            error={nameError ?? undefined}
          />
        </FormGroup>

        <View style={styles.drugs}>
          <FormGroup
            title={t.categories.drugsTitle}
            accessory={members.length > 0 ? t.inventory.drugCount(members.length) : undefined}
          >
            {loading ? (
              <FormRow>
                <ActivityIndicator style={styles.flex} color={theme.textSecondary} />
              </FormRow>
            ) : members.length === 0 ? (
              <FormRow>
                <Text variant="subhead" color="textSecondary" style={styles.flex}>
                  {drugs.length === 0 ? t.categories.noDrugs : t.categories.emptyIn(category.name)}
                </Text>
              </FormRow>
            ) : (
              members.map((drug) => (
                <FormRow key={drug.id}>
                  <DrugThumbnail fileName={drug.coverFileName} size={THUMB} />
                  <View style={styles.body}>
                    <Text variant="headline" numberOfLines={1}>
                      {drug.name}
                    </Text>
                    <DrugMeta drug={drug} today={today} />
                  </View>
                  <IconButton
                    icon="close"
                    variant="plain"
                    size={32}
                    iconSize={16}
                    accessibilityLabel={t.categories.remove(drug.name)}
                    onPress={() => setDrugInCategory(db, category.id, drug.id, false).catch(fail)}
                  />
                </FormRow>
              ))
            )}
          </FormGroup>

          {drugs.length > 0 && (
            <Pressable
              onPress={() => setPickerOpen(true)}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.addButton,
                {
                  borderColor: theme.borderStrong,
                  backgroundColor: pressed ? theme.surfacePressed : 'transparent',
                },
              ]}
            >
              <Icon name="add" size={16} color="text" weight="bold" />
              <Text variant="headline">{t.categories.addDrugsTitle}</Text>
            </Pressable>
          )}
        </View>

        <Button
          label={t.categories.deleteCategory}
          icon="trash"
          variant="destructive"
          size="md"
          onPress={confirmDelete}
        />
      </FormScreen>

      <SelectSheet
        visible={pickerOpen}
        title={t.categories.addDrugsTitle}
        selectedIds={members.map((d) => d.id)}
        onClose={() => setPickerOpen(false)}
        onSave={(ids) => setCategoryDrugs(db, category.id, ids).catch(fail)}
        searchPlaceholder={t.categories.searchPlaceholder}
        emptyText={t.categories.noDrugs}
        items={sorted.map((drug) => ({
          id: drug.id,
          title: drug.name,
          subtitle: <DrugMeta drug={drug} today={today} />,
          leading: <DrugThumbnail fileName={drug.coverFileName} size={THUMB} />,
        }))}
      />
    </>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  loading: { marginTop: Spacing.xxl },
  drugs: { gap: Spacing.md },
  body: { flex: 1, gap: 2 },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    minHeight: 52,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderStyle: 'dashed',
  },
});
