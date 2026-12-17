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
  // 2: the expiration date becomes optional (only the name is required).
  // SQLite can't drop NOT NULL in place, so the table is rebuilt.
  `
  CREATE TABLE drugs_new (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    expiration_date TEXT,
    quantity INTEGER NOT NULL DEFAULT 0 CHECK (quantity >= 0),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
  INSERT INTO drugs_new (id, name, description, expiration_date, quantity, created_at, updated_at)
    SELECT id, name, description, expiration_date, quantity, created_at, updated_at FROM drugs;
  DROP TABLE drugs;
  ALTER TABLE drugs_new RENAME TO drugs;
  CREATE INDEX idx_drugs_expiration ON drugs (expiration_date);
  `,
  // 3: user-defined categories. A drug can be in any number of them.
  `
  CREATE TABLE categories (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL COLLATE NOCASE UNIQUE,
    created_at TEXT NOT NULL
  );
  CREATE TABLE drug_categories (
    drug_id TEXT NOT NULL REFERENCES drugs (id) ON DELETE CASCADE,
    category_id TEXT NOT NULL REFERENCES categories (id) ON DELETE CASCADE,
    PRIMARY KEY (drug_id, category_id)
  );
  CREATE INDEX idx_drug_categories_category ON drug_categories (category_id);
  `,
];

export async function migrateDatabase(db: SQLiteDatabase): Promise<void> {
  // Foreign keys stay off while migrating: rebuilding `drugs` would otherwise cascade-delete
  // every photo row. They are switched on once the schema is current.
  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = OFF;');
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
  await db.execAsync('PRAGMA foreign_keys = ON;');
}
