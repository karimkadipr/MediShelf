export type DrugPhoto = {
  id: string;
  /** File name inside the app's photo directory (never an absolute path: app container paths change between installs). */
  fileName: string;
  position: number;
};

/** Fields shared by every drug shape. */
export type DrugBase = {
  id: string;
  name: string;
  description: string;
  /** Local calendar date, 'YYYY-MM-DD', or null when not recorded. */
  expirationDate: string | null;
  quantity: number;
  createdAt: string;
  updatedAt: string;
  /** Ids of the categories the drug is in (any number). */
  categoryIds: string[];
};

/** Lightweight shape used by the inventory list. */
export type DrugSummary = DrugBase & {
  coverFileName: string | null;
  photoCount: number;
};

export type Drug = DrugBase & {
  photos: DrugPhoto[];
};

/** A photo in the add/edit form: either already stored, or freshly picked (temporary URI). */
export type PhotoDraft =
  { kind: 'stored'; key: string; fileName: string } | { kind: 'new'; key: string; uri: string };

export type DrugInput = {
  name: string;
  description: string;
  expirationDate: string | null;
  quantity: number;
  photos: PhotoDraft[];
  categoryIds: string[];
};
