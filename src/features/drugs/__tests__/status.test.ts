import { describe, expect, it } from '@jest/globals';

import { addDays, toISODate } from '@/lib/dates';
import { en } from '@/i18n/strings/en';

import {
  describeExpiry,
  getDrugStatus,
  isLowStock,
  matchesSearch,
  queryInventory,
  statusLabel,
} from '../status';

const today = new Date(2026, 11, 17); // 17 Dec 2026
const inDays = (n: number) => toISODate(addDays(today, n));
const drug = (name: string, expiresInDays: number, quantity: number) => ({
  name,
  expirationDate: inDays(expiresInDays),
  quantity,
});

describe('getDrugStatus', () => {
  it('flags past dates as expired, even with plenty of stock', () => {
    expect(getDrugStatus(drug('A', -1, 100), today)).toBe('expired');
  });

  it('treats today and the next 30 days as expiring soon', () => {
    expect(getDrugStatus(drug('A', 0, 100), today)).toBe('expiringSoon');
    expect(getDrugStatus(drug('A', 30, 100), today)).toBe('expiringSoon');
    expect(getDrugStatus(drug('A', 31, 100), today)).toBe('ok');
  });

  it('flags low quantity when not expiring', () => {
    expect(getDrugStatus(drug('A', 200, 5), today)).toBe('lowStock');
    expect(getDrugStatus(drug('A', 200, 6), today)).toBe('ok');
  });

  it('prioritizes expiry over stock', () => {
    expect(getDrugStatus(drug('A', 10, 0), today)).toBe('expiringSoon');
  });
});

describe('isLowStock', () => {
  it('ignores expired drugs', () => {
    expect(isLowStock(drug('A', -5, 0), today)).toBe(false);
  });
});

describe('matchesSearch', () => {
  it('is case and accent insensitive', () => {
    expect(matchesSearch(drug('Paracétamol 500mg', 100, 1), 'PARACETAMOL')).toBe(true);
    expect(matchesSearch(drug('Ibuprofen', 100, 1), 'para')).toBe(false);
    expect(matchesSearch(drug('Ibuprofen', 100, 1), '   ')).toBe(true);
  });
});

describe('queryInventory', () => {
  const drugs = [
    drug('Zinc', 300, 50),
    drug('Amoxicillin', -3, 20),
    drug('Paracetamol', 12, 40),
    drug('Ibuprofen', 400, 2),
    drug('Aspirin', 5, 3),
  ];

  it('sorts by expiry soonest first by default', () => {
    const { items } = queryInventory(drugs, { search: '', filter: 'all', sort: 'expiry' }, today);
    expect(items.map((d) => d.name)).toEqual([
      'Amoxicillin',
      'Aspirin',
      'Paracetamol',
      'Zinc',
      'Ibuprofen',
    ]);
  });

  it('sorts by name and by quantity', () => {
    const byName = queryInventory(drugs, { search: '', filter: 'all', sort: 'name' }, today);
    expect(byName.items[0].name).toBe('Amoxicillin');
    const byQty = queryInventory(drugs, { search: '', filter: 'all', sort: 'quantity' }, today);
    expect(byQty.items.map((d) => d.quantity)).toEqual([2, 3, 20, 40, 50]);
  });

  it('filters and counts per status', () => {
    const { items, counts } = queryInventory(
      drugs,
      { search: '', filter: 'expiringSoon', sort: 'name' },
      today,
    );
    expect(items.map((d) => d.name)).toEqual(['Aspirin', 'Paracetamol']);
    expect(counts).toEqual({ all: 5, expired: 1, expiringSoon: 2, lowStock: 2, ok: 1 });
  });

  it('computes counts within the current search', () => {
    const { counts } = queryInventory(drugs, { search: 'a', filter: 'all', sort: 'name' }, today);
    // Amoxicillin, Paracetamol, Aspirin
    expect(counts.all).toBe(3);
    expect(counts.expired).toBe(1);
  });

  it('narrows to a category, and counts within it', () => {
    const tagged = [
      { ...drug('Ibuprofen', 400, 2), categoryIds: ['nsaid', 'pain'] },
      { ...drug('Aspirin', 5, 3), categoryIds: ['nsaid'] },
      { ...drug('Paracetamol', 12, 40), categoryIds: ['pain'] },
      drug('Zinc', 300, 50),
    ];
    const { items, counts } = queryInventory(
      tagged,
      { search: '', filter: 'all', sort: 'name', categoryId: 'nsaid' },
      today,
    );
    expect(items.map((d) => d.name)).toEqual(['Aspirin', 'Ibuprofen']);
    expect(counts.all).toBe(2);
    expect(counts.expiringSoon).toBe(1);

    const all = queryInventory(
      tagged,
      { search: '', filter: 'all', sort: 'name', categoryId: null },
      today,
    );
    expect(all.items).toHaveLength(4);
  });

  it('does not mutate the input', () => {
    const copy = [...drugs];
    queryInventory(drugs, { search: '', filter: 'all', sort: 'name' }, today);
    expect(drugs).toEqual(copy);
  });
});

describe('describeExpiry', () => {
  it('describes relative expiry', () => {
    expect(describeExpiry(inDays(-3), today, en)).toBe('Expired 3 days ago');
    expect(describeExpiry(inDays(-1), today, en)).toBe('Expired yesterday');
    expect(describeExpiry(inDays(0), today, en)).toBe('Expires today');
    expect(describeExpiry(inDays(1), today, en)).toBe('Expires tomorrow');
    expect(describeExpiry(inDays(12), today, en)).toBe('Expires in 12 days');
    expect(describeExpiry('2028-03-12', today, en)).toBe('Expires 12 Mar 2028');
  });
});

describe('statusLabel', () => {
  it('says out of stock at zero', () => {
    expect(statusLabel('lowStock', 0, en)).toBe('Out of stock');
    expect(statusLabel('lowStock', 2, en)).toBe('Low stock');
  });
});

describe('drugs without an expiry date', () => {
  const undated = (name: string, quantity: number) => ({ name, expirationDate: null, quantity });

  it('are never expired or expiring, only low stock or ok', () => {
    expect(getDrugStatus(undated('A', 100), today)).toBe('ok');
    expect(getDrugStatus(undated('A', 2), today)).toBe('lowStock');
    expect(describeExpiry(null, today, en)).toBe('No expiry date');
  });

  it('sort after dated drugs when sorting by expiry', () => {
    const { items } = queryInventory(
      [undated('A', 10), drug('B', 400, 10), drug('C', 10, 10)],
      { search: '', filter: 'all', sort: 'expiry' },
      today,
    );
    expect(items.map((d) => d.name)).toEqual(['C', 'B', 'A']);
  });
});
