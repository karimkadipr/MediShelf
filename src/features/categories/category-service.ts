import type { SQLiteDatabase } from 'expo-sqlite';

import {
  deleteCategoryRecord,
  insertCategory,
  renameCategoryRecord,
  replaceCategoryDrugs,
  replaceDrugCategories,
  setMembership,
} from '@/db/category-repository';
import { notifyDataChanged } from '@/db/change-events';
import { cleanCategoryName } from '@/features/categories/names';

/** Validate with `validateCategoryName` first. */
export async function createCategory(db: SQLiteDatabase, name: string): Promise<string> {
  const id = await insertCategory(db, cleanCategoryName(name));
  notifyDataChanged();
  return id;
}

export async function renameCategory(db: SQLiteDatabase, id: string, name: string) {
  await renameCategoryRecord(db, id, cleanCategoryName(name));
  notifyDataChanged();
}

/** Removes the category only; its drugs stay in the inventory. */
export async function deleteCategory(db: SQLiteDatabase, id: string) {
  await deleteCategoryRecord(db, id);
  notifyDataChanged();
}

export async function setDrugInCategory(
  db: SQLiteDatabase,
  categoryId: string,
  drugId: string,
  member: boolean,
) {
  await setMembership(db, categoryId, drugId, member);
  notifyDataChanged();
}

export async function setDrugCategories(
  db: SQLiteDatabase,
  drugId: string,
  categoryIds: readonly string[],
) {
  await db.withTransactionAsync(() => replaceDrugCategories(db, drugId, categoryIds));
  notifyDataChanged();
}

/** Makes `drugIds` exactly the drugs in the category. */
export async function setCategoryDrugs(
  db: SQLiteDatabase,
  categoryId: string,
  drugIds: readonly string[],
) {
  await db.withTransactionAsync(() => replaceCategoryDrugs(db, categoryId, drugIds));
  notifyDataChanged();
}
