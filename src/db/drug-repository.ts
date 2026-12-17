import type { SQLiteDatabase } from 'expo-sqlite';

import { replaceDrugCategories } from '@/db/category-repository';
import type { Drug, DrugPhoto, DrugSummary } from '@/features/drugs/types';
import { newId } from '@/lib/ids';

type DrugRow = {
  id: string;
  name: string;
  description: string;
  expiration_date: string | null;
  quantity: number;
  created_at: string;
  updated_at: string;
  /** Comma-separated category ids (UUIDs never contain commas), or null. */
  category_ids: string | null;
};

/** Selects a drug row `d` with its category ids. */
const DRUG_COLUMNS = `d.*,
  (SELECT GROUP_CONCAT(dc.category_id) FROM drug_categories dc WHERE dc.drug_id = d.id) AS category_ids`;

type DrugSummaryRow = DrugRow & { cover_file_name: string | null; photo_count: number };

type PhotoRow = { id: string; file_name: string; position: number };

export type DrugRecord = {
  name: string;
  description: string;
  expirationDate: string | null;
  quantity: number;
  /** Ordered photo file names; the first is the cover. */
  photoFileNames: string[];
  categoryIds: string[];
};

function mapBase(row: DrugRow) {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    expirationDate: row.expiration_date,
    quantity: row.quantity,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    categoryIds: row.category_ids ? row.category_ids.split(',') : [],
  };
}

export async function listDrugs(db: SQLiteDatabase): Promise<DrugSummary[]> {
  const rows = await db.getAllAsync<DrugSummaryRow>(`
    SELECT ${DRUG_COLUMNS},
      (SELECT p.file_name FROM drug_photos p WHERE p.drug_id = d.id ORDER BY p.position LIMIT 1) AS cover_file_name,
      (SELECT COUNT(*) FROM drug_photos p WHERE p.drug_id = d.id) AS photo_count
    FROM drugs d
  `);
  return rows.map((row) => ({
    ...mapBase(row),
    coverFileName: row.cover_file_name,
    photoCount: row.photo_count,
  }));
}

export async function getDrug(db: SQLiteDatabase, id: string): Promise<Drug | null> {
  const row = await db.getFirstAsync<DrugRow>(
    `SELECT ${DRUG_COLUMNS} FROM drugs d WHERE d.id = ?`,
    id,
  );
  if (!row) return null;
  const photos = await db.getAllAsync<PhotoRow>(
    'SELECT id, file_name, position FROM drug_photos WHERE drug_id = ? ORDER BY position',
    id,
  );
  return {
    ...mapBase(row),
    photos: photos.map<DrugPhoto>((p) => ({
      id: p.id,
      fileName: p.file_name,
      position: p.position,
    })),
  };
}

export async function getPhotoFileNames(db: SQLiteDatabase, drugId: string): Promise<string[]> {
  const rows = await db.getAllAsync<{ file_name: string }>(
    'SELECT file_name FROM drug_photos WHERE drug_id = ?',
    drugId,
  );
  return rows.map((r) => r.file_name);
}

async function replacePhotos(db: SQLiteDatabase, drugId: string, fileNames: string[]) {
  await db.runAsync('DELETE FROM drug_photos WHERE drug_id = ?', drugId);
  for (const [position, fileName] of fileNames.entries()) {
    await db.runAsync(
      'INSERT INTO drug_photos (id, drug_id, file_name, position) VALUES (?, ?, ?, ?)',
      newId(),
      drugId,
      fileName,
      position,
    );
  }
}

export async function insertDrug(db: SQLiteDatabase, record: DrugRecord): Promise<string> {
  const id = newId();
  const now = new Date().toISOString();
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `INSERT INTO drugs (id, name, description, expiration_date, quantity, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      id,
      record.name,
      record.description,
      record.expirationDate,
      record.quantity,
      now,
      now,
    );
    await replacePhotos(db, id, record.photoFileNames);
    await replaceDrugCategories(db, id, record.categoryIds);
  });
  return id;
}

export async function updateDrugRecord(
  db: SQLiteDatabase,
  id: string,
  record: DrugRecord,
): Promise<void> {
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `UPDATE drugs SET name = ?, description = ?, expiration_date = ?, quantity = ?, updated_at = ?
       WHERE id = ?`,
      record.name,
      record.description,
      record.expirationDate,
      record.quantity,
      new Date().toISOString(),
      id,
    );
    await replacePhotos(db, id, record.photoFileNames);
    await replaceDrugCategories(db, id, record.categoryIds);
  });
}

export async function updateQuantity(
  db: SQLiteDatabase,
  id: string,
  quantity: number,
): Promise<void> {
  await db.runAsync(
    'UPDATE drugs SET quantity = ?, updated_at = ? WHERE id = ?',
    Math.max(0, Math.floor(quantity)),
    new Date().toISOString(),
    id,
  );
}

export async function deleteDrugRecord(db: SQLiteDatabase, id: string): Promise<void> {
  // Photo rows go with it (ON DELETE CASCADE).
  await db.runAsync('DELETE FROM drugs WHERE id = ?', id);
}

export async function countDrugs(db: SQLiteDatabase): Promise<number> {
  const row = await db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM drugs');
  return row?.n ?? 0;
}
