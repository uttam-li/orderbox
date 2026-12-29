import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { openDatabase, type AppDatabase } from './database'
import { runMigrations } from './migrate'
import { migrations } from './migrations'

interface StockRow {
  kind: string
  document_id: number
}

function insertCompany(db: AppDatabase, name: string): number {
  const result = db.prepare('INSERT INTO companies (name) VALUES (?)').run(name)
  return Number(result.lastInsertRowid)
}

function insertModel(db: AppDatabase, companyId: number, modelName: string): number {
  const result = db
    .prepare(
      `INSERT INTO models (
         company_id, model_name, length_mm, width_mm, height_mm, flap_mm,
         top_paper, flute_paper, bottom_paper, ply, ups,
         paper_rate_paise, liner_rate_paise, box_rate_paise
       ) VALUES (?, ?, 100, 80, 60, 30, 1.5, 1.2, 1.5, 3, 4, '5000', '4500', '12000')`
    )
    .run(companyId, modelName)
  return Number(result.lastInsertRowid)
}

describe('business schema (migration 001)', () => {
  let db: AppDatabase

  beforeEach(() => {
    db = openDatabase(':memory:')
    runMigrations(db, migrations)
  })

  afterEach(() => {
    db.close()
  })

  it('stores normalized company and model names via generated columns', () => {
    const companyId = insertCompany(db, '  Acme Packers  ')
    const modelId = insertModel(db, companyId, '  Big Box  ')

    const company = db
      .prepare('SELECT name_normalized FROM companies WHERE id = ?')
      .get(companyId) as {
      name_normalized: string
    }
    const model = db
      .prepare('SELECT model_name_normalized FROM models WHERE id = ?')
      .get(modelId) as { model_name_normalized: string }

    expect(company.name_normalized).toBe('acme packers')
    expect(model.model_name_normalized).toBe('big box')
  })

  it('rejects a duplicate company name ignoring case and surrounding spaces', () => {
    insertCompany(db, 'Acme Packers')

    expect(() => insertCompany(db, '  ACME packers ')).toThrowError(
      expect.objectContaining({ code: 'SQLITE_CONSTRAINT_UNIQUE' })
    )
  })

  it('rejects a model for a missing company (foreign key)', () => {
    expect(() => insertModel(db, 999, 'Orphan')).toThrowError(
      expect.objectContaining({ code: 'SQLITE_CONSTRAINT_FOREIGNKEY' })
    )
  })

  it('cascades company deletion to models and opening balance, but restricts while credits exist', () => {
    const companyId = insertCompany(db, 'Cascade Co')
    insertModel(db, companyId, 'Box A')
    const credit = db
      .prepare(
        "INSERT INTO credits (company_id, credit_date, amount_paise, mode) VALUES (?, '2026-01-01', '25050', 'bank')"
      )
      .run(companyId)
    db.prepare(
      "INSERT INTO company_opening_balances (company_id, amount_paise, direction) VALUES (?, '100000', 'advance')"
    ).run(companyId)

    expect(() => db.prepare('DELETE FROM companies WHERE id = ?').run(companyId)).toThrowError(
      /FOREIGN KEY constraint failed/
    )

    db.prepare('DELETE FROM credits WHERE id = ?').run(credit.lastInsertRowid)
    db.prepare('DELETE FROM companies WHERE id = ?').run(companyId)

    const count = (table: string): number =>
      (db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get() as { n: number }).n
    expect(count('models')).toBe(0)
    expect(count('credits')).toBe(0)
    expect(count('company_opening_balances')).toBe(0)
  })

  it('restricts deleting a company or model that has purchase orders', () => {
    const companyId = insertCompany(db, 'Order Co')
    const otherCompanyId = insertCompany(db, 'Other Co')
    const modelId = insertModel(db, companyId, 'Box B')
    db.prepare(
      `INSERT INTO purchase_orders (po_number, po_date, company_id, model_id, box_order, snapshot_json)
       VALUES (1, '2026-01-02', ?, ?, 50, '{}')`
    ).run(otherCompanyId, modelId)

    // Deleting the company cascades to its models, where the purchase order's
    // RESTRICT rule then blocks the delete (reported as a trigger constraint).
    expect(() => db.prepare('DELETE FROM companies WHERE id = ?').run(companyId)).toThrowError(
      /FOREIGN KEY constraint failed/
    )
    expect(() => db.prepare('DELETE FROM models WHERE id = ?').run(modelId)).toThrowError(
      /FOREIGN KEY constraint failed/
    )
  })

  it('tracks purchase orders and challans in stock_document_order via triggers', () => {
    const companyId = insertCompany(db, 'Stock Co')
    const modelId = insertModel(db, companyId, 'Box C')
    const po = db
      .prepare(
        `INSERT INTO purchase_orders (po_number, po_date, company_id, model_id, box_order, snapshot_json)
         VALUES (10, '2026-01-03', ?, ?, 10, '{}')`
      )
      .run(companyId, modelId)
    const challan = db
      .prepare(
        "INSERT INTO challans (challan_number, challan_date, company_id) VALUES (20, '2026-01-04', ?)"
      )
      .run(companyId)

    const inserted = db
      .prepare('SELECT kind, document_id FROM stock_document_order ORDER BY sequence')
      .all() as StockRow[]
    expect(inserted).toEqual([
      { kind: 'po', document_id: Number(po.lastInsertRowid) },
      { kind: 'challan', document_id: Number(challan.lastInsertRowid) }
    ])

    db.prepare('DELETE FROM purchase_orders WHERE id = ?').run(po.lastInsertRowid)
    db.prepare('DELETE FROM challans WHERE id = ?').run(challan.lastInsertRowid)

    expect(db.prepare('SELECT COUNT(*) AS n FROM stock_document_order').get()).toEqual({ n: 0 })
  })

  it('rejects a non-numeric opening balance amount', () => {
    const companyId = insertCompany(db, 'Balance Co')

    expect(() =>
      db
        .prepare(
          "INSERT INTO company_opening_balances (company_id, amount_paise, direction) VALUES (?, '10x00', 'owed')"
        )
        .run(companyId)
    ).toThrowError(expect.objectContaining({ code: 'SQLITE_CONSTRAINT_CHECK' }))
  })

  it('round-trips settings rows', () => {
    db.prepare('INSERT INTO settings (key, value) VALUES (?, ?)').run('theme', 'dark')

    expect(db.prepare('SELECT value FROM settings WHERE key = ?').get('theme')).toEqual({
      value: 'dark'
    })
  })
})
