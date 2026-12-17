import { isValidISODate, parseISODate, toISODate } from '@/lib/dates';

/**
 * Typed expiry dates. Drug packs print expiry as "EXP 03/2027" (month/year, meaning the
 * end of that month), sometimes as a full day. The field accepts both:
 *   6 digits -> MM/YYYY    -> last day of that month
 *   8 digits -> DD/MM/YYYY -> that exact day
 */

const MIN_YEAR = 2000;
const MAX_YEAR = 2099;

/** Formats raw digits as the user types: "0320" -> "03/20", "15032027" -> "15/03/2027". */
export function formatExpiryDigits(input: string): string {
  const d = input.replace(/\D/g, '').slice(0, 8);
  if (d.length <= 2) return d;
  if (d.length <= 6) return `${d.slice(0, 2)}/${d.slice(2)}`;
  return `${d.slice(0, 2)}/${d.slice(2, 4)}/${d.slice(4)}`;
}

function lastDayOfMonth(year: number, month: number): Date {
  return new Date(year, month, 0);
}

/** Returns the ISO date for complete, valid input, else null. */
export function parseExpiryText(text: string): string | null {
  const d = text.replace(/\D/g, '');
  if (d.length === 6) {
    const month = Number(d.slice(0, 2));
    const year = Number(d.slice(2));
    if (month < 1 || month > 12 || year < MIN_YEAR || year > MAX_YEAR) return null;
    return toISODate(lastDayOfMonth(year, month));
  }
  if (d.length === 8) {
    const iso = `${d.slice(4)}-${d.slice(2, 4)}-${d.slice(0, 2)}`;
    const year = Number(d.slice(4));
    if (!isValidISODate(iso) || year < MIN_YEAR || year > MAX_YEAR) return null;
    return iso;
  }
  return null;
}

/**
 * Many packs print a two-digit year ("06/28"). When the field is left with exactly four
 * digits, read them as MM/20YY. Not applied while typing, where "0620" is just a prefix.
 */
export function expandShortYear(text: string): string {
  const d = text.replace(/\D/g, '');
  return d.length === 4 ? formatExpiryDigits(`${d.slice(0, 2)}20${d.slice(2)}`) : text;
}

/** The text shown for a stored date: "03/2027" for an end-of-month date, else "15/03/2027". */
export function expiryTextFromISO(iso: string): string {
  const date = parseISODate(iso);
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const yyyy = String(date.getFullYear());
  const isMonthEnd =
    date.getDate() === lastDayOfMonth(date.getFullYear(), date.getMonth() + 1).getDate();
  if (isMonthEnd) return `${mm}/${yyyy}`;
  return `${String(date.getDate()).padStart(2, '0')}/${mm}/${yyyy}`;
}
