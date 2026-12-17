/**
 * Pure inventory logic: expiry status, filtering, sorting. No React / native imports,
 * so it is fully unit-testable.
 */
import { daysUntil, formatDate } from '@/lib/dates';

/** A drug expiring within this many days (inclusive) is "expiring soon". */
export const EXPIRING_SOON_DAYS = 30;
/** A drug with this quantity or less is "low stock". */
export const LOW_STOCK_THRESHOLD = 5;

export type DrugStatus = 'expired' | 'expiringSoon' | 'lowStock' | 'ok';
export type DrugFilter = 'all' | DrugStatus;
export type DrugSort = 'expiry' | 'name' | 'quantity';

type StockInfo = { name: string; expirationDate: string | null; quantity: number };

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

export const FILTER_LABELS: Record<DrugFilter, string> = {
  all: 'All',
  expired: 'Expired',
  expiringSoon: 'Expiring soon',
  lowStock: 'Low stock',
  ok: 'In good shape',
};

export const SORT_LABELS: Record<DrugSort, string> = {
  expiry: 'Expiry date (soonest first)',
  name: 'Name (A–Z)',
  quantity: 'Quantity (lowest first)',
};

const byName = (a: StockInfo, b: StockInfo) =>
  a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });

const COMPARATORS: Record<DrugSort, (a: StockInfo, b: StockInfo) => number> = {
  // Drugs without a date go last.
  expiry: (a, b) =>
    (a.expirationDate ?? '9999').localeCompare(b.expirationDate ?? '9999') || byName(a, b),
  name: byName,
  quantity: (a, b) => a.quantity - b.quantity || byName(a, b),
};

export type InventoryQuery = { search: string; filter: DrugFilter; sort: DrugSort };

/**
 * Applies search + filter + sort, and returns per-filter counts for the
 * current search (so chip counts always match what tapping them would show).
 */
export function queryInventory<T extends StockInfo>(
  drugs: readonly T[],
  { search, filter, sort }: InventoryQuery,
  today: Date,
): { items: T[]; counts: Record<DrugFilter, number> } {
  const searched = drugs.filter((d) => matchesSearch(d, search));
  const counts = Object.fromEntries(
    FILTERS.map((f) => [f, searched.filter((d) => matchesFilter(d, f, today)).length]),
  ) as Record<DrugFilter, number>;
  const items = searched.filter((d) => matchesFilter(d, filter, today)).sort(COMPARATORS[sort]);
  return { items, counts };
}

/** Human-friendly expiry, e.g. "Expired 3 days ago", "Expires in 12 days". */
export function describeExpiry(expirationDate: string | null, today: Date): string {
  if (!expirationDate) return 'No expiry date';
  const days = daysUntil(expirationDate, today);
  if (days < -1) return `Expired ${-days} days ago`;
  if (days === -1) return 'Expired yesterday';
  if (days === 0) return 'Expires today';
  if (days === 1) return 'Expires tomorrow';
  if (days <= EXPIRING_SOON_DAYS) return `Expires in ${days} days`;
  return `Expires ${formatDate(expirationDate)}`;
}

export function statusLabel(status: DrugStatus, quantity: number): string {
  switch (status) {
    case 'expired':
      return 'Expired';
    case 'expiringSoon':
      return 'Expiring soon';
    case 'lowStock':
      return quantity === 0 ? 'Out of stock' : 'Low stock';
    case 'ok':
      return 'In stock';
  }
}
