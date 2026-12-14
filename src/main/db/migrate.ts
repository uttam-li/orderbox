import type { AppDatabase } from './database'
import type { Migration } from './migrations'

export function currentVersion(db: AppDatabase): number {
  return db.pragma('user_version', { simple: true }) as number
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

    const apply = db.transaction(() => {
      db.exec(migration.sql)
      db.pragma(`user_version = ${migration.version}`)
    })
    apply()
    applied += 1
  }

  return applied
}
