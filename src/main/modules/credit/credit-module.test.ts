import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { CREDIT_FIELD_MESSAGES, type CreateCreditInput } from '@shared/credit'
import { openDatabase, type AppDatabase } from '../../db/database'
import { runMigrations } from '../../db/migrate'
import { migrations } from '../../db/migrations'
import { CreditModuleError } from './credit-input'
import { createCreditModule, type CreditModule } from './credit-module'

function addCompany(db: AppDatabase, name: string): number {
  const result = db.prepare('INSERT INTO companies (name) VALUES (?)').run(name)
  return Number(result.lastInsertRowid)
}

function creditInput(patch: Partial<CreateCreditInput> = {}): CreateCreditInput {
  return {
    companyId: 1,
    creditDate: '2026-12-15',
    amountPaise: '1250050',
    mode: 'bank',
    referenceNumber: 'NEFT-88231',
    notes: 'Received at office.',
    ...patch
  }
}

function countCredits(db: AppDatabase): number {
  const row = db.prepare('SELECT COUNT(*) AS total FROM credits').get() as { total: number }
  return row.total
}

function moduleError(run: () => unknown): CreditModuleError {
  try {
    run()
  } catch (error) {
    if (error instanceof CreditModuleError) {
      return error
    }
    throw error
  }
  throw new Error('Expected a CreditModuleError')
}

function readStoredRow(db: AppDatabase, id: number) {
  return db
    .prepare(
      `SELECT company_id, credit_date, amount_paise, mode, reference_number, notes, created_at
       FROM credits WHERE id = ?`
    )
    .get(id) as {
    company_id: number
    credit_date: string
    amount_paise: string
    mode: string
    reference_number: string | null
    notes: string | null
    created_at: string
  }
}

