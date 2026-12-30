import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CHALLAN_FIELD_MESSAGES, type CreateChallanInput } from '@shared/challan'
import { openDatabase, type AppDatabase } from '../db/database'
import { runMigrations } from '../db/migrate'
import { migrations } from '../db/migrations'
import { createChallanModule, type ChallanModule } from '../modules/challan/challan-module'
import { createChallanHandlers } from './challan-handlers'

const CHALLAN: CreateChallanInput = {
  challanNumber: 2045,
  challanDate: '2026-12-15',
  companyId: 1,
  notes: 'Deliver to gate 2 before noon.'
}

describe('challan IPC handlers', () => {
  let db: AppDatabase
  let handlers: ReturnType<typeof createChallanHandlers>

  beforeEach(() => {
    db = openDatabase(':memory:')
    runMigrations(db, migrations)
    db.prepare("INSERT INTO companies (name) VALUES ('Northwind Packaging')").run()
    db.prepare("INSERT INTO companies (name) VALUES ('Acme Packers')").run()
    handlers = createChallanHandlers(createChallanModule(db), { error: vi.fn() })
  })

  afterEach(() => {
    db.close()
  })

  it('returns success data for each operation', () => {
    const created = handlers.create(CHALLAN)
    expect(created.ok).toBe(true)
    if (!created.ok) throw new Error('expected create success')

    expect(handlers.get(created.data.id)).toEqual({ ok: true, data: created.data })
    expect(handlers.list({})).toMatchObject({
      ok: true,
      data: { total: 1, items: [{ id: created.data.id, challanNumber: 2045 }] }
    })

    const updated = handlers.update({
      ...CHALLAN,
      id: created.data.id,
      challanNumber: 3000,
      notes: null
    })
    expect(updated).toMatchObject({
      ok: true,
      data: { id: created.data.id, challanNumber: 3000, notes: null }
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
        ...CHALLAN,
        challanNumber: 0,
        challanDate: '2026-02-30',
        companyId: -1
      })
    ).toEqual({
      ok: false,
      error: {
        code: 'INVALID_INPUT',
        message: 'Check the highlighted fields.',
        fieldErrors: {
          challanNumber: CHALLAN_FIELD_MESSAGES.challanNumber,
          challanDate: CHALLAN_FIELD_MESSAGES.challanDate,
          companyId: CHALLAN_FIELD_MESSAGES.companyId
        }
      }
    })
  })

  it('maps duplicates and missing targets to stable codes', () => {
    const created = handlers.create(CHALLAN)
    if (!created.ok) throw new Error('expected create success')

    expect(handlers.create({ ...CHALLAN, challanDate: '2026-12-16' })).toMatchObject({
      ok: false,
      error: {
        code: 'CHALLAN_NUMBER_TAKEN',
        fieldErrors: { challanNumber: 'A challan with this number already exists.' }
      }
    })

    expect(handlers.get(999)).toMatchObject({ ok: false, error: { code: 'NOT_FOUND' } })

    expect(handlers.create({ ...CHALLAN, challanNumber: 2046, companyId: 999 })).toMatchObject({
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
    const broken: ChallanModule = {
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
    const result = createChallanHandlers(broken, logger).create({})

    expect(result).toEqual({
      ok: false,
      error: {
        code: 'INTERNAL',
        message: 'The challan request could not be completed. Try again.'
      }
    })
    expect(logger.error).toHaveBeenCalledWith('[challan] create failed', failure)
    expect(JSON.stringify(result)).not.toContain('SQLITE secret')
  })
})
