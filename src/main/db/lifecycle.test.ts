import {
  existsSync,
  mkdtempSync,
  readdirSync,
  rmSync,
  statSync,
  utimesSync,
  writeFileSync
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { listPreMigrationBackups, verifyDatabaseFile } from './backup'
import { openDatabase } from './database'
import { initializeDatabase, type InitializedDatabase } from './lifecycle'
import { currentVersion, DatabaseVersionTooNewError } from './migrate'
import { migrations, type Migration } from './migrations'

const customV1: Migration = {
  version: 1,
  name: '001-custom.sql',
  sql: 'CREATE TABLE custom (id INTEGER PRIMARY KEY, label TEXT NOT NULL)'
}
const customV2: Migration = {
  version: 2,
  name: '002-custom-extra.sql',
  sql: 'CREATE TABLE custom_extra (id INTEGER PRIMARY KEY)'
}

describe('initializeDatabase', () => {
  let tempRoot: string
  let userDataDir: string
  let initialized: InitializedDatabase | undefined

  beforeEach(() => {
    tempRoot = mkdtempSync(join(tmpdir(), 'electron-app-db-life-'))
    userDataDir = join(tempRoot, 'userData')
  })

  afterEach(() => {
    initialized?.close()
    initialized = undefined
    rmSync(tempRoot, { recursive: true, force: true })
  })

  it('creates the database in a fresh nested directory and applies migrations', async () => {
    initialized = await initializeDatabase(userDataDir, migrations)

    expect(existsSync(initialized.paths.databaseFile)).toBe(true)
    expect(currentVersion(initialized.db)).toBe(migrations.length)
    const tables = initialized.db
      .prepare("SELECT name FROM sqlite_schema WHERE type = 'table'")
      .all() as Array<{ name: string }>
    expect(tables.map((row) => row.name)).toContain('companies')
    expect(initialized.recoveredFromCorruption).toBe(false)
    // A fresh install has nothing to back up before its first migration.
    expect(listPreMigrationBackups(initialized.paths)).toEqual([])
  })

  it('preserves data across reopen and folds the WAL away on close', async () => {
    initialized = await initializeDatabase(userDataDir, migrations)
    initialized.db.prepare('INSERT INTO settings (key, value) VALUES (?, ?)').run('k', 'v')
    const databaseFile = initialized.paths.databaseFile
    initialized.close()
    initialized = undefined

    const walFile = `${databaseFile}-wal`
    expect(!existsSync(walFile) || statSync(walFile).size === 0).toBe(true)

    initialized = await initializeDatabase(userDataDir, migrations)
    expect(initialized.db.prepare("SELECT value FROM settings WHERE key = 'k'").get()).toEqual({
      value: 'v'
    })
    // Already at the latest version: no migration, hence no new backup.
    expect(listPreMigrationBackups(initialized.paths)).toEqual([])
  })

  it('backs up a healthy older database before migrating it', async () => {
    initialized = await initializeDatabase(userDataDir, [customV1])
    initialized.db.prepare('INSERT INTO custom (label) VALUES (?)').run('precious')
    const paths = initialized.paths
    initialized.close()
    initialized = undefined

    initialized = await initializeDatabase(userDataDir, [customV1, customV2])

    expect(currentVersion(initialized.db)).toBe(2)
    const backups = listPreMigrationBackups(paths)
    expect(backups).toHaveLength(1)
    expect(verifyDatabaseFile(backups[0] as string)).toBe(true)

    const backupDb = openDatabase(backups[0] as string)
    try {
      expect(backupDb.prepare('SELECT label FROM custom').get()).toEqual({ label: 'precious' })
    } finally {
      backupDb.close()
    }
  })

  it('quarantines a corrupt database and starts fresh when no backup exists', async () => {
    initialized = await initializeDatabase(userDataDir, migrations)
    initialized.db.prepare('INSERT INTO settings (key, value) VALUES (?, ?)').run('k', 'v')
    const paths = initialized.paths
    initialized.close()
    initialized = undefined

    writeFileSync(paths.databaseFile, 'garbage not a database')

    initialized = await initializeDatabase(userDataDir, migrations)

    expect(initialized.recoveredFromCorruption).toBe(true)
    expect(initialized.restoredBackupFile).toBeUndefined()
    expect(currentVersion(initialized.db)).toBe(migrations.length)
    expect(initialized.db.prepare('SELECT COUNT(*) AS n FROM settings').get()).toEqual({ n: 0 })
    expect(listPreMigrationBackups(initialized.paths)).toEqual([])

    const quarantineDirs = readdirSync(paths.backupDir).filter((name) =>
      name.startsWith('corrupt-')
    )
    expect(quarantineDirs).toHaveLength(1)
    const quarantined = join(paths.backupDir, quarantineDirs[0] as string, 'app.db')
    expect(existsSync(quarantined)).toBe(true)
  })

  it('restores the latest verified backup after corruption', async () => {
    initialized = await initializeDatabase(userDataDir, [customV1])
    initialized.db.prepare('INSERT INTO custom (label) VALUES (?)').run('restore me')
    const paths = initialized.paths
    initialized.close()
    initialized = undefined

    // Upgrading creates the pre-migration backup used for recovery below.
    initialized = await initializeDatabase(userDataDir, [customV1, customV2])
    initialized.close()
    initialized = undefined

    writeFileSync(paths.databaseFile, 'garbage not a database')

    initialized = await initializeDatabase(userDataDir, [customV1, customV2])

    expect(initialized.recoveredFromCorruption).toBe(true)
    expect(initialized.restoredBackupFile).toBeDefined()
    expect(initialized.db.prepare('SELECT label FROM custom').get()).toEqual({
      label: 'restore me'
    })
    expect(currentVersion(initialized.db)).toBe(2)
  })

  it('skips empty and zero-byte newer backups and restores an older valid backup', async () => {
    initialized = await initializeDatabase(userDataDir, [customV1])
    initialized.db.prepare('INSERT INTO custom (label) VALUES (?)').run('precious')
    const paths = initialized.paths
    initialized.close()
    initialized = undefined

    initialized = await initializeDatabase(userDataDir, [customV1, customV2])
    initialized.close()
    initialized = undefined

    const validBackup = listPreMigrationBackups(paths)[0] as string
    const emptyValid = join(paths.preMigrationBackupDir, 'app-v1-empty-valid.db')
    const emptyZero = join(paths.preMigrationBackupDir, 'app-v1-empty-zero.db')

    const emptyDb = openDatabase(emptyValid)
    emptyDb.close()
    writeFileSync(emptyZero, '')
    expect(statSync(emptyValid).size).toBeGreaterThan(0)
    expect(verifyDatabaseFile(emptyValid)).toBe(true)
    expect(verifyDatabaseFile(emptyZero)).toBe(false)

    const oldest = new Date(Date.now() - 60_000)
    const middle = new Date(Date.now() - 30_000)
    const newest = new Date()
    utimesSync(validBackup, oldest, oldest)
    utimesSync(emptyValid, middle, middle)
    utimesSync(emptyZero, newest, newest)

    writeFileSync(paths.databaseFile, 'garbage not a database')

    initialized = await initializeDatabase(userDataDir, [customV1, customV2])

    expect(initialized.recoveredFromCorruption).toBe(true)
    expect(initialized.restoredBackupFile).toBe(validBackup)
    expect(initialized.db.prepare('SELECT label FROM custom').get()).toEqual({
      label: 'precious'
    })
  })

  it('rejects a database from a newer app version without touching it', async () => {
    initialized = await initializeDatabase(userDataDir, [customV1])
    const paths = initialized.paths
    initialized.close()
    initialized = undefined

    const raw = openDatabase(paths.databaseFile)
    raw.pragma('user_version = 99')
    raw.close()

    await expect(initializeDatabase(userDataDir, [customV1])).rejects.toThrow(
      DatabaseVersionTooNewError
    )

    const surviving = openDatabase(paths.databaseFile)
    try {
      expect(currentVersion(surviving)).toBe(99)
    } finally {
      surviving.close()
    }
    expect(readdirSync(paths.backupDir).filter((name) => name.startsWith('corrupt-'))).toEqual([])
  })

  it('close() is idempotent', async () => {
    initialized = await initializeDatabase(userDataDir, migrations)

    expect(() => {
      initialized?.close()
      initialized?.close()
    }).not.toThrow()
    initialized = undefined
  })
})
