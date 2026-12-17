import { router } from 'expo-router';
import { useMemo } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { FormGroup, FormRow } from '@/components/ui/form';
import { FormScreen } from '@/components/ui/form-screen';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { Spacing } from '@/constants/theme';
import { NewCategoryField } from '@/features/categories/components/new-category-field';
import { useCategories } from '@/features/categories/hooks';
import { DrugThumbnail } from '@/features/drugs/components/drug-thumbnail';
import { useDrugs, useToday } from '@/features/drugs/hooks';
import { queryInventory } from '@/features/drugs/status';
import type { DrugSummary } from '@/features/drugs/types';
import { useTheme } from '@/hooks/use-theme';
import { useI18n } from '@/i18n';

const openCategory = (id: string) => router.push({ pathname: '/categories/[id]', params: { id } });

/** All categories: create one (then pick its drugs), or open one to edit it. */
export default function CategoriesScreen() {
  const theme = useTheme();
  const { t } = useI18n();
  const { categories, loading } = useCategories();
  const { drugs } = useDrugs();
  const today = useToday();
  /** Each category's drugs, by name: the first one's photo and a preview of the names. */
  const membersOf = useMemo(() => {
    const sorted = queryInventory(drugs, { search: '', filter: 'all', sort: 'name' }, today).items;
    const map = new Map<string, DrugSummary[]>();
    for (const drug of sorted) {
      for (const id of drug.categoryIds) map.set(id, [...(map.get(id) ?? []), drug]);
    }
    return map;
  }, [drugs, today]);

  return (
    <FormScreen
      title={t.categories.title}
      left={undefined}
      right={<Button label={t.common.done} size="sm" onPress={() => router.back()} />}
    >
      <FormGroup>
        {/* A new category opens straight away, ready to have drugs added. */}
        <NewCategoryField categories={categories} onCreated={openCategory} />
      </FormGroup>

      {loading ? (
        <ActivityIndicator color={theme.textSecondary} style={styles.loading} />
      ) : categories.length === 0 ? (
        <EmptyState
          icon="tag"
          title={t.categories.emptyTitle}
          message={t.categories.emptyMessage}
        />
      ) : (
        <FormGroup title={t.categories.yours} accessory={String(categories.length)}>
          {categories.map((category) => {
            const members = membersOf.get(category.id) ?? [];
            return (
              <FormRow
                key={category.id}
                onPress={() => openCategory(category.id)}
                accessibilityLabel={`${category.name}, ${t.inventory.drugCount(category.drugCount)}`}
              >
                <CategoryThumbnail drugs={members} />
                <View style={styles.flex}>
                  <Text variant="headline" numberOfLines={1}>
                    {category.name}
                  </Text>
                  <Text variant="subhead" color="textSecondary" numberOfLines={1} tabular>
                    {t.inventory.drugCount(category.drugCount)}
                    {members.length > 0 && `  ·  ${members.map((d) => d.name).join(', ')}`}
                  </Text>
                </View>
                <Icon name="chevronRight" size={14} color="textTertiary" />
              </FormRow>
            );
          })}
        </FormGroup>
      )}
    </FormScreen>
  );
}

/** The first drug's photo, like a Shopify collection image; a tag when there's none. */
function CategoryThumbnail({ drugs }: { drugs: readonly DrugSummary[] }) {
  const theme = useTheme();
  const cover = drugs.find((d) => d.coverFileName)?.coverFileName;
  if (cover) return <DrugThumbnail fileName={cover} size={40} />;
  return (
    <View style={[styles.icon, { backgroundColor: theme.surfaceAlt }]}>
      <Icon name="tag" size={18} color="textSecondary" />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  loading: { marginTop: Spacing.xl },
  icon: {
    width: 40,
    height: 40,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
