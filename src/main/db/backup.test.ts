import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  rmSync,
  utimesSync,
  writeFileSync
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createPreMigrationBackup, prunePreMigrationBackups, verifyDatabaseFile } from './backup'
import { openDatabase, type AppDatabase } from './database'
import { runMigrations } from './migrate'
import { migrations } from './migrations'
import { resolveDatabasePaths, type DatabasePaths } from './paths'

describe('pre-migration backups', () => {
  let userDataDir: string
  let paths: DatabasePaths
  let db: AppDatabase | undefined

  beforeEach(() => {
    userDataDir = mkdtempSync(join(tmpdir(), 'electron-app-db-backup-'))
    paths = resolveDatabasePaths(userDataDir)
    db = openDatabase(join(userDataDir, 'live.db'))
    runMigrations(db, migrations)
    db.prepare('INSERT INTO settings (key, value) VALUES (?, ?)').run('sentinel', 'yes')
  })

  afterEach(() => {
    db?.close()
    db = undefined
    rmSync(userDataDir, { recursive: true, force: true })
  })

  it('creates a verified backup containing the live data', async () => {
    const backupFile = await createPreMigrationBackup(db as AppDatabase, paths, 1)

    expect(existsSync(backupFile)).toBe(true)
    expect(backupFile.startsWith(paths.preMigrationBackupDir)).toBe(true)
    expect(verifyDatabaseFile(backupFile)).toBe(true)

    const backupDb = openDatabase(backupFile)
    try {
      expect(backupDb.prepare("SELECT value FROM settings WHERE key = 'sentinel'").get()).toEqual({
        value: 'yes'
      })
    } finally {
      backupDb.close()
    }
  })

  it('never overwrites an existing backup file', async () => {
    const first = await createPreMigrationBackup(db as AppDatabase, paths, 1)
    const second = await createPreMigrationBackup(db as AppDatabase, paths, 1)

    expect(second).not.toBe(first)
    expect(existsSync(first)).toBe(true)
    expect(existsSync(second)).toBe(true)
  })

  it('prunes all but the newest backups', () => {
    mkdirSync(paths.preMigrationBackupDir, { recursive: true })

    const files: string[] = []
    for (let index = 0; index < 7; index += 1) {
      const file = join(paths.preMigrationBackupDir, `app-v1-2026-01-0${index + 1}.db`)
      writeFileSync(file, 'backup-bytes')
      const when = new Date(Date.UTC(2026, 0, index + 1, 12, 0, 0))
      utimesSync(file, when, when)
      files.push(file)
    }

    const removed = prunePreMigrationBackups(paths, 5)

    expect(removed).toBe(2)
    const remaining = readdirSync(paths.preMigrationBackupDir)
    expect(remaining).toHaveLength(5)
    expect(existsSync(files[0] as string)).toBe(false)
    expect(existsSync(files[6] as string)).toBe(true)
  })

  it('reports a garbage file as unverified', () => {
    const garbage = join(userDataDir, 'garbage.db')
    writeFileSync(garbage, 'not a database at all')

    expect(verifyDatabaseFile(garbage)).toBe(false)
  })

  it('rejects zero-byte and missing files without creating them', () => {
    const empty = join(userDataDir, 'empty.db')
    const missing = join(userDataDir, 'missing.db')
    writeFileSync(empty, '')

    expect(verifyDatabaseFile(empty)).toBe(false)
    expect(verifyDatabaseFile(missing)).toBe(false)
    expect(existsSync(missing)).toBe(false)
  })
})
