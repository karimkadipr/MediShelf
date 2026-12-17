/** Pure category-name rules. No React / native imports, so it is unit-testable. */
import { normalizeSearch } from '@/features/drugs/status';
import type { Strings } from '@/i18n/strings/en';

export const CATEGORY_NAME_MAX = 40;

/** Collapses inner whitespace so "Anti   inflammatory " and "Anti inflammatory" are one name. */
export function cleanCategoryName(name: string): string {
  return name.trim().replace(/\s+/g, ' ');
}

/**
 * Returns an error message, or null when the name can be saved.
 * Names are unique ignoring case and accents ("Antibiotiques" = "antibiotiques").
 */
export function validateCategoryName(
  name: string,
  existing: readonly { id: string; name: string }[],
  t: Strings,
  /** The category being renamed, which may keep its own name. */
  selfId?: string,
): string | null {
  const clean = cleanCategoryName(name);
  if (!clean) return t.categories.nameMissing;
  if (clean.length > CATEGORY_NAME_MAX) return t.categories.nameTooLong(CATEGORY_NAME_MAX);
  const key = normalizeSearch(clean);
  const taken = existing.some((c) => c.id !== selfId && normalizeSearch(c.name) === key);
  return taken ? t.categories.nameTaken(clean) : null;
}

/** The names of the given ids, in the categories' own (alphabetical) order. */
export function categoryNames(
  ids: readonly string[],
  categories: readonly { id: string; name: string }[],
): string[] {
  const wanted = new Set(ids);
  return categories.filter((c) => wanted.has(c.id)).map((c) => c.name);
}
