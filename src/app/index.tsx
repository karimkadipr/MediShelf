import { router } from 'expo-router';
import { useCallback } from 'react';
import { StyleSheet, View } from 'react-native';

import { EmptyState } from '@/components/ui/empty-state';
import { DrugDetail } from '@/features/drugs/components/drug-detail';
import { InventoryPane } from '@/features/drugs/components/inventory-pane';
import { selectDrug, useSelectedDrugId } from '@/features/drugs/selection';
import { useLayout } from '@/hooks/use-layout';
import { useTheme } from '@/hooks/use-theme';

/**
 * Phone: the inventory list; rows push the detail screen.
 * Tablet: split view, with the list on the left and the selected drug on the right.
 */
export default function InventoryScreen() {
  const theme = useTheme();
  const { isTablet, listPaneWidth } = useLayout();
  const selectedId = useSelectedDrugId();

  const openDrug = useCallback(
    (id: string) => {
      if (isTablet) selectDrug(id);
      else router.push({ pathname: '/drug/[id]', params: { id } });
    },
    [isTablet],
  );
  const addDrug = useCallback(() => router.push('/drug-form'), []);
  const bulkAdd = useCallback(() => router.push('/bulk-add'), []);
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
                title="Select a drug"
                message="Choose a drug from the list to see its photos, stock and expiry details."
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
  listPane: { borderRightWidth: StyleSheet.hairlineWidth },
  placeholder: { flex: 1, justifyContent: 'center' },
});
