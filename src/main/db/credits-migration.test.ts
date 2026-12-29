import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { openDatabase, type AppDatabase } from './database'
import { currentVersion, runMigrations } from './migrate'
import { migrations } from './migrations'

interface CreditRow {
  id: number
  company_id: number
  credit_date: string
  amount_paise: string
  mode: string
  notes: string | null
  reference_number: string | null
  created_at: string
}

const baseline = migrations[0]!

function addCompany(db: AppDatabase): number {
  const result = db.prepare("INSERT INTO companies (name) VALUES ('Northwind Packaging')").run()
  return Number(result.lastInsertRowid)
}

describe('migration 002: credits in paise with restricted company deletion', () => {
  let db: AppDatabase
  let companyId: number

  beforeEach(() => {
    db = openDatabase(':memory:')
    runMigrations(db, [baseline])
    companyId = addCompany(db)
  })

  afterEach(() => {
    db.close()
  })

  it('converts existing rupee amounts to canonical paise and keeps row identity', () => {
    const insert = db.prepare(
      `INSERT INTO credits
         (company_id, credit_date, amount, mode, notes, reference_number, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
    insert.run(
      companyId,
      '2026-12-15',
      250.5,
      'bank',
      'Part payment',
      'NEFT-1',
      '2026-01-01 00:00:00'
    )
    insert.run(companyId, '2026-12-16', 12500.5, 'cash', null, null, '2026-01-02 00:00:00')
    insert.run(companyId, '2026-12-17', 0.01, 'bank', null, 'NEFT-3', '2026-01-03 00:00:00')

    expect(runMigrations(db, migrations)).toBe(1)
    expect(currentVersion(db)).toBe(2)

    const columns = db.prepare('PRAGMA table_info(credits)').all() as { name: string }[]
    expect(columns.map((column) => column.name)).not.toContain('amount')
    expect(columns.map((column) => column.name)).toContain('amount_paise')

    const rows = db
      .prepare(
        `SELECT id, company_id, credit_date, amount_paise, mode, notes, reference_number, created_at
         FROM credits ORDER BY id`
      )
      .all() as CreditRow[]
    expect(rows).toEqual([
      {
        id: 1,
        company_id: companyId,
        credit_date: '2026-12-15',
        amount_paise: '25050',
        mode: 'bank',
        notes: 'Part payment',
        reference_number: 'NEFT-1',
        created_at: '2026-01-01 00:00:00'
      },
      {
        id: 2,
        company_id: companyId,
        credit_date: '2026-12-16',
        amount_paise: '1250050',
        mode: 'cash',
        notes: null,
        reference_number: null,
        created_at: '2026-01-02 00:00:00'
      },
      {
        id: 3,
        company_id: companyId,
        credit_date: '2026-12-17',
        amount_paise: '1',
        mode: 'bank',
        notes: null,
        reference_number: 'NEFT-3',
        created_at: '2026-01-03 00:00:00'
      }
    ])

    const next = db
      .prepare(
        `INSERT INTO credits (company_id, credit_date, amount_paise, mode)
         VALUES (?, '2026-12-18', '500', 'bank')`
      )
      .run(companyId)
    expect(Number(next.lastInsertRowid)).toBe(4)
  })

  it('replaces cascade deletion of credits with restrict', () => {
    db.prepare(
      `INSERT INTO credits (company_id, credit_date, amount, mode)
       VALUES (?, '2026-12-15', 250.5, 'bank')`
    ).run(companyId)

    runMigrations(db, migrations)

    const foreignKeys = db.prepare('PRAGMA foreign_key_list(credits)').all() as {
      table: string
      on_delete: string
    }[]
    expect(foreignKeys).toContainEqual(
      expect.objectContaining({ table: 'companies', on_delete: 'RESTRICT' })
    )
    expect(() => db.prepare('DELETE FROM companies WHERE id = ?').run(companyId)).toThrow(
      /FOREIGN KEY constraint failed/
    )
    expect(db.prepare('SELECT COUNT(*) AS total FROM credits').get()).toEqual({ total: 1 })
  })

  it('rolls the whole migration back when a legacy amount cannot become paise', () => {
    db.prepare(
      `INSERT INTO credits (company_id, credit_date, amount, mode)
       VALUES (?, '2026-12-15', 0.001, 'bank')`
    ).run(companyId)

    expect(() => runMigrations(db, migrations)).toThrow(
      /Migration 002-credits-amount-paise\.sql \(v2\) failed/
    )

    expect(currentVersion(db)).toBe(1)
    const columns = db.prepare('PRAGMA table_info(credits)').all() as { name: string }[]
    expect(columns.map((column) => column.name)).toContain('amount')
    expect(columns.map((column) => column.name)).not.toContain('amount_paise')
    expect(db.prepare('SELECT amount FROM credits').get()).toEqual({ amount: 0.001 })
  })

  it('rejects non-canonical paise text at the schema boundary', () => {
    runMigrations(db, migrations)
    const insert = db.prepare(
      `INSERT INTO credits (company_id, credit_date, amount_paise, mode)
       VALUES (?, '2026-12-15', ?, 'bank')`
    )

    for (const invalid of ['0', '0100', '100.50', '-100', '']) {
      expect(() => insert.run(companyId, invalid)).toThrowError(
        expect.objectContaining({ code: 'SQLITE_CONSTRAINT_CHECK' })
      )
    }
    expect(() => insert.run(companyId, '100')).not.toThrow()
  })
})
