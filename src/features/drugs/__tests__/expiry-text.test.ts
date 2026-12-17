import { describe, expect, it } from '@jest/globals';

import {
  expandShortYear,
  expiryTextFromISO,
  formatExpiryDigits,
  parseExpiryText,
} from '../expiry-text';

describe('formatExpiryDigits', () => {
  it('formats month/year and full dates as you type', () => {
    expect(formatExpiryDigits('0')).toBe('0');
    expect(formatExpiryDigits('03')).toBe('03');
    expect(formatExpiryDigits('032')).toBe('03/2');
    expect(formatExpiryDigits('032027')).toBe('03/2027');
    expect(formatExpiryDigits('1503202')).toBe('15/03/202');
    expect(formatExpiryDigits('15032027')).toBe('15/03/2027');
    expect(formatExpiryDigits('15/03/2027999')).toBe('15/03/2027');
  });
});

describe('parseExpiryText', () => {
  it('reads MM/YYYY as the last day of that month', () => {
    expect(parseExpiryText('03/2027')).toBe('2027-03-31');
    expect(parseExpiryText('02/2028')).toBe('2028-02-29');
    expect(parseExpiryText('11/2026')).toBe('2026-11-30');
  });

  it('reads DD/MM/YYYY as that day', () => {
    expect(parseExpiryText('15/03/2027')).toBe('2027-03-15');
  });

  it('rejects incomplete or impossible dates', () => {
    expect(parseExpiryText('')).toBeNull();
    expect(parseExpiryText('03/202')).toBeNull();
    expect(parseExpiryText('13/2027')).toBeNull();
    expect(parseExpiryText('00/2027')).toBeNull();
    expect(parseExpiryText('03/1999')).toBeNull();
    expect(parseExpiryText('31/02/2027')).toBeNull();
  });
});

describe('expiryTextFromISO', () => {
  it('shows month-end dates as MM/YYYY and others in full', () => {
    expect(expiryTextFromISO('2027-03-31')).toBe('03/2027');
    expect(expiryTextFromISO('2028-02-29')).toBe('02/2028');
    expect(expiryTextFromISO('2027-03-15')).toBe('15/03/2027');
  });
});

describe('expandShortYear', () => {
  it('reads MM/YY as MM/20YY and leaves other input alone', () => {
    expect(expandShortYear('06/28')).toBe('06/2028');
    expect(parseExpiryText(expandShortYear('06/28'))).toBe('2028-06-30');
    expect(expandShortYear('06/2028')).toBe('06/2028');
    expect(expandShortYear('06/2')).toBe('06/2');
  });
});
