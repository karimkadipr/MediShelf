/**
 * Calendar-date helpers. Expiration dates are stored as local calendar days
 * in ISO format ('YYYY-MM-DD'), never as instants, so time zones can't shift them.
 */

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export function toISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Parses 'YYYY-MM-DD' as a local date at midnight. */
export function parseISODate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function isValidISODate(iso: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false;
  return toISODate(parseISODate(iso)) === iso;
}

export function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function addDays(date: Date, days: number): Date {
  const result = startOfDay(date);
  result.setDate(result.getDate() + days);
  return result;
}

/** Whole calendar days from `today` to `iso`. Negative when `iso` is in the past. */
export function daysUntil(iso: string, today: Date): number {
  const diff = parseISODate(iso).getTime() - startOfDay(today).getTime();
  // Rounding absorbs daylight-saving shifts of ±1h.
  return Math.round(diff / MS_PER_DAY);
}

const EN_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

function formatDay(date: Date, months: readonly string[]): string {
  return `${date.getDate()} ${months[date.getMonth()]} ${date.getFullYear()}`;
}

/**
 * "12 Mar 2027" / "12 mars 2027" / "12 مارس 2027". Built by hand from the language's
 * month names so every platform renders it identically, with Western digits.
 */
export function formatDate(iso: string, months: readonly string[] = EN_MONTHS): string {
  return formatDay(parseISODate(iso), months);
}

/** Formats a stored timestamp (ISO instant) as a calendar date. */
export function formatTimestamp(timestamp: string, months: readonly string[] = EN_MONTHS): string {
  return formatDay(new Date(timestamp), months);
}
