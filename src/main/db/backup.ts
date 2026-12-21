import { existsSync, mkdirSync, readdirSync, rmSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { openDatabase, type AppDatabase } from './database'
import type { DatabasePaths } from './paths'

export const PRE_MIGRATION_BACKUP_LIMIT = 5
const BACKUP_PREFIX = 'app-'
const BACKUP_SUFFIX = '.db'

/** ISO timestamp safe for Windows filenames (no colons or dots). */
export function backupTimestamp(date: Date = new Date()): string {
  return date.toISOString().replace(/[:.]/g, '-')
}

/**
 * True only if the file opens as a database and passes `quick_check`.
 * A zero-byte file is a valid empty database to SQLite and returns true.
 */
export function verifyDatabaseFile(filePath: string): boolean {
  let db: AppDatabase | undefined
  try {
    db = openDatabase(filePath)
    const rows = db.pragma('quick_check') as Array<{ quick_check: string }>
    return rows.length === 1 && rows[0]?.quick_check === 'ok'
  } catch {
    return false
  } finally {
    try {
      db?.close()
    } catch {
      // Verification result already decided.
    }
  }
}

/**
 * Creates a verified snapshot of the live database using SQLite's Online
 * Backup API (via better-sqlite3), which — unlike copying the .db file — is
 * safe while WAL mode is active. The destination name is unique and
 * Windows-safe; the backup is deleted again if verification fails.
 */
export async function createPreMigrationBackup(
  db: AppDatabase,
  paths: DatabasePaths,
  fromVersion: number
): Promise<string> {
  mkdirSync(paths.preMigrationBackupDir, { recursive: true })

  const stamp = backupTimestamp()
  let destination = join(
    paths.preMigrationBackupDir,
    `${BACKUP_PREFIX}v${fromVersion}-${stamp}${BACKUP_SUFFIX}`
  )
  for (let counter = 2; existsSync(destination); counter += 1) {
    destination = join(
      paths.preMigrationBackupDir,
      `${BACKUP_PREFIX}v${fromVersion}-${stamp}-${counter}${BACKUP_SUFFIX}`
    )
  }

  await db.backup(destination)

  if (!verifyDatabaseFile(destination)) {
    try {
      rmSync(destination, { force: true })
    } catch {
      // Best effort; the error below is the useful signal.
    }
    throw new Error(`Backup verification failed for ${destination}`)
  }

  prunePreMigrationBackups(paths)
  return destination
}

/** Pre-migration backup files, newest first (by modification time). */
export function listPreMigrationBackups(paths: DatabasePaths): string[] {
  if (!existsSync(paths.preMigrationBackupDir)) {
    return []
  }

  return readdirSync(paths.preMigrationBackupDir)
    .filter((name) => name.startsWith(BACKUP_PREFIX) && name.endsWith(BACKUP_SUFFIX))
    .map((name) => join(paths.preMigrationBackupDir, name))
    .sort((a, b) => {
      const byMtime = statSync(b).mtimeMs - statSync(a).mtimeMs
      return byMtime !== 0 ? byMtime : b.localeCompare(a)
    })
}

/** Deletes all but the newest `keep` pre-migration backups. Returns the count removed. */
export function prunePreMigrationBackups(
  paths: DatabasePaths,
  keep: number = PRE_MIGRATION_BACKUP_LIMIT
): number {
  let removed = 0
  for (const stale of listPreMigrationBackups(paths).slice(keep)) {
    try {
      rmSync(stale, { force: true })
      removed += 1
    } catch {
      // A locked stale backup is retried next launch; never block startup on it.
    }
  }
  return removed
}

/** Newest pre-migration backup that still passes verification, if any. */
export function findLatestVerifiedBackup(paths: DatabasePaths): string | undefined {
  return listPreMigrationBackups(paths).find((candidate) => verifyDatabaseFile(candidate))
}
