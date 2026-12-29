import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  CHALLAN_FIELD_MESSAGES,
  type ChallanDetail,
  type CreateChallanInput
} from '@shared/challan'
import { openDatabase, type AppDatabase } from '../../db/database'
import { runMigrations } from '../../db/migrate'
import { migrations } from '../../db/migrations'
import { ChallanModuleError } from './challan-input'
import { createChallanModule, type ChallanModule } from './challan-module'

function addCompany(db: AppDatabase, name: string): number {
  const result = db.prepare('INSERT INTO companies (name) VALUES (?)').run(name)
  return Number(result.lastInsertRowid)
}

function challanInput(patch: Partial<CreateChallanInput> = {}): CreateChallanInput {
  return {
    challanNumber: 2045,
    challanDate: '2026-12-15',
    companyId: 1,
    notes: 'Deliver to gate 2 before noon.',
    ...patch
  }
}

function countChallans(db: AppDatabase): number {
  const row = db.prepare('SELECT COUNT(*) AS total FROM challans').get() as { total: number }
  return row.total
}

function countStockRows(db: AppDatabase, challanId?: number): number {
  const row =
    challanId === undefined
      ? (db
          .prepare("SELECT COUNT(*) AS total FROM stock_document_order WHERE kind = 'challan'")
          .get() as { total: number })
      : (db
          .prepare(
            "SELECT COUNT(*) AS total FROM stock_document_order WHERE kind = 'challan' AND document_id = ?"
          )
          .get(challanId) as { total: number })
  return row.total
}

function moduleError(run: () => unknown): ChallanModuleError {
  try {
    run()
  } catch (error) {
    if (error instanceof ChallanModuleError) {
      return error
    }
    throw error
  }
  throw new Error('Expected a ChallanModuleError')
}

function readStoredRow(db: AppDatabase, id: number) {
  return db
    .prepare(
      'SELECT snapshot_json, pdf_path, created_at, challan_number, challan_date, company_id, notes FROM challans WHERE id = ?'
    )
    .get(id) as {
    snapshot_json: string
    pdf_path: string | null
    created_at: string
    challan_number: number
    challan_date: string
    company_id: number
    notes: string | null
  }
}

