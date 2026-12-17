/**
 * Plural selection without Intl (Hermes' Intl support differs by platform and version).
 * Rules follow CLDR for the three languages the app ships.
 */

export type PluralForms = {
  /** Arabic only: 0. */
  zero?: string;
  one: string;
  /** Arabic only: 2. */
  two?: string;
  /** Arabic only: 3–10 (by the last two digits). */
  few?: string;
  /** Arabic only: 11–99 (by the last two digits). */
  many?: string;
  other: string;
};

/** English: 1 is singular, everything else (including 0) plural. */
export function pluralEn(n: number, forms: PluralForms): string {
  return n === 1 ? forms.one : forms.other;
}

/** French: 0 and 1 are singular. */
export function pluralFr(n: number, forms: PluralForms): string {
  return n === 0 || n === 1 ? forms.one : forms.other;
}

/** Arabic: six forms. Missing forms fall back to `other`. */
export function pluralAr(n: number, forms: PluralForms): string {
  const mod100 = n % 100;
  if (n === 0) return forms.zero ?? forms.other;
  if (n === 1) return forms.one;
  if (n === 2) return forms.two ?? forms.other;
  if (mod100 >= 3 && mod100 <= 10) return forms.few ?? forms.other;
  if (mod100 >= 11 && mod100 <= 99) return forms.many ?? forms.other;
  return forms.other;
}
