import { Directory, File, Paths } from 'expo-file-system';

import { newId } from '@/lib/ids';

/**
 * Drug photos live in the app's document directory (persistent, backed up, not purged
 * like the picker's cache). The DB stores only the file name; the full URI is rebuilt
 * at runtime because the container path can change between app updates on iOS.
 */
function photosDirectory(): Directory {
  return new Directory(Paths.document, 'drug-photos');
}

export function photoUri(fileName: string): string {
  return new File(photosDirectory(), fileName).uri;
}

function extensionOf(uri: string): string {
  const match = /\.([a-zA-Z0-9]{2,5})(?:\?.*)?$/.exec(uri);
  return match ? match[1].toLowerCase() : 'jpg';
}

/** Copies a picked/captured image into permanent storage and returns its file name. */
export async function persistPhoto(sourceUri: string): Promise<string> {
  const directory = photosDirectory();
  if (!directory.exists) directory.create({ intermediates: true });
  const fileName = `${newId()}.${extensionOf(sourceUri)}`;
  await new File(sourceUri).copy(new File(directory, fileName));
  return fileName;
}

/** Best-effort delete: a missing file must never block deleting a drug. */
export function deletePhotoFiles(fileNames: readonly string[]): void {
  for (const fileName of fileNames) {
    try {
      const file = new File(photosDirectory(), fileName);
      if (file.exists) file.delete();
    } catch (error) {
      console.warn(`Could not delete photo ${fileName}`, error);
    }
  }
}
