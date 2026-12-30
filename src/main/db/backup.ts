import { existsSync, mkdirSync, readdirSync, rmSync, statSync } from 'node:fs'
import { join } from 'node:path'
import Database from 'better-sqlite3'
import type { AppDatabase } from './database'
import type { DatabasePaths } from './paths'

export const PRE_MIGRATION_BACKUP_LIMIT = 5
const BACKUP_PREFIX = 'app-'
const BACKUP_SUFFIX = '.db'

/** ISO timestamp safe for Windows filenames (no colons or dots). */
export function backupTimestamp(date: Date = new Date()): string {
  return date.toISOString().replace(/[:.]/g, '-')
}

interface DatabaseFileInfo {
  version: number
}

/**
 * Opens an existing database read-write without applying startup PRAGMAs, so
 * verification never creates a missing file or switches the candidate's
 * journal mode. Zero-byte and non-file paths are rejected before SQLite can
 * treat them as an empty database.
 */
function inspectDatabaseFile(filePath: string): DatabaseFileInfo | undefined {
  try {
    const stats = statSync(filePath)
    if (!stats.isFile() || stats.size === 0) {
      return undefined
    }
  } catch {
    return undefined
  }

  let db: AppDatabase | undefined
  try {
    db = new Database(filePath, { fileMustExist: true })
    const rows = db.pragma('quick_check') as Array<{ quick_check: string }>
    if (rows.length !== 1 || rows[0]?.quick_check !== 'ok') {
      return undefined
    }
    const version = db.pragma('user_version', { simple: true })
    if (typeof version !== 'number' || !Number.isInteger(version) || version < 0) {
      return undefined
    }
    return { version }
  } catch {
    return undefined
  } finally {
    try {
      db?.close()
    } catch {
      // Verification result already decided.
    }
  }
}

/**
 * True only if the file exists, is a non-empty database and passes
 * `quick_check`. Zero-byte files are never treated as valid databases.
 */
export function verifyDatabaseFile(filePath: string): boolean {
  return inspectDatabaseFile(filePath) !== undefined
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

/**
 * Newest pre-migration backup that passes verification and is usable by this
 * build: it must already contain a migrated schema (version >= 1) and must not
 * come from a newer app version than `supportedVersion`. Empty databases and
 * newer-version backups are skipped so an older recoverable backup can win.
 */
export function findLatestVerifiedBackup(
  paths: DatabasePaths,
  supportedVersion: number
): string | undefined {
  for (const candidate of listPreMigrationBackups(paths)) {
    const info = inspectDatabaseFile(candidate)
    if (!info) {
      continue
    }
    if (info.version < 1 || info.version > supportedVersion) {
      continue
    }
    return candidate
  }
  return undefined
}
