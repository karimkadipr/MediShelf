import { useSyncExternalStore } from 'react';

/**
 * Drug selected in the tablet split view. A tiny global store so the add/edit
 * modal can select a newly created drug when it closes.
 */
let selectedId: string | null = null;
const listeners = new Set<() => void>();

export function selectDrug(id: string | null): void {
  if (id === selectedId) return;
  selectedId = id;
  listeners.forEach((l) => l());
}

export function getSelectedDrugId(): string | null {
  return selectedId;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useSelectedDrugId(): string | null {
  return useSyncExternalStore(subscribe, getSelectedDrugId);
}
