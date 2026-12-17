import { describe, expect, it } from '@jest/globals';

import { describeExpiry, statusLabel } from '@/features/drugs/status';
import { pluralAr, pluralFr } from '@/i18n/plural';
import { ar } from '@/i18n/strings/ar';
import { en } from '@/i18n/strings/en';
import { fr } from '@/i18n/strings/fr';
import { addDays, toISODate } from '@/lib/dates';

const today = new Date(2026, 11, 17);
const inDays = (n: number) => toISODate(addDays(today, n));

/** Every key path of a strings object, with arrays reduced to their length. */
function shape(value: unknown, path = ''): string[] {
  if (Array.isArray(value)) return [`${path}[${value.length}]`];
  if (value && typeof value === 'object') {
    return Object.entries(value).flatMap(([key, child]) => shape(child, `${path}.${key}`));
  }
  return [`${path}:${typeof value}`];
}

describe('translations', () => {
  it('French and Arabic have exactly the English keys', () => {
    expect(shape(fr)).toEqual(shape(en));
    expect(shape(ar)).toEqual(shape(en));
  });

  it('have no empty strings', () => {
    for (const strings of [en, fr, ar]) {
      expect(JSON.stringify(strings)).not.toContain('""');
    }
  });
});

describe('plural rules', () => {
  const forms = { zero: 'z', one: 'o', two: 't', few: 'f', many: 'm', other: 'x' };

  it('French treats 0 and 1 as singular', () => {
    expect([0, 1, 2, 10].map((n) => pluralFr(n, forms))).toEqual(['o', 'o', 'x', 'x']);
  });

  it('Arabic uses all six forms', () => {
    expect([0, 1, 2, 3, 10, 11, 99, 100, 102, 103, 111].map((n) => pluralAr(n, forms))).toEqual([
      'z',
      'o',
      't',
      'f',
      'f',
      'm',
      'm',
      'x',
      'x',
      'f',
      'm',
    ]);
  });
});

describe('localized expiry text', () => {
  it('French', () => {
    expect(describeExpiry(inDays(12), today, fr)).toBe('Périme dans 12 jours');
    expect(describeExpiry('2028-03-12', today, fr)).toBe('Périme le 12 mars 2028');
    expect(statusLabel('lowStock', 0, fr)).toBe('Rupture');
  });

  it('Arabic picks the right plural', () => {
    expect(describeExpiry(inDays(2), today, ar)).toBe('تنتهي صلاحيته خلال يومين');
    expect(describeExpiry(inDays(5), today, ar)).toBe('تنتهي صلاحيته خلال 5 أيام');
    expect(describeExpiry(inDays(12), today, ar)).toBe('تنتهي صلاحيته خلال 12 يومًا');
    expect(describeExpiry(inDays(-3), today, ar)).toBe('انتهت صلاحيته منذ 3 أيام');
    expect(describeExpiry('2028-03-12', today, ar)).toBe('تنتهي صلاحيته في 12 مارس 2028');
    expect(ar.inventory.drugCount(1)).toBe('دواء واحد');
    expect(ar.inventory.drugCount(14)).toBe('14 دواءً');
  });
});
