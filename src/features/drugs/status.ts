/**
 * Pure inventory logic: expiry status, filtering, sorting. No React / native imports,
 * so it is fully unit-testable.
 */
import type { Strings } from '@/i18n/strings/en';
import { daysUntil, formatDate } from '@/lib/dates';

/** A drug expiring within this many days (inclusive) is "expiring soon". */
export const EXPIRING_SOON_DAYS = 30;
/** A drug with this quantity or less is "low stock". */
export const LOW_STOCK_THRESHOLD = 5;

export type DrugStatus = 'expired' | 'expiringSoon' | 'lowStock' | 'ok';
export type DrugFilter = 'all' | DrugStatus;
export type DrugSort = 'expiry' | 'name' | 'quantity';

type StockInfo = {
  name: string;
  expirationDate: string | null;
  quantity: number;
  categoryIds?: readonly string[];
};

/** Drugs without an expiry date are never expired or expiring soon. */
export function isExpired(drug: StockInfo, today: Date): boolean {
  if (!drug.expirationDate) return false;
  return daysUntil(drug.expirationDate, today) < 0;
}

export function isExpiringSoon(drug: StockInfo, today: Date): boolean {
  if (!drug.expirationDate) return false;
  const days = daysUntil(drug.expirationDate, today);
  return days >= 0 && days <= EXPIRING_SOON_DAYS;
}

/** Expired stock is not counted as low stock: it needs disposal, not reordering. */
export function isLowStock(drug: StockInfo, today: Date): boolean {
  return drug.quantity <= LOW_STOCK_THRESHOLD && !isExpired(drug, today);
}

/** The single most important status, used for the status pill. */
export function getDrugStatus(drug: StockInfo, today: Date): DrugStatus {
  if (isExpired(drug, today)) return 'expired';
  if (isExpiringSoon(drug, today)) return 'expiringSoon';
  if (isLowStock(drug, today)) return 'lowStock';
  return 'ok';
}

export function matchesFilter(drug: StockInfo, filter: DrugFilter, today: Date): boolean {
  switch (filter) {
    case 'all':
      return true;
    case 'expired':
      return isExpired(drug, today);
    case 'expiringSoon':
      return isExpiringSoon(drug, today);
    case 'lowStock':
      return isLowStock(drug, today);
    case 'ok':
      return getDrugStatus(drug, today) === 'ok';
  }
}

/** Case- and accent-insensitive normalization for search. */
export function normalizeSearch(text: string): string {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
}

export function matchesSearch(drug: StockInfo, query: string): boolean {
  const q = normalizeSearch(query);
  if (!q) return true;
  return normalizeSearch(drug.name).includes(q);
}

export const FILTERS: readonly DrugFilter[] = ['all', 'expired', 'expiringSoon', 'lowStock', 'ok'];

export const SORTS: readonly DrugSort[] = ['expiry', 'name', 'quantity'];

// One shared collator for names. `localeCompare` is avoided: on Android it goes through the
// platform's locale APIs on every call, which made sorting 2,000 drugs take up to a second.
const nameCollator = new Intl.Collator(undefined, { sensitivity: 'base' });
const byName = (a: StockInfo, b: StockInfo) => nameCollator.compare(a.name, b.name);
/** Plain code-unit order: right for ISO dates (YYYY-MM-DD), and fast. */
const compareText = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

const COMPARATORS: Record<DrugSort, (a: StockInfo, b: StockInfo) => number> = {
  // Drugs without a date go last.
  expiry: (a, b) =>
    compareText(a.expirationDate ?? '9999', b.expirationDate ?? '9999') || byName(a, b),
  name: byName,
  quantity: (a, b) => a.quantity - b.quantity || byName(a, b),
};

export type InventoryQuery = {
  search: string;
  filter: DrugFilter;
  sort: DrugSort;
  /** Only drugs in this category; null or omitted for every drug. */
  categoryId?: string | null;
};

export function inCategory(drug: StockInfo, categoryId: string | null | undefined): boolean {
  return !categoryId || (drug.categoryIds ?? []).includes(categoryId);
}

