import { describe, expect, it } from '@jest/globals';

import { en } from '@/i18n/strings/en';

import { categoryNames, cleanCategoryName, validateCategoryName } from '../names';

const existing = [
  { id: 'a', name: 'Anti-inflammatoires' },
  { id: 'b', name: 'Antibiotiques' },
];

describe('cleanCategoryName', () => {
  it('trims and collapses spaces', () => {
    expect(cleanCategoryName('  Pain   relief ')).toBe('Pain relief');
  });
});

describe('validateCategoryName', () => {
  it('requires a name', () => {
    expect(validateCategoryName('   ', existing, en)).toBe(en.categories.nameMissing);
  });

  it('limits the length', () => {
    expect(validateCategoryName('x'.repeat(41), existing, en)).toBe(en.categories.nameTooLong(40));
  });

  it('rejects duplicates ignoring case and accents', () => {
    expect(validateCategoryName('ANTI-INFLAMMATOIRES', existing, en)).toBe(
      en.categories.nameTaken('ANTI-INFLAMMATOIRES'),
    );
    expect(validateCategoryName('Antibiotïques', existing, en)).not.toBeNull();
  });

  it('lets a category keep its own name when renamed', () => {
    expect(validateCategoryName('antibiotiques', existing, en, 'b')).toBeNull();
    expect(validateCategoryName('Antalgiques', existing, en)).toBeNull();
  });
});

describe('categoryNames', () => {
  it('follows the categories order', () => {
    expect(categoryNames(['b', 'a', 'gone'], existing)).toEqual([
      'Anti-inflammatoires',
      'Antibiotiques',
    ]);
  });
});
