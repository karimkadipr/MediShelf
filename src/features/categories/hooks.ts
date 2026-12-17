import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';

import { listCategories } from '@/db/category-repository';
import type { Category } from '@/features/categories/types';
import { useDataVersion } from '@/features/drugs/hooks';

/** All categories, alphabetical, with their drug counts. */
export function useCategories() {
  const db = useSQLiteContext();
  const version = useDataVersion();
  const [state, setState] = useState<{ categories: Category[]; loading: boolean }>({
    categories: [],
    loading: true,
  });

  useEffect(() => {
    let cancelled = false;
    listCategories(db)
      .then((categories) => {
        if (!cancelled) setState({ categories, loading: false });
      })
      .catch((error) => {
        console.error('Failed to load categories', error);
        if (!cancelled) setState((s) => ({ ...s, loading: false }));
      });
    return () => {
      cancelled = true;
    };
  }, [db, version]);

  return state;
}
