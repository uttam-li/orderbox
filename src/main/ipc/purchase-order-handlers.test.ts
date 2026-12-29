import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { CreatePurchaseOrderInput } from '@shared/purchase-order'
import { openDatabase, type AppDatabase } from '../db/database'
import { runMigrations } from '../db/migrate'
import { migrations } from '../db/migrations'
import {
  createPurchaseOrderModule,
  type PurchaseOrderModule
} from '../modules/purchase-order/purchase-order-module'
import { createPurchaseOrderHandlers } from './purchase-order-handlers'

const ORDER: CreatePurchaseOrderInput = {
  poNumber: 101,
  poDate: '2026-12-15',
  companyId: 1,
  modelId: 1,
  boxOrder: 100
}

function addModel(db: AppDatabase, companyId: number): number {
  const result = db
    .prepare(
      `INSERT INTO models (
         company_id, model_name, length_mm, width_mm, height_mm, flap_mm,
         top_paper, flute_paper, bottom_paper, ply, ups,
         paper_rate_paise, liner_rate_paise, box_rate_paise
       ) VALUES (?, 'Carton 400 × 300 × 200', 400, 300, 200, 40, 180, 140, 180, 5, 4,
                 '5250', '4800', '13500')`
    )
    .run(companyId)
  return Number(result.lastInsertRowid)
}

describe('purchase order IPC handlers', () => {
  let db: AppDatabase
  let handlers: ReturnType<typeof createPurchaseOrderHandlers>

  beforeEach(() => {
    db = openDatabase(':memory:')
    runMigrations(db, migrations)
    db.prepare("INSERT INTO companies (name) VALUES ('Northwind Packaging')").run()
    db.prepare("INSERT INTO companies (name) VALUES ('Acme Packers')").run()
    addModel(db, 1)
    addModel(db, 2)
    handlers = createPurchaseOrderHandlers(createPurchaseOrderModule(db), { error: vi.fn() })
  })

  afterEach(() => {
    db.close()
  })

  it('returns success data for each operation', () => {
    const created = handlers.create(ORDER)
    expect(created.ok).toBe(true)
    if (!created.ok) throw new Error('expected create success')

    expect(handlers.get(created.data.id)).toEqual({ ok: true, data: created.data })
    expect(handlers.list({})).toMatchObject({
      ok: true,
      data: { total: 1, items: [{ id: created.data.id, poNumber: 101 }] }
    })

    const updated = handlers.update({
      ...ORDER,
      id: created.data.id,
      poNumber: 202,
      boxOrder: 50
    })
    expect(updated).toMatchObject({
      ok: true,
      data: { id: created.data.id, poNumber: 202, boxOrder: 50 }
    })
    if (!updated.ok) throw new Error('expected update success')
    expect(updated.data.snapshot?.boxOrder).toBe(50)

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
    expect(handlers.create({ ...ORDER, poNumber: 0, poDate: '2026-02-30', boxOrder: -1 })).toEqual({
      ok: false,
      error: {
        code: 'INVALID_INPUT',
        message: 'Check the highlighted fields.',
        fieldErrors: {
          poNumber: 'Purchase order number must be a whole number greater than zero.',
          poDate: 'Enter a real date in YYYY-MM-DD format.',
          boxOrder: 'Box order must be a whole number greater than zero.'
        }
      }
    })
  })

  it('maps duplicates, missing targets and mismatches to stable codes', () => {
    const created = handlers.create(ORDER)
    if (!created.ok) throw new Error('expected create success')

    expect(handlers.create({ ...ORDER, poDate: '2026-12-16' })).toMatchObject({
      ok: false,
      error: {
        code: 'PO_NUMBER_TAKEN',
        fieldErrors: { poNumber: 'A purchase order with this number already exists.' }
      }
    })

    expect(handlers.get(999)).toMatchObject({ ok: false, error: { code: 'NOT_FOUND' } })

    expect(handlers.create({ ...ORDER, poNumber: 102, companyId: 999 })).toMatchObject({
      ok: false,
      error: {
        code: 'COMPANY_NOT_FOUND',
        fieldErrors: { companyId: 'Select an existing company.' }
      }
    })
    expect(handlers.create({ ...ORDER, poNumber: 102, modelId: 999 })).toMatchObject({
      ok: false,
      error: {
        code: 'MODEL_NOT_FOUND',
        fieldErrors: { modelId: 'Select an existing box model.' }
      }
    })
    expect(handlers.create({ ...ORDER, poNumber: 102, companyId: 1, modelId: 2 })).toMatchObject({
      ok: false,
      error: {
        code: 'MODEL_COMPANY_MISMATCH',
        fieldErrors: { modelId: 'Select a box model for this company.' }
      }
    })
  })

  it('hides unexpected errors and logs them in Main', () => {
    const logger = { error: vi.fn() }
    const failure = new Error('SQLITE secret detail and path')
    const broken: PurchaseOrderModule = {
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
    const result = createPurchaseOrderHandlers(broken, logger).create({})

    expect(result).toEqual({
      ok: false,
      error: {
        code: 'INTERNAL',
        message: 'The purchase order request could not be completed. Try again.'
      }
    })
    expect(logger.error).toHaveBeenCalledWith('[purchase-order] create failed', failure)
    expect(JSON.stringify(result)).not.toContain('SQLITE secret')
  })
})
