import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { openDatabase, type AppDatabase } from './database'

describe('openDatabase', () => {
  let dir: string
  let db: AppDatabase | undefined

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'electron-app-db-open-'))
  })

  afterEach(() => {
    db?.close()
    db = undefined
    rmSync(dir, { recursive: true, force: true })
  })

  it('applies and verifies every pragma on a file database', () => {
    db = openDatabase(join(dir, 'app.db'))

    expect(db.pragma('journal_mode', { simple: true })).toBe('wal')
    expect(db.pragma('synchronous', { simple: true })).toBe(2)
    expect(db.pragma('foreign_keys', { simple: true })).toBe(1)
    expect(db.pragma('busy_timeout', { simple: true })).toBe(5000)
    expect(db.pragma('trusted_schema', { simple: true })).toBe(0)
    expect(db.pragma('wal_autocheckpoint', { simple: true })).toBe(1000)
  })

  it('honours a custom busy timeout', () => {
    db = openDatabase(join(dir, 'app.db'), { busyTimeoutMs: 1234 })

    expect(db.pragma('busy_timeout', { simple: true })).toBe(1234)
  })

  it('rejects an invalid busy timeout', () => {
    expect(() => openDatabase(join(dir, 'app.db'), { busyTimeoutMs: -1 })).toThrow(/busyTimeoutMs/)
  })

  it('still enforces the per-connection pragmas for in-memory databases', () => {
    db = openDatabase(':memory:')

    expect(db.pragma('journal_mode', { simple: true })).toBe('memory')
    expect(db.pragma('foreign_keys', { simple: true })).toBe(1)
    expect(db.pragma('trusted_schema', { simple: true })).toBe(0)
  })

  it('enforces foreign keys', () => {
    db = openDatabase(join(dir, 'app.db'))
    db.exec('CREATE TABLE parent (id INTEGER PRIMARY KEY)')
    db.exec(
      'CREATE TABLE child (id INTEGER PRIMARY KEY, parent_id INTEGER NOT NULL REFERENCES parent(id))'
    )

    expect(() => db?.prepare('INSERT INTO child (parent_id) VALUES (42)').run()).toThrowError(
      expect.objectContaining({ code: 'SQLITE_CONSTRAINT_FOREIGNKEY' })
    )
  })

  it('rejects a file that is not a database', () => {
    const garbage = join(dir, 'garbage.db')
    writeFileSync(garbage, 'this is not a sqlite database')

    expect(() => openDatabase(garbage)).toThrow()
  })
})
