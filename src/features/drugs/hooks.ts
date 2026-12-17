import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';

import { getDataVersion, subscribeToDataChanges } from '@/db/change-events';
import { getDrug, listDrugs } from '@/db/drug-repository';
import type { Drug, DrugSummary } from '@/features/drugs/types';
import { startOfDay } from '@/lib/dates';

/** Bumps on every write, so hooks that read SQLite know to re-query. */
export function useDataVersion() {
  return useSyncExternalStore(subscribeToDataChanges, getDataVersion);
}

export function useDrugs() {
  const db = useSQLiteContext();
  const version = useDataVersion();
  const [state, setState] = useState<{ drugs: DrugSummary[]; loading: boolean }>({
    drugs: [],
    loading: true,
  });

  useEffect(() => {
    let cancelled = false;
    listDrugs(db)
      .then((drugs) => {
        if (!cancelled) setState({ drugs, loading: false });
      })
      .catch((error) => {
        console.error('Failed to load drugs', error);
        if (!cancelled) setState((s) => ({ ...s, loading: false }));
      });
    return () => {
      cancelled = true;
    };
  }, [db, version]);

  return state;
}

/** `undefined` while loading, `null` when not found (e.g. just deleted). */
export function useDrug(id: string | null | undefined) {
  const db = useSQLiteContext();
  const version = useDataVersion();
  const [result, setResult] = useState<{ id: string; drug: Drug | null } | null>(null);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    getDrug(db, id)
      .then((drug) => {
        if (!cancelled) setResult({ id, drug });
      })
      .catch((error) => {
        console.error('Failed to load drug', error);
        if (!cancelled) setResult({ id, drug: null });
      });
    return () => {
      cancelled = true;
    };
  }, [db, id, version]);

  if (!id) return null;
  // Ignore a stale result from a previously selected drug.
  return result?.id === id ? result.drug : undefined;
}

/**
 * Today's date, refreshed when the app returns to the foreground, so statuses
 * like "expires today" stay correct if the app stays open overnight.
 */
export function useToday(): Date {
  const [today, setToday] = useState(() => startOfDay(new Date()));
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state !== 'active') return;
      const now = startOfDay(new Date());
      setToday((prev) => (prev.getTime() === now.getTime() ? prev : now));
    });
    return () => sub.remove();
  }, []);
  return today;
}
