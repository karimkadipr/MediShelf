import type { SQLiteDatabase } from 'expo-sqlite';

import { notifyDataChanged } from '@/db/change-events';
import {
  deleteDrugRecord,
  getPhotoFileNames,
  insertDrug,
  updateDrugRecord,
  updateQuantity,
} from '@/db/drug-repository';
import { deletePhotoFiles, persistPhoto } from '@/features/drugs/photo-storage';
import type { DrugInput } from '@/features/drugs/types';

/**
 * Creates or updates a drug, including its photos:
 * 1. copy newly picked photos into permanent storage,
 * 2. write the DB in one transaction (rolls back new files on failure),
 * 3. delete files of photos the user removed.
 */
export async function saveDrug(
  db: SQLiteDatabase,
  input: DrugInput,
  existingId?: string,
): Promise<string> {
  const copiedFiles: string[] = [];
  try {
    const photoFileNames: string[] = [];
    for (const photo of input.photos) {
      if (photo.kind === 'stored') {
        photoFileNames.push(photo.fileName);
      } else {
        const fileName = await persistPhoto(photo.uri);
        copiedFiles.push(fileName);
        photoFileNames.push(fileName);
      }
    }

    const record = {
      name: input.name.trim(),
      description: input.description.trim(),
      expirationDate: input.expirationDate,
      quantity: input.quantity,
      photoFileNames,
      categoryIds: input.categoryIds,
    };

    let id: string;
    if (existingId) {
      const previousFiles = await getPhotoFileNames(db, existingId);
      await updateDrugRecord(db, existingId, record);
      deletePhotoFiles(previousFiles.filter((f) => !photoFileNames.includes(f)));
      id = existingId;
    } else {
      id = await insertDrug(db, record);
    }
    notifyDataChanged();
    return id;
  } catch (error) {
    deletePhotoFiles(copiedFiles);
    throw error;
  }
}

export async function removeDrug(db: SQLiteDatabase, id: string): Promise<void> {
  const files = await getPhotoFileNames(db, id);
  await deleteDrugRecord(db, id);
  deletePhotoFiles(files);
  notifyDataChanged();
}

export async function setDrugQuantity(db: SQLiteDatabase, id: string, quantity: number) {
  await updateQuantity(db, id, quantity);
  notifyDataChanged();
}
