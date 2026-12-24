import { copyFileSync, existsSync, mkdirSync, renameSync, rmSync, statSync } from 'node:fs'
import { basename, join } from 'node:path'
import {
  backupTimestamp,
  createPreMigrationBackup,
  findLatestVerifiedBackup,
  verifyDatabaseFile
} from './backup'
import { openDatabase, type AppDatabase } from './database'
import { currentVersion, DatabaseVersionTooNewError, latestVersion, runMigrations } from './migrate'
import type { Migration } from './migrations'
import { CORRUPT_DIRECTORY_PREFIX, resolveDatabasePaths, type DatabasePaths } from './paths'

export interface InitializedDatabase {
  db: AppDatabase
  paths: DatabasePaths
  recoveredFromCorruption: boolean
  restoredBackupFile: string | undefined
  preMigrationBackupFile: string | undefined
  close: () => void
}

/**
 * Brings the on-disk database to a usable state for a fresh or existing user:
 *
 * 1. Creates the data/backup directories (SQLite cannot create parents itself).
 * 2. If the existing file is corrupt or unreadable, quarantines it intact
 *    (database + WAL sidecars) and restores the newest verified backup, or
 *    starts fresh when no backup exists. User data is never silently deleted.
 * 3. Backs up a healthy older database before migrating it; aborts instead of
 *    migrating unprotected if that backup fails.
 * 4. Applies pending migrations and re-checks integrity.
 *
 * A database newer than this build supports is rejected untouched — that is a
 * downgrade, not corruption, and quarantining it would hide the real problem.
 */
export async function initializeDatabase(
  userDataDir: string,
  migrations: readonly Migration[]
): Promise<InitializedDatabase> {
  const paths = resolveDatabasePaths(userDataDir)
  const supportedVersion = latestVersion(migrations)
  mkdirSync(paths.dataDir, { recursive: true })
  mkdirSync(paths.preMigrationBackupDir, { recursive: true })

  const fileExistedBefore = hasNonEmptyFile(paths.databaseFile)
  let shouldBackupBeforeMigration = fileExistedBefore
  let recoveredFromCorruption = false
  let restoredBackupFile: string | undefined

  if (fileExistedBefore && !verifyDatabaseFile(paths.databaseFile)) {
    quarantineDatabaseFiles(paths)
    recoveredFromCorruption = true
    shouldBackupBeforeMigration = false

    const backup = findLatestVerifiedBackup(paths, supportedVersion)
    if (backup) {
      copyFileSync(backup, paths.databaseFile)
      if (verifyDatabaseFile(paths.databaseFile)) {
        restoredBackupFile = backup
        shouldBackupBeforeMigration = true
      } else {
        rmSync(paths.databaseFile, { force: true })
      }
    }
  }

  let db: AppDatabase
  try {
    db = openDatabase(paths.databaseFile)
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error)
    throw new Error(`Could not open the database at ${paths.databaseFile}: ${detail}`, {
      cause: error
    })
  }

  let closed = false
  const close = (): void => {
    if (closed) {
      return
    }
    closed = true
    try {
      // Fold the WAL back into the main file so the database is a single
      // self-contained file when the app exits (safe to copy for support).
      db.pragma('wal_checkpoint(TRUNCATE)')
    } catch {
      // Best effort only; closing the last connection checkpoints anyway.
    }
    db.close()
  }

  try {
    const databaseVersion = currentVersion(db)

    if (databaseVersion > supportedVersion) {
      throw new DatabaseVersionTooNewError(databaseVersion, supportedVersion)
    }

    let preMigrationBackupFile: string | undefined
    if (databaseVersion < supportedVersion && shouldBackupBeforeMigration) {
      try {
        preMigrationBackupFile = await createPreMigrationBackup(db, paths, databaseVersion)
      } catch (error) {
        const detail = error instanceof Error ? error.message : String(error)
        throw new Error(
          `Backing up the database before migration failed; migration aborted: ${detail}`,
          { cause: error }
        )
      }
    }

    runMigrations(db, migrations)

    const rows = db.pragma('quick_check') as Array<{ quick_check: string }>
    if (rows.length !== 1 || rows[0]?.quick_check !== 'ok') {
      throw new Error('Database integrity check failed after migrations')
    }

    return {
      db,
      paths,
      recoveredFromCorruption,
      restoredBackupFile,
      preMigrationBackupFile,
      close
    }
  } catch (error) {
    try {
      close()
    } catch {
      // Preserve the original failure.
    }
    throw error
  }
}

function hasNonEmptyFile(filePath: string): boolean {
  try {
    return statSync(filePath).size > 0
  } catch {
    return false
  }
}

/**
 * Moves the database and any WAL/journal sidecars into a timestamped
 * quarantine folder, intact, for later inspection or manual recovery.
 */
function quarantineDatabaseFiles(paths: DatabasePaths): void {
  const stamp = backupTimestamp()
  let quarantineDir = join(paths.backupDir, `${CORRUPT_DIRECTORY_PREFIX}${stamp}`)
  for (let counter = 2; existsSync(quarantineDir); counter += 1) {
    quarantineDir = join(paths.backupDir, `${CORRUPT_DIRECTORY_PREFIX}${stamp}-${counter}`)
  }
  mkdirSync(quarantineDir, { recursive: true })

  for (const suffix of ['', '-wal', '-shm', '-journal']) {
    const source = `${paths.databaseFile}${suffix}`
    if (existsSync(source)) {
      renameSync(source, join(quarantineDir, basename(source)))
    }
  }
}
