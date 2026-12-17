import { describe, expect, it } from '@jest/globals';

import { addDays, daysUntil, isValidISODate, parseISODate, toISODate } from '../dates';

describe('dates', () => {
  it('round-trips ISO dates', () => {
    expect(toISODate(parseISODate('2027-03-09'))).toBe('2027-03-09');
  });

  it('validates ISO dates', () => {
    expect(isValidISODate('2027-02-28')).toBe(true);
    expect(isValidISODate('2027-02-30')).toBe(false);
    expect(isValidISODate('27-2-3')).toBe(false);
  });

  it('counts calendar days regardless of time of day', () => {
    const lateEvening = new Date(2026, 11, 17, 23, 59);
    expect(daysUntil('2026-12-18', lateEvening)).toBe(1);
    expect(daysUntil('2026-12-17', lateEvening)).toBe(0);
    expect(daysUntil('2026-12-16', lateEvening)).toBe(-1);
  });

  it('crosses month and year boundaries', () => {
    const today = new Date(2026, 11, 30);
    expect(toISODate(addDays(today, 3))).toBe('2027-01-02');
    expect(daysUntil('2027-01-30', today)).toBe(31);
  });
});
