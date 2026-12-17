import { router } from 'expo-router';
import { useCallback } from 'react';
import { StyleSheet, View } from 'react-native';

import { EmptyState } from '@/components/ui/empty-state';
import { DrugDetail } from '@/features/drugs/components/drug-detail';
import { InventoryPane } from '@/features/drugs/components/inventory-pane';
import { selectDrug, useSelectedDrugId } from '@/features/drugs/selection';
import { useLayout } from '@/hooks/use-layout';
import { useTheme } from '@/hooks/use-theme';
import { useI18n } from '@/i18n';

/**
 * Phone: the inventory list; rows push the detail screen.
 * Tablet: split view, with the list on the left and the selected drug on the right.
 */
export default function InventoryScreen() {
  const theme = useTheme();
  const { t } = useI18n();
  const { isTablet, listPaneWidth } = useLayout();
  const selectedId = useSelectedDrugId();

  const openDrug = useCallback(
    (id: string) => {
      if (isTablet) selectDrug(id);
      else router.push({ pathname: '/drug/[id]', params: { id } });
    },
    [isTablet],
  );
  const addDrug = useCallback(
    (categoryId?: string) =>
      router.push({ pathname: '/drug-form', params: categoryId ? { categoryId } : {} }),
    [],
  );
  const manageCategories = useCallback(() => router.push('/categories'), []);
  const openCategory = useCallback(
    (id: string) => router.push({ pathname: '/categories/[id]', params: { id } }),
    [],
  );
  const bulkAdd = useCallback(() => router.push('/bulk-add'), []);
  const openSettings = useCallback(() => router.push('/settings'), []);
  const editDrug = useCallback(
    (id: string) => router.push({ pathname: '/drug-form', params: { id } }),
    [],
  );

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View
        style={
          isTablet
            ? [styles.listPane, { width: listPaneWidth, borderColor: theme.border }]
            : styles.fill
        }
      >
        <InventoryPane
          selectedId={isTablet ? selectedId : null}
          onOpenDrug={openDrug}
          onAddDrug={addDrug}
          onBulkAdd={bulkAdd}
          onOpenSettings={openSettings}
          onManageCategories={manageCategories}
          onOpenCategory={openCategory}
        />
      </View>

      {isTablet && (
        <View style={styles.fill}>
          {selectedId ? (
            <DrugDetail
              key={selectedId}
              id={selectedId}
              onEdit={editDrug}
              onDeleted={() => selectDrug(null)}
            />
          ) : (
            <View style={styles.placeholder}>
              <EmptyState
                icon="pill"
                title={t.inventory.selectTitle}
                message={t.inventory.selectMessage}
              />
            </View>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, flexDirection: 'row' },
  fill: { flex: 1 },
  listPane: { borderEndWidth: StyleSheet.hairlineWidth },
  placeholder: { flex: 1, justifyContent: 'center' },
});