type IndexEntry<T> = {
  drug: T;
  /** Normalized name, for search. */
  key: string;
  expired: boolean;
  expiringSoon: boolean;
  lowStock: boolean;
  ok: boolean;
};

/**
 * Everything about the inventory that doesn't depend on the search box or the tabs: each
 * drug's search key and status, and each sort order (computed the first time it is used).
 * Build it once per data load and day, then run any number of cheap queries against it.
 */
export type InventoryIndex<T> = {
  entries: readonly IndexEntry<T>[];
  sorted: (sort: DrugSort) => readonly IndexEntry<T>[];
};

export function indexInventory<T extends StockInfo>(
  drugs: readonly T[],
  today: Date,
): InventoryIndex<T> {
  const entries = drugs.map((drug): IndexEntry<T> => {
    const days = drug.expirationDate ? daysUntil(drug.expirationDate, today) : null;
    const expired = days !== null && days < 0;
    const expiringSoon = days !== null && days >= 0 && days <= EXPIRING_SOON_DAYS;
    const lowStock = drug.quantity <= LOW_STOCK_THRESHOLD && !expired;
    return {
      drug,
      key: normalizeSearch(drug.name),
      expired,
      expiringSoon,
      lowStock,
      ok: !expired && !expiringSoon && !lowStock,
    };
  });
  const orders = new Map<DrugSort, IndexEntry<T>[]>();
  return {
    entries,
    sorted: (sort) => {
      let order = orders.get(sort);
      if (!order) {
        const compare = COMPARATORS[sort];
        order = [...entries].sort((a, b) => compare(a.drug, b.drug));
        orders.set(sort, order);
      }
      return order;
    },
  };
}

/**
 * Applies category + search + filter + sort in one pass, and returns per-filter counts for the
 * current category and search (so chip counts always match what tapping them would show).
 */
export function queryIndex<T>(
  index: InventoryIndex<T>,
  { search, filter, sort, categoryId }: InventoryQuery,
): { items: T[]; counts: Record<DrugFilter, number> } {
  const needle = normalizeSearch(search);
  const counts: Record<DrugFilter, number> = {
    all: 0,
    expired: 0,
    expiringSoon: 0,
    lowStock: 0,
    ok: 0,
  };
  const items: T[] = [];
  for (const entry of index.sorted(sort)) {
    if (!inCategory(entry.drug as StockInfo, categoryId)) continue;
    if (needle && !entry.key.includes(needle)) continue;
    counts.all++;
    if (entry.expired) counts.expired++;
    if (entry.expiringSoon) counts.expiringSoon++;
    if (entry.lowStock) counts.lowStock++;
    if (entry.ok) counts.ok++;
    if (filter === 'all' || entry[filter]) items.push(entry.drug);
  }
  return { items, counts };
}

/** One-off query; for repeated queries over the same drugs, build an index once instead. */
export function queryInventory<T extends StockInfo>(
  drugs: readonly T[],
  query: InventoryQuery,
  today: Date,
): { items: T[]; counts: Record<DrugFilter, number> } {
  return queryIndex(indexInventory(drugs, today), query);
}

/** Human-friendly expiry, e.g. "Expired 3 days ago", "Expires in 12 days". */
export function describeExpiry(expirationDate: string | null, today: Date, t: Strings): string {
  if (!expirationDate) return t.expiry.none;
  const days = daysUntil(expirationDate, today);
  if (days < -1) return t.expiry.expiredDaysAgo(-days);
  if (days === -1) return t.expiry.expiredYesterday;
  if (days === 0) return t.expiry.today;
  if (days === 1) return t.expiry.tomorrow;
  if (days <= EXPIRING_SOON_DAYS) return t.expiry.inDays(days);
  return t.expiry.on(formatDate(expirationDate, t.months));
}

export function statusLabel(status: DrugStatus, quantity: number, t: Strings): string {
  if (status === 'lowStock' && quantity === 0) return t.status.outOfStock;
  return t.status[status];
}
