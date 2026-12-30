import type { AppDatabase } from './database'
import { validateMigrations, type Migration } from './migrations'

/** The database was written by a newer app version than this build knows. */
export class DatabaseVersionTooNewError extends Error {
  readonly databaseVersion: number
  readonly latestSupportedVersion: number

  constructor(databaseVersion: number, latestSupportedVersion: number) {
    super(
      `Database schema version ${databaseVersion} is newer than this app supports ` +
        `(${latestSupportedVersion}). Update the app to open this database.`
    )
    this.name = 'DatabaseVersionTooNewError'
    this.databaseVersion = databaseVersion
    this.latestSupportedVersion = latestSupportedVersion
  }
}

export function currentVersion(db: AppDatabase): number {
  return db.pragma('user_version', { simple: true }) as number
}

export function latestVersion(migrations: readonly Migration[]): number {
  return migrations.reduce((latest, migration) => Math.max(latest, migration.version), 0)
}

/**
 * Applies every migration newer than the database's `user_version`. Each
 * migration runs in an IMMEDIATE transaction together with its `user_version`
 * bump, so the schema change and its version stamp commit or roll back as one
 * (PRAGMA user_version is transactional in SQLite).
 */
export function runMigrations(db: AppDatabase, migrations: readonly Migration[]): number {
  validateMigrations(migrations)

  const latest = latestVersion(migrations)
  const databaseVersion = currentVersion(db)
  if (databaseVersion > latest) {
    throw new DatabaseVersionTooNewError(databaseVersion, latest)
  }

  const ordered = [...migrations].sort((a, b) => a.version - b.version)
  let applied = 0

  for (const migration of ordered) {
    if (migration.version <= currentVersion(db)) {
      continue
    }

    const apply = db.transaction(() => {
      db.exec(migration.sql)
      db.pragma(`user_version = ${migration.version}`)
    })

    try {
      apply.immediate()
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error)
      throw new Error(`Migration ${migration.name} (v${migration.version}) failed: ${detail}`, {
        cause: error
      })
    }
    applied += 1
  }

  const violations = db.pragma('foreign_key_check') as unknown[]
  if (violations.length > 0) {
    throw new Error(`Foreign key check failed after migrations (${violations.length} violation(s))`)
  }

  return applied
}
