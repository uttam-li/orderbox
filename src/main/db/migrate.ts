import type { AppDatabase } from './database'
import type { Migration } from './migrations'

export function currentVersion(db: AppDatabase): number {
  const row = db.prepare('PRAGMA user_version').get() as { user_version?: number } | undefined
  return Number(row?.user_version ?? 0)
}

/**
 * Applies every migration newer than the database's `user_version`, each in its
 * own transaction. Returns how many migrations ran.
 */
export function runMigrations(db: AppDatabase, migrations: Migration[]): number {
  let applied = 0

  for (const migration of migrations) {
    if (migration.version <= currentVersion(db)) {
      continue
    }

    db.exec('BEGIN')
    try {
      db.exec(migration.sql)
      db.exec(`PRAGMA user_version = ${migration.version}`)
      db.exec('COMMIT')
    } catch (error) {
      db.exec('ROLLBACK')
      throw error
    }
    applied += 1
  }

  return applied
}
