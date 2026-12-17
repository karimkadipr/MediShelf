import { router, useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { DrugForm } from '@/features/drugs/components/drug-form';
import { useDrug } from '@/features/drugs/hooks';
import { selectDrug } from '@/features/drugs/selection';
import { useTheme } from '@/hooks/use-theme';
import { useI18n } from '@/i18n';

/**
 * Add (no params) or edit (`?id=`) a drug. Presented as a modal.
 * `?categoryId=` ticks that category on a new drug.
 */
export default function DrugFormScreen() {
  const theme = useTheme();
  const { t } = useI18n();
  const { id, categoryId } = useLocalSearchParams<{ id?: string; categoryId?: string }>();
  const drug = useDrug(id);

  if (id && drug === undefined) {
    return (
      <View style={[styles.center, { backgroundColor: theme.background }]}>
        <ActivityIndicator color={theme.textSecondary} />
      </View>
    );
  }

  if (id && drug === null) {
    return (
      <View style={[styles.center, { backgroundColor: theme.background }]}>
        <EmptyState icon="pill" title={t.detail.notFound} message={t.detail.notFoundMessage}>
          <Button label={t.common.close} variant="secondary" onPress={() => router.back()} />
        </EmptyState>
      </View>
    );
  }

  return (
    <DrugForm
      // Key on the drug so the form state initializes once from the loaded record.
      key={drug?.id ?? 'new'}
      drug={drug ?? null}
      initialCategoryIds={categoryId ? [categoryId] : undefined}
      onCancel={() => router.back()}
      onSwitchToBulk={() => router.replace('/bulk-add')}
      onSaved={(savedId) => {
        // In the tablet split view, show what was just saved.
        selectDrug(savedId);
        router.back();
      }}
    />
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
