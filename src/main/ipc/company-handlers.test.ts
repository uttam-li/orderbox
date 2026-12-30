import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { openDatabase, type AppDatabase } from '../db/database'
import { runMigrations } from '../db/migrate'
import { migrations } from '../db/migrations'
import { createCompanyModule, type CompanyModule } from '../modules/company/company-module'
import { createCompanyHandlers } from './company-handlers'

describe('company IPC handlers', () => {
  let db: AppDatabase
  let handlers: ReturnType<typeof createCompanyHandlers>

  beforeEach(() => {
    db = openDatabase(':memory:')
    runMigrations(db, migrations)
    handlers = createCompanyHandlers(createCompanyModule(db), { error: vi.fn() })
  })

  afterEach(() => {
    db.close()
  })

  it('returns success data for each operation', () => {
    const created = handlers.create({ name: 'Acme', openingBalance: null })
    expect(created.ok).toBe(true)
    if (!created.ok) throw new Error('expected create success')

    expect(handlers.get(created.data.id)).toEqual({ ok: true, data: created.data })
    expect(handlers.options()).toEqual({ ok: true, data: [{ id: created.data.id, name: 'Acme' }] })
    expect(handlers.list({})).toMatchObject({
      ok: true,
      data: { total: 1, items: [{ id: created.data.id }] }
    })

    const updated = handlers.update({
      id: created.data.id,
      name: 'Acme Packaging',
      openingBalance: null
    })
    expect(updated).toMatchObject({ ok: true, data: { name: 'Acme Packaging' } })
    expect(handlers.delete(created.data.id)).toEqual({
      ok: true,
      data: { id: created.data.id }
    })
  })

  it('returns field-aware validation errors instead of throwing', () => {
    expect(handlers.create({ name: '', openingBalance: null })).toEqual({
      ok: false,
      error: {
        code: 'INVALID_INPUT',
        message: 'Check the highlighted fields.',
        fieldErrors: { name: 'Company name is required.' }
      }
    })
  })

  it('maps duplicate names, missing records and delete blockers to stable codes', () => {
    handlers.create({ name: 'Acme', openingBalance: null })
    const duplicate = handlers.create({ name: ' acme ', openingBalance: null })
    expect(duplicate).toMatchObject({
      ok: false,
      error: {
        code: 'NAME_TAKEN',
        fieldErrors: { name: 'A company with this name already exists.' }
      }
    })

    expect(handlers.get(999)).toMatchObject({ ok: false, error: { code: 'NOT_FOUND' } })

    const created = handlers.create({ name: 'Busy Co', openingBalance: null })
    if (!created.ok) throw new Error('expected create success')
    db.prepare(
      "INSERT INTO credits (company_id, credit_date, amount_paise, mode) VALUES (?, '2026-05-01', '1000', 'cash')"
    ).run(created.data.id)
    expect(handlers.delete(created.data.id)).toMatchObject({
      ok: false,
      error: { code: 'COMPANY_IN_USE' }
    })
  })

  it('hides unexpected errors and logs them in Main', () => {
    const logger = { error: vi.fn() }
    const failure = new Error('SQLITE secret detail and path')
    const broken: CompanyModule = {
      list() {
        throw failure
      },
      options() {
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
    const result = createCompanyHandlers(broken, logger).create({})

    expect(result).toEqual({
      ok: false,
      error: {
        code: 'INTERNAL',
        message: 'The company request could not be completed. Try again.'
      }
    })
    expect(logger.error).toHaveBeenCalledWith('[company] create failed', failure)
    expect(JSON.stringify(result)).not.toContain('SQLITE secret')
  })
})
