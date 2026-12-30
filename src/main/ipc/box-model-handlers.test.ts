import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { CreateBoxModelInput } from '@shared/box-model'
import { openDatabase, type AppDatabase } from '../db/database'
import { runMigrations } from '../db/migrate'
import { migrations } from '../db/migrations'
import { createBoxModelModule, type BoxModelModule } from '../modules/box-model/box-model-module'
import { createBoxModelHandlers } from './box-model-handlers'

const MODEL_SPEC = {
  modelName: 'Carton 400 × 300 × 200',
  lengthMm: 400,
  widthMm: 300,
  heightMm: 200,
  flapMm: 40,
  topPaper: 180,
  flutePaper: 140,
  bottomPaper: 180,
  ply: 5,
  ups: 4,
  paperRatePaise: '5250',
  linerRatePaise: '4800',
  boxRatePaise: '13500',
  conversionRate: 2.5,
  printing: 3.25,
  lamination: 1.25,
  calculationMode: 'auto',
  manualDecalInch: null,
  manualCuttingInch: null,
  notes: null,
  paperNotes: null,
  fluteType: 'N'
} satisfies Omit<CreateBoxModelInput, 'companyId'>

const MODEL: CreateBoxModelInput = { companyId: 1, ...MODEL_SPEC }

describe('box model IPC handlers', () => {
  let db: AppDatabase
  let handlers: ReturnType<typeof createBoxModelHandlers>

  beforeEach(() => {
    db = openDatabase(':memory:')
    runMigrations(db, migrations)
    db.prepare("INSERT INTO companies (name) VALUES ('Acme Packers')").run()
    handlers = createBoxModelHandlers(createBoxModelModule(db), { error: vi.fn() })
  })

  afterEach(() => {
    db.close()
  })

  it('returns success data for each operation', () => {
    const created = handlers.create(MODEL)
    expect(created.ok).toBe(true)
    if (!created.ok) throw new Error('expected create success')

    expect(handlers.options()).toEqual({
      ok: true,
      data: [{ id: created.data.id, companyId: 1, modelName: 'Carton 400 × 300 × 200' }]
    })
    expect(handlers.get(created.data.id)).toEqual({ ok: true, data: created.data })
    expect(handlers.list({})).toMatchObject({
      ok: true,
      data: { total: 1, items: [{ id: created.data.id }] }
    })

    const updated = handlers.update({
      ...MODEL_SPEC,
      id: created.data.id,
      modelName: 'Updated carton'
    })
    expect(updated).toMatchObject({ ok: true, data: { modelName: 'Updated carton' } })
    expect(handlers.delete(created.data.id)).toEqual({
      ok: true,
      data: { id: created.data.id }
    })
  })

  it('returns field-aware validation errors instead of throwing', () => {
    expect(handlers.create({ ...MODEL, companyId: 0, modelName: '' })).toEqual({
      ok: false,
      error: {
        code: 'INVALID_INPUT',
        message: 'Check the highlighted fields.',
        fieldErrors: {
          companyId: 'Select a company.',
          modelName: 'Model name is required.'
        }
      }
    })
  })

  it('maps duplicate names, missing records and delete blockers to stable codes', () => {
    handlers.create(MODEL)
    const duplicate = handlers.create({ ...MODEL, modelName: ' carton 400 × 300 × 200 ' })
    expect(duplicate).toMatchObject({
      ok: false,
      error: {
        code: 'NAME_TAKEN',
        fieldErrors: {
          modelName: 'A box model with this name already exists for this company.'
        }
      }
    })

    expect(handlers.get(999)).toMatchObject({ ok: false, error: { code: 'NOT_FOUND' } })

    const created = handlers.create({ ...MODEL, modelName: 'Ordered carton' })
    if (!created.ok) throw new Error('expected create success')
    db.prepare(
      `INSERT INTO purchase_orders (po_number, po_date, company_id, model_id, box_order, snapshot_json)
       VALUES (1, '2026-05-01', 1, ?, 100, '{}')`
    ).run(created.data.id)
    expect(handlers.delete(created.data.id)).toMatchObject({
      ok: false,
      error: { code: 'MODEL_IN_USE' }
    })

    expect(handlers.create({ ...MODEL, companyId: 999, modelName: 'Other' })).toMatchObject({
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
    const broken: BoxModelModule = {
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
    const result = createBoxModelHandlers(broken, logger).create({})

    expect(result).toEqual({
      ok: false,
      error: {
        code: 'INTERNAL',
        message: 'The box model request could not be completed. Try again.'
      }
    })
    expect(logger.error).toHaveBeenCalledWith('[box-model] create failed', failure)
    expect(JSON.stringify(result)).not.toContain('SQLITE secret')
  })
})