describe('credit module', () => {
  let db: AppDatabase
  let credits: CreditModule

  beforeEach(() => {
    db = openDatabase(':memory:')
    runMigrations(db, migrations)
    addCompany(db, 'Northwind Packaging')
    addCompany(db, 'Acme Packers')
    credits = createCreditModule(db)
  })

  afterEach(() => {
    db.close()
  })

  it('creates a credit, reads it back and stores canonical paise text', () => {
    const created = credits.create(
      creditInput({ referenceNumber: '  NEFT-88231  ', notes: '  Received at office.  ' })
    )

    expect(created).toMatchObject({
      companyId: 1,
      companyName: 'Northwind Packaging',
      creditDate: '2026-12-15',
      amountPaise: '1250050',
      mode: 'bank',
      referenceNumber: 'NEFT-88231',
      notes: 'Received at office.'
    })
    expect(created.id).toBeGreaterThan(0)
    expect(created.createdAt).toEqual(expect.any(String))
    expect(credits.get(created.id)).toEqual(created)
    expect(readStoredRow(db, created.id)).toMatchObject({
      company_id: 1,
      credit_date: '2026-12-15',
      amount_paise: '1250050',
      mode: 'bank',
      reference_number: 'NEFT-88231',
      notes: 'Received at office.'
    })
  })

  it('stores blank or omitted optional text as null', () => {
    const blank = credits.create(creditInput({ referenceNumber: '   ', notes: '   ' }))
    expect(blank.referenceNumber).toBeNull()
    expect(blank.notes).toBeNull()

    const omitted = credits.create({
      companyId: 1,
      creditDate: '2026-12-15',
      amountPaise: '500',
      mode: 'cash'
    })
    expect(omitted.referenceNumber).toBeNull()
    expect(omitted.notes).toBeNull()
    expect(readStoredRow(db, omitted.id)).toMatchObject({
      reference_number: null,
      notes: null
    })
  })

  it('keeps an 18-digit paise amount exact without numeric conversion', () => {
    const amountPaise = '999999999999999999'
    const created = credits.create(creditInput({ amountPaise }))

    expect(created.amountPaise).toBe(amountPaise)
    expect(readStoredRow(db, created.id).amount_paise).toBe(amountPaise)
    expect(credits.get(created.id).amountPaise).toBe(amountPaise)
  })

  it('rejects invalid fields with field-aware errors before touching the database', () => {
    const error = moduleError(() =>
      credits.create({
        companyId: 0,
        creditDate: '2026-02-30',
        amountPaise: '12.50',
        mode: 'cheque',
        referenceNumber: 42,
        notes: 7
      })
    )

    expect(error.code).toBe('INVALID_INPUT')
    expect(error.message).toBe('Check the highlighted fields.')
    expect(error.toApiError().fieldErrors).toEqual({
      companyId: CREDIT_FIELD_MESSAGES.companyId,
      creditDate: CREDIT_FIELD_MESSAGES.creditDate,
      amount: CREDIT_FIELD_MESSAGES.amount,
      mode: CREDIT_FIELD_MESSAGES.mode,
      referenceNumber: 'Reference number must be text.',
      notes: 'Notes must be text.'
    })
    expect(countCredits(db)).toBe(0)

    for (const amountPaise of ['0', '0100', '100.50', '-100', '', '1'.repeat(19)]) {
      expect(moduleError(() => credits.create(creditInput({ amountPaise }))).toApiError()).toEqual({
        code: 'INVALID_INPUT',
        message: 'Check the highlighted fields.',
        fieldErrors: { amount: CREDIT_FIELD_MESSAGES.amount }
      })
    }
    expect(countCredits(db)).toBe(0)
  })

  it('enforces shared optional text limits and accepts the boundary', () => {
    const long = moduleError(() =>
      credits.create(creditInput({ referenceNumber: 'x'.repeat(121), notes: 'x'.repeat(2001) }))
    )
    expect(long.toApiError().fieldErrors).toEqual({
      referenceNumber: CREDIT_FIELD_MESSAGES.referenceNumber,
      notes: CREDIT_FIELD_MESSAGES.notes
    })

    const boundary = credits.create(
      creditInput({ referenceNumber: 'x'.repeat(120), notes: 'x'.repeat(2000) })
    )
    expect(boundary.referenceNumber).toHaveLength(120)
    expect(boundary.notes).toHaveLength(2000)
  })

  it('rejects unexpected keys, the legacy amount field and malformed requests', () => {
    const extraKey = moduleError(() => credits.create({ ...creditInput(), amount: 12500.5 }))
    expect(extraKey.toApiError()).toEqual({
      code: 'INVALID_INPUT',
      message: 'The credit request contains unexpected fields.'
    })

    const created = credits.create(creditInput())
    const updateExtraKey = moduleError(() =>
      credits.update({ id: created.id, ...creditInput(), snapshot: 'x' })
    )
    expect(updateExtraKey.code).toBe('INVALID_INPUT')

    for (const badId of [0, -1, 1.5, '1', null]) {
      expect(moduleError(() => credits.get(badId)).message).toBe('The credit id is invalid.')
    }
    expect(moduleError(() => credits.create(null)).message).toBe('The credit details are missing.')
    expect(moduleError(() => credits.update({ ...creditInput() })).message).toBe(
      'The credit id is invalid.'
    )
    expect(moduleError(() => credits.create({ ...creditInput(), companyId: -1 })).code).toBe(
      'INVALID_INPUT'
    )
    expect(countCredits(db)).toBe(1)
  })

  it('checks company existence on create and update', () => {
    const createMissing = moduleError(() => credits.create(creditInput({ companyId: 999 })))
    expect(createMissing.toApiError()).toEqual({
      code: 'COMPANY_NOT_FOUND',
      message: 'The selected company no longer exists.',
      fieldErrors: { companyId: 'Select an existing company.' }
    })
    expect(countCredits(db)).toBe(0)

    const created = credits.create(creditInput())
    const updateMissing = moduleError(() =>
      credits.update({ id: created.id, ...creditInput({ companyId: 999 }) })
    )
    expect(updateMissing.code).toBe('COMPANY_NOT_FOUND')
    expect(readStoredRow(db, created.id).company_id).toBe(1)
  })

  it('reports NOT_FOUND for missing records on get, update and delete', () => {
    const input = creditInput()
    expect(moduleError(() => credits.get(999)).code).toBe('NOT_FOUND')
    expect(moduleError(() => credits.update({ id: 999, ...input })).code).toBe('NOT_FOUND')
    expect(moduleError(() => credits.delete(999)).code).toBe('NOT_FOUND')
  })

  it('updates fields while preserving creation time, and treats an identical update as a no-op', () => {
    const created = credits.create(creditInput())

    const unchanged = credits.update({ id: created.id, ...creditInput() })
    expect(unchanged).toEqual(created)

    db.prepare("UPDATE credits SET created_at = '2026-01-01 00:00:00' WHERE id = ?").run(created.id)
    const updated = credits.update({
      id: created.id,
      companyId: 2,
      creditDate: '2026-12-20',
      amountPaise: '500',
      mode: 'cash',
      referenceNumber: '  CASH-9  ',
      notes: '  Counter receipt  '
    })

    expect(updated).toMatchObject({
      id: created.id,
      companyId: 2,
      companyName: 'Acme Packers',
      creditDate: '2026-12-20',
      amountPaise: '500',
      mode: 'cash',
      referenceNumber: 'CASH-9',
      notes: 'Counter receipt',
      createdAt: '2026-01-01 00:00:00'
    })
    expect(readStoredRow(db, created.id)).toMatchObject({
      company_id: 2,
      credit_date: '2026-12-20',
      amount_paise: '500',
      mode: 'cash',
      reference_number: 'CASH-9',
      notes: 'Counter receipt',
      created_at: '2026-01-01 00:00:00'
    })

    const cleared = credits.update({
      id: created.id,
      companyId: 2,
      creditDate: '2026-12-20',
      amountPaise: '500',
      mode: 'cash',
      referenceNumber: '   ',
      notes: null
    })
    expect(cleared.referenceNumber).toBeNull()
    expect(cleared.notes).toBeNull()
    expect(readStoredRow(db, created.id)).toMatchObject({
      reference_number: null,
      notes: null
    })
  })

  it('lists newest business date first with company filter, search and paging', () => {
    const oldest = credits.create(
      creditInput({
        companyId: 1,
        creditDate: '2026-11-01',
        referenceNumber: 'RTGS-100'
      })
    )
    const firstOnDate = credits.create(
      creditInput({
        companyId: 1,
        creditDate: '2026-12-15',
        referenceNumber: 'NEFT-88231'
      })
    )
    const earlierDate = credits.create(
      creditInput({
        companyId: 2,
        creditDate: '2026-12-10',
        amountPaise: '250000',
        mode: 'cash',
        referenceNumber: null
      })
    )
    const secondOnDate = credits.create(
      creditInput({
        companyId: 2,
        creditDate: '2026-12-15',
        amountPaise: '50000',
        mode: 'cash',
        referenceNumber: 'CASH-204'
      })
    )

    const all = credits.list({})
    expect(all.total).toBe(4)
    expect(all.items.map((item) => item.id)).toEqual([
      secondOnDate.id,
      firstOnDate.id,
      earlierDate.id,
      oldest.id
    ])
    expect(all).toMatchObject({ limit: 25, offset: 0 })

    const acme = credits.list({ companyId: 2 })
    expect(acme.items.map((item) => item.id)).toEqual([secondOnDate.id, earlierDate.id])
    expect(acme.total).toBe(2)

    const byCompanyName = credits.list({ search: '  NORTHWIND  ' })
    expect(byCompanyName.items.map((item) => item.id)).toEqual([firstOnDate.id, oldest.id])
    expect(byCompanyName.total).toBe(2)

    const byReference = credits.list({ search: '  cash-204  ' })
    expect(byReference.items.map((item) => item.id)).toEqual([secondOnDate.id])
    expect(byReference.total).toBe(1)

    const filteredSearch = credits.list({ companyId: 2, search: 'acme' })
    expect(filteredSearch.items.map((item) => item.id)).toEqual([secondOnDate.id, earlierDate.id])
    expect(credits.list({ companyId: 1, search: 'cash-204' }).total).toBe(0)

    const page = credits.list({ limit: 2, offset: 1 })
    expect(page).toMatchObject({ total: 4, limit: 2, offset: 1 })
    expect(page.items.map((item) => item.id)).toEqual([firstOnDate.id, earlierDate.id])

    const beyond = credits.list({ limit: 2, offset: 10 })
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
      { mode: 'bank' },
      { unexpected: true }
    ]) {
      expect(moduleError(() => credits.list(query)).code).toBe('INVALID_INPUT')
    }
  })

  it('deletes a credit and keeps the company protected while another credit exists', () => {
    const first = credits.create(creditInput({ referenceNumber: 'NEFT-1' }))
    const second = credits.create(creditInput({ referenceNumber: 'NEFT-2' }))

    expect(credits.delete(first.id)).toEqual({ id: first.id })
    expect(moduleError(() => credits.get(first.id)).code).toBe('NOT_FOUND')
    expect(countCredits(db)).toBe(1)

    expect(() => db.prepare('DELETE FROM companies WHERE id = ?').run(1)).toThrow(
      /FOREIGN KEY constraint failed/
    )

    credits.delete(second.id)
    expect(countCredits(db)).toBe(0)
    expect(() => db.prepare('DELETE FROM companies WHERE id = ?').run(1)).not.toThrow()
  })
})
