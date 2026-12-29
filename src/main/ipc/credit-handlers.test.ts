import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CREDIT_FIELD_MESSAGES, type CreateCreditInput } from '@shared/credit'
import { openDatabase, type AppDatabase } from '../db/database'
import { runMigrations } from '../db/migrate'
import { migrations } from '../db/migrations'
import { createCreditModule, type CreditModule } from '../modules/credit/credit-module'
import { createCreditHandlers } from './credit-handlers'

const CREDIT: CreateCreditInput = {
  companyId: 1,
  creditDate: '2026-12-15',
  amountPaise: '1250050',
  mode: 'bank',
  referenceNumber: 'NEFT-88231',
  notes: 'Received at office.'
}

describe('credit IPC handlers', () => {
  let db: AppDatabase
  let handlers: ReturnType<typeof createCreditHandlers>

  beforeEach(() => {
    db = openDatabase(':memory:')
    runMigrations(db, migrations)
    db.prepare("INSERT INTO companies (name) VALUES ('Northwind Packaging')").run()
    db.prepare("INSERT INTO companies (name) VALUES ('Acme Packers')").run()
    handlers = createCreditHandlers(createCreditModule(db), { error: vi.fn() })
  })

  afterEach(() => {
    db.close()
  })

  it('returns success data for each operation', () => {
    const created = handlers.create(CREDIT)
    expect(created.ok).toBe(true)
    if (!created.ok) throw new Error('expected create success')

    expect(handlers.get(created.data.id)).toEqual({ ok: true, data: created.data })
    expect(handlers.list({})).toMatchObject({
      ok: true,
      data: {
        total: 1,
        items: [{ id: created.data.id, companyName: 'Northwind Packaging', amountPaise: '1250050' }]
      }
    })

    const updated = handlers.update({
      ...CREDIT,
      id: created.data.id,
      amountPaise: '250000',
      mode: 'cash',
      referenceNumber: null,
      notes: null
    })
    expect(updated).toMatchObject({
      ok: true,
      data: {
        id: created.data.id,
        amountPaise: '250000',
        mode: 'cash',
        referenceNumber: null,
        notes: null
      }
    })

    expect(handlers.delete(created.data.id)).toEqual({
      ok: true,
      data: { id: created.data.id }
    })
    expect(handlers.get(created.data.id)).toMatchObject({
      ok: false,
      error: { code: 'NOT_FOUND' }
    })
  })

  it('returns field-aware validation errors instead of throwing', () => {
    expect(
      handlers.create({
        ...CREDIT,
        companyId: 0,
        creditDate: '2026-02-30',
        amountPaise: '12.50',
        mode: 'cheque'
      })
    ).toEqual({
      ok: false,
      error: {
        code: 'INVALID_INPUT',
        message: 'Check the highlighted fields.',
        fieldErrors: {
          companyId: CREDIT_FIELD_MESSAGES.companyId,
          creditDate: CREDIT_FIELD_MESSAGES.creditDate,
          amount: CREDIT_FIELD_MESSAGES.amount,
          mode: CREDIT_FIELD_MESSAGES.mode
        }
      }
    })

    expect(handlers.create({ ...CREDIT, amount: 12500.5 })).toMatchObject({
      ok: false,
      error: { code: 'INVALID_INPUT', message: 'The credit request contains unexpected fields.' }
    })
  })

  it('maps missing targets to stable codes', () => {
    const created = handlers.create(CREDIT)
    if (!created.ok) throw new Error('expected create success')

    expect(handlers.get(999)).toMatchObject({ ok: false, error: { code: 'NOT_FOUND' } })
    expect(handlers.create({ ...CREDIT, companyId: 999 })).toMatchObject({
      ok: false,
      error: {
        code: 'COMPANY_NOT_FOUND',
        fieldErrors: { companyId: 'Select an existing company.' }
      }
    })
  })

  it('hides unexpected errors and logs them in Main', () => {
    const logger = { error: vi.fn() }
    const failure = new Error('SQLITE secret detail and path')
    const broken: CreditModule = {
      list() {
        throw failure
      },
      get() {
        throw failure
      },
      create() {
        throw failure
      },
      update() {
        throw failure
      },
      delete() {
        throw failure
      }
    }
    const result = createCreditHandlers(broken, logger).create({})

    expect(result).toEqual({
      ok: false,
      error: {
        code: 'INTERNAL',
        message: 'The credit request could not be completed. Try again.'
      }
    })
    expect(logger.error).toHaveBeenCalledWith('[credit] create failed', failure)
    expect(JSON.stringify(result)).not.toContain('SQLITE secret')
  })
})