describe('challan module', () => {
  let db: AppDatabase
  let challans: ChallanModule

  beforeEach(() => {
    db = openDatabase(':memory:')
    runMigrations(db, migrations)
    addCompany(db, 'Northwind Packaging')
    addCompany(db, 'Acme Packers')
    challans = createChallanModule(db)
  })

  afterEach(() => {
    db.close()
  })

  it('creates a challan, reads it back and records its stock order row', () => {
    const created = challans.create(challanInput())

    expect(created).toMatchObject({
      challanNumber: 2045,
      challanDate: '2026-12-15',
      companyId: 1,
      companyName: 'Northwind Packaging',
      notes: 'Deliver to gate 2 before noon.',
      pdfPath: null
    })
    expect(created.id).toBeGreaterThan(0)
    expect(created.createdAt).toEqual(expect.any(String))
    expect(challans.get(created.id)).toEqual(created)
    expect(readStoredRow(db, created.id)).toMatchObject({
      snapshot_json: '{}',
      pdf_path: null
    })
    expect(countStockRows(db)).toBe(1)
    expect(countStockRows(db, created.id)).toBe(1)
  })

  it('trims notes and stores blank or omitted notes as null', () => {
    const trimmed = challans.create(challanInput({ challanNumber: 2046, notes: '  Gate 2  ' }))
    expect(trimmed.notes).toBe('Gate 2')

    const blank = challans.create(challanInput({ challanNumber: 2047, notes: '   ' }))
    expect(blank.notes).toBeNull()

    const omitted = challans.create({
      challanNumber: 2048,
      challanDate: '2026-12-15',
      companyId: 1
    })
    expect(omitted.notes).toBeNull()
  })

  it('rejects invalid fields with field-aware errors before touching the database', () => {
    const error = moduleError(() =>
      challans.create({
        challanNumber: 0,
        challanDate: '2026-02-30',
        companyId: 0,
        notes: 42
      })
    )

    expect(error.code).toBe('INVALID_INPUT')
    expect(error.message).toBe('Check the highlighted fields.')
    expect(error.toApiError().fieldErrors).toEqual({
      challanNumber: CHALLAN_FIELD_MESSAGES.challanNumber,
      challanDate: CHALLAN_FIELD_MESSAGES.challanDate,
      companyId: CHALLAN_FIELD_MESSAGES.companyId,
      notes: 'Notes must be text.'
    })
    expect(countChallans(db)).toBe(0)

    const longNotes = moduleError(() => challans.create(challanInput({ notes: 'x'.repeat(2001) })))
    expect(longNotes.toApiError().fieldErrors).toEqual({
      notes: CHALLAN_FIELD_MESSAGES.notes
    })
    expect(challans.create(challanInput({ notes: 'x'.repeat(2000) })).notes).toHaveLength(2000)
  })

  it('rejects unexpected keys and malformed requests', () => {
    const extraKey = moduleError(() => challans.create({ ...challanInput(), extra: true }))
    expect(extraKey.toApiError()).toEqual({
      code: 'INVALID_INPUT',
      message: 'The challan request contains unexpected fields.'
    })

    const updateExtraKey = moduleError(() =>
      challans.update({ id: 1, ...challanInput(), snapshot: 'x' })
    )
    expect(updateExtraKey.code).toBe('INVALID_INPUT')

    for (const badId of [0, -1, 1.5, '1', null]) {
      expect(moduleError(() => challans.get(badId)).message).toBe('The challan id is invalid.')
    }

    expect(moduleError(() => challans.create({ ...challanInput(), challanNumber: 1.5 })).code).toBe(
      'INVALID_INPUT'
    )
  })

  it('maps duplicate challan numbers on create and update to a field error', () => {
    const first = challans.create(challanInput({ challanNumber: 2045 }))
    const second = challans.create(challanInput({ challanNumber: 2046 }))

    const duplicateOnCreate = moduleError(() => challans.create(challanInput()))
    expect(duplicateOnCreate.code).toBe('CHALLAN_NUMBER_TAKEN')
    expect(duplicateOnCreate.toApiError()).toEqual({
      code: 'CHALLAN_NUMBER_TAKEN',
      message: 'A challan with this number already exists.',
      fieldErrors: { challanNumber: 'A challan with this number already exists.' }
    })
    expect(countChallans(db)).toBe(2)

    const duplicateOnUpdate = moduleError(() =>
      challans.update({ id: second.id, ...challanInput({ challanNumber: 2045 }) })
    )
    expect(duplicateOnUpdate.code).toBe('CHALLAN_NUMBER_TAKEN')
    expect(readStoredRow(db, second.id).challan_number).toBe(2046)

    const sameNumber = challans.update({
      id: first.id,
      ...challanInput({ challanNumber: 2045, challanDate: '2026-12-16' })
    })
    expect(sameNumber.challanNumber).toBe(2045)
    expect(sameNumber.challanDate).toBe('2026-12-16')
  })

  it('checks company existence on create and update', () => {
    const createMissing = moduleError(() => challans.create(challanInput({ companyId: 999 })))
    expect(createMissing.toApiError()).toEqual({
      code: 'COMPANY_NOT_FOUND',
      message: 'The selected company no longer exists.',
      fieldErrors: { companyId: 'Select an existing company.' }
    })

    const created = challans.create(challanInput())
    const updateMissing = moduleError(() =>
      challans.update({ id: created.id, ...challanInput({ companyId: 999 }) })
    )
    expect(updateMissing.code).toBe('COMPANY_NOT_FOUND')
    expect(readStoredRow(db, created.id).company_id).toBe(1)
  })

  it('reports NOT_FOUND for missing records on get, update and delete', () => {
    const input = challanInput()
    expect(moduleError(() => challans.get(999)).code).toBe('NOT_FOUND')
    expect(moduleError(() => challans.update({ id: 999, ...input })).code).toBe('NOT_FOUND')
    expect(moduleError(() => challans.delete(999)).code).toBe('NOT_FOUND')
  })

  it('updates metadata while preserving snapshot, pdf path and creation time', () => {
    const created = challans.create(challanInput())
    db.prepare(
      `UPDATE challans
       SET snapshot_json = '{"sentinel":true}', pdf_path = 'C:/challans/2045.pdf', created_at = '2026-01-01 00:00:00'
       WHERE id = ?`
    ).run(created.id)

    const updated = challans.update({
      id: created.id,
      challanNumber: 3000,
      challanDate: '2026-12-20',
      companyId: 2,
      notes: '  Hand to Acme store  '
    })

    expect(updated).toMatchObject({
      id: created.id,
      challanNumber: 3000,
      challanDate: '2026-12-20',
      companyId: 2,
      companyName: 'Acme Packers',
      notes: 'Hand to Acme store'
    })
    const stored = readStoredRow(db, created.id)
    expect(stored).toMatchObject({
      challan_number: 3000,
      challan_date: '2026-12-20',
      company_id: 2,
      notes: 'Hand to Acme store',
      snapshot_json: '{"sentinel":true}',
      pdf_path: 'C:/challans/2045.pdf',
      created_at: '2026-01-01 00:00:00'
    })
    expect(countStockRows(db, created.id)).toBe(1)
  })

  it('returns the existing challan unchanged when an update is a no-op', () => {
    const created = challans.create(challanInput())
    const unchanged = challans.update({ id: created.id, ...challanInput() })

    expect(unchanged).toEqual(created)
  })

  it('lists newest business date first with company filter, search and paging', () => {
    const oldest = challans.create(
      challanInput({ challanNumber: 1999, challanDate: '2026-11-01', companyId: 1 })
    )
    const firstOnDate = challans.create(
      challanInput({ challanNumber: 2045, challanDate: '2026-12-15', companyId: 1 })
    )
    const earlierDate = challans.create(
      challanInput({ challanNumber: 2046, challanDate: '2026-12-10', companyId: 2 })
    )
    const secondOnDate = challans.create(
      challanInput({ challanNumber: 2047, challanDate: '2026-12-15', companyId: 2 })
    )

    const all = challans.list({})
    expect(all.total).toBe(4)
    expect(all.items.map((item) => item.id)).toEqual([
      secondOnDate.id,
      firstOnDate.id,
      earlierDate.id,
      oldest.id
    ])
    expect(all).toMatchObject({ limit: 25, offset: 0 })

    const acme = challans.list({ companyId: 2 })
    expect(acme.items.map((item) => item.id)).toEqual([secondOnDate.id, earlierDate.id])
    expect(acme.total).toBe(2)

    const byCompanyName = challans.list({ search: '  NORTHWIND  ' })
    expect(byCompanyName.items.map((item) => item.id)).toEqual([firstOnDate.id, oldest.id])
    expect(byCompanyName.total).toBe(2)

    const byNumber = challans.list({ search: '2046' })
    expect(byNumber.items.map((item) => item.id)).toEqual([earlierDate.id])
    expect(byNumber.total).toBe(1)

    const filteredSearch = challans.list({ companyId: 2, search: 'acme' })
    expect(filteredSearch.items.map((item) => item.id)).toEqual([secondOnDate.id, earlierDate.id])

    const page = challans.list({ limit: 2, offset: 1 })
    expect(page).toMatchObject({ total: 4, limit: 2, offset: 1 })
    expect(page.items.map((item) => item.id)).toEqual([firstOnDate.id, earlierDate.id])

    const beyond = challans.list({ limit: 2, offset: 10 })
    expect(beyond).toMatchObject({ items: [], total: 4, limit: 2, offset: 10 })
  })

  it('rejects invalid list queries', () => {
    for (const query of [
      { companyId: 0 },
      { companyId: '1' },
      { search: 5 },
      { search: 'x'.repeat(121) },
      { limit: 0 },
      { limit: 101 },
      { offset: -1 },
      { offset: 1.5 },
      { unexpected: true }
    ]) {
      expect(moduleError(() => challans.list(query)).code).toBe('INVALID_INPUT')
    }
  })

  it('deletes the challan and its stock order row', () => {
    const first = challans.create(challanInput({ challanNumber: 2045 }))
    const second = challans.create(challanInput({ challanNumber: 2046 }))

    expect(challans.delete(first.id)).toEqual({ id: first.id })
    expect(() => challans.get(first.id)).toThrow(ChallanModuleError)
    expect(countChallans(db)).toBe(1)
    expect(countStockRows(db)).toBe(1)
    expect(countStockRows(db, first.id)).toBe(0)
    expect(countStockRows(db, second.id)).toBe(1)

    const rows = db
      .prepare("SELECT document_id FROM stock_document_order WHERE kind = 'challan'")
      .all() as { document_id: number }[]
    expect(rows.map((row) => row.document_id)).toEqual([second.id])
  })

  it('keeps the company protected by the foreign key while a challan exists', () => {
    const created: ChallanDetail = challans.create(challanInput())

    expect(() => db.prepare('DELETE FROM companies WHERE id = ?').run(1)).toThrow(
      /FOREIGN KEY constraint failed/
    )

    challans.delete(created.id)
    expect(() => db.prepare('DELETE FROM companies WHERE id = ?').run(1)).not.toThrow()
  })
})
