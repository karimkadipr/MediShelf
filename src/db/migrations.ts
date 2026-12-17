import type { SQLiteDatabase } from 'expo-sqlite';

export const DATABASE_NAME = 'medishelf.db';

/**
 * Ordered schema migrations. Append only: never edit a migration that has shipped.
 * The index + 1 is stored in `PRAGMA user_version`.
 */
const MIGRATIONS: string[] = [
  `
  CREATE TABLE drugs (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    expiration_date TEXT NOT NULL,
    quantity INTEGER NOT NULL DEFAULT 0 CHECK (quantity >= 0),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
  CREATE INDEX idx_drugs_expiration ON drugs (expiration_date);
  CREATE TABLE drug_photos (
    id TEXT PRIMARY KEY NOT NULL,
    drug_id TEXT NOT NULL REFERENCES drugs (id) ON DELETE CASCADE,
    file_name TEXT NOT NULL,
    position INTEGER NOT NULL
  );
  CREATE INDEX idx_drug_photos_drug ON drug_photos (drug_id, position);
  `,
];

export async function migrateDatabase(db: SQLiteDatabase): Promise<void> {
  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  let version = row?.user_version ?? 0;

  while (version < MIGRATIONS.length) {
    const migration = MIGRATIONS[version];
    await db.withTransactionAsync(async () => {
      await db.execAsync(migration);
    });
    version += 1;
    // PRAGMA does not accept bound parameters; `version` is a trusted integer.
    await db.execAsync(`PRAGMA user_version = ${version}`);
  }
}
