import type { SQLiteDatabase } from 'expo-sqlite';

import type { Category } from '@/features/categories/types';
import { newId } from '@/lib/ids';

type CategoryRow = { id: string; name: string; drug_count: number };

export async function listCategories(db: SQLiteDatabase): Promise<Category[]> {
  const rows = await db.getAllAsync<CategoryRow>(`
    SELECT c.id, c.name,
      (SELECT COUNT(*) FROM drug_categories dc WHERE dc.category_id = c.id) AS drug_count
    FROM categories c
    ORDER BY c.name COLLATE NOCASE
  `);
  return rows.map((row) => ({ id: row.id, name: row.name, drugCount: row.drug_count }));
}

export async function insertCategory(db: SQLiteDatabase, name: string): Promise<string> {
  const id = newId();
  await db.runAsync(
    'INSERT INTO categories (id, name, created_at) VALUES (?, ?, ?)',
    id,
    name,
    new Date().toISOString(),
  );
  return id;
}

export async function renameCategoryRecord(
  db: SQLiteDatabase,
  id: string,
  name: string,
): Promise<void> {
  await db.runAsync('UPDATE categories SET name = ? WHERE id = ?', name, id);
}

export async function deleteCategoryRecord(db: SQLiteDatabase, id: string): Promise<void> {
  // The drugs themselves stay; only their membership goes.
  await db.withTransactionAsync(async () => {
    await db.runAsync('DELETE FROM drug_categories WHERE category_id = ?', id);
    await db.runAsync('DELETE FROM categories WHERE id = ?', id);
  });
}

export async function setMembership(
  db: SQLiteDatabase,
  categoryId: string,
  drugId: string,
  member: boolean,
): Promise<void> {
  if (member) {
    await db.runAsync(
      'INSERT OR IGNORE INTO drug_categories (drug_id, category_id) VALUES (?, ?)',
      drugId,
      categoryId,
    );
  } else {
    await db.runAsync(
      'DELETE FROM drug_categories WHERE drug_id = ? AND category_id = ?',
      drugId,
      categoryId,
    );
  }
}

/** Replaces a drug's categories. Call inside a transaction when part of a larger write. */
export async function replaceDrugCategories(
  db: SQLiteDatabase,
  drugId: string,
  categoryIds: readonly string[],
): Promise<void> {
  await db.runAsync('DELETE FROM drug_categories WHERE drug_id = ?', drugId);
  for (const categoryId of new Set(categoryIds)) {
    await db.runAsync(
      'INSERT INTO drug_categories (drug_id, category_id) VALUES (?, ?)',
      drugId,
      categoryId,
    );
  }
}

/** Replaces a category's drugs. Call inside a transaction. */
export async function replaceCategoryDrugs(
  db: SQLiteDatabase,
  categoryId: string,
  drugIds: readonly string[],
): Promise<void> {
  await db.runAsync('DELETE FROM drug_categories WHERE category_id = ?', categoryId);
  for (const drugId of new Set(drugIds)) {
    await db.runAsync(
      'INSERT INTO drug_categories (drug_id, category_id) VALUES (?, ?)',
      drugId,
      categoryId,
    );
  }
}
