import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { openDatabase, type AppDatabase } from './database'
import { currentVersion, DatabaseVersionTooNewError, runMigrations } from './migrate'
import { migrations, validateMigrations, type Migration } from './migrations'

function migration(version: number, sql: string): Migration {
  return { version, name: `${String(version).padStart(3, '0')}-test.sql`, sql }
}

describe('runMigrations', () => {
  let db: AppDatabase

  beforeEach(() => {
    db = openDatabase(':memory:')
  })

  afterEach(() => {
    db.close()
  })

  it('applies pending migrations in order and stamps user_version', () => {
    const applied = runMigrations(db, [
      migration(1, 'CREATE TABLE one (id INTEGER PRIMARY KEY)'),
      migration(2, 'CREATE TABLE two (id INTEGER PRIMARY KEY)')
    ])

    expect(applied).toBe(2)
    expect(currentVersion(db)).toBe(2)
  })

  it('is idempotent: a second run applies nothing and keeps data', () => {
    const list = [migration(1, 'CREATE TABLE one (id INTEGER PRIMARY KEY, label TEXT)')]
    runMigrations(db, list)
    db.prepare('INSERT INTO one (label) VALUES (?)').run('keep me')

    expect(runMigrations(db, list)).toBe(0)
    expect(db.prepare('SELECT label FROM one').get()).toEqual({ label: 'keep me' })
  })

  it('rolls back a failed migration including its user_version bump', () => {
    runMigrations(db, [migration(1, 'CREATE TABLE one (id INTEGER PRIMARY KEY)')])

    expect(() =>
      runMigrations(db, [
        migration(1, 'CREATE TABLE one (id INTEGER PRIMARY KEY)'),
        migration(
          2,
          'CREATE TABLE two (id INTEGER PRIMARY KEY); INSERT INTO missing_table VALUES (1)'
        )
      ])
    ).toThrow(/Migration 002-test\.sql \(v2\) failed/)

    expect(currentVersion(db)).toBe(1)
    const tables = db
      .prepare("SELECT name FROM sqlite_schema WHERE type = 'table'")
      .all() as Array<{ name: string }>
    expect(tables.map((row) => row.name)).toEqual(['one'])
  })

  it('refuses a database newer than the app supports', () => {
    db.pragma('user_version = 99')

    expect(() =>
      runMigrations(db, [migration(1, 'CREATE TABLE one (id INTEGER PRIMARY KEY)')])
    ).toThrow(DatabaseVersionTooNewError)
  })

  it('fails when foreign keys are violated by a migration', () => {
    db.pragma('foreign_keys = OFF')
    db.exec('CREATE TABLE parent (id INTEGER PRIMARY KEY)')
    db.exec('CREATE TABLE child (id INTEGER PRIMARY KEY, parent_id INTEGER REFERENCES parent(id))')
    db.exec('INSERT INTO child (parent_id) VALUES (7)')
    db.pragma('foreign_keys = ON')

    expect(() => runMigrations(db, [migration(1, 'CREATE TABLE extra (id INTEGER)')])).toThrow(
      /Foreign key check failed/
    )
  })
})

describe('validateMigrations', () => {
  it('rejects a version gap', () => {
    expect(() => validateMigrations([migration(2, 'SELECT 1')])).toThrow(/contiguous/)
  })

  it('rejects duplicate versions', () => {
    expect(() => validateMigrations([migration(1, 'SELECT 1'), migration(1, 'SELECT 2')])).toThrow(
      /Duplicate migration version 1/
    )
  })

  it('rejects non-positive versions', () => {
    expect(() => validateMigrations([migration(0, 'SELECT 1')])).toThrow(/invalid version/)
  })
})

describe('shipped migrations', () => {
  it('start at version 1 with the business baseline and stay contiguous', () => {
    expect(migrations).toHaveLength(2)
    expect(migrations[0]).toMatchObject({ version: 1, name: '001-create-business-schema.sql' })
    expect(migrations[1]).toMatchObject({ version: 2, name: '002-credits-amount-paise.sql' })
  })
})
