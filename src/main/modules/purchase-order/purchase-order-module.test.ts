import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { BoxModelSpec } from '@shared/box-model'
import { CALCULATION_VERSION, calculatePreview } from '@shared/box-model-calculation'
import type { CreatePurchaseOrderInput, PurchaseOrderSnapshot } from '@shared/purchase-order'
import { openDatabase, type AppDatabase } from '../../db/database'
import { runMigrations } from '../../db/migrate'
import { migrations } from '../../db/migrations'
import { createPurchaseOrderModule, type PurchaseOrderModule } from './purchase-order-module'

type ModelFixture = Omit<BoxModelSpec, 'notes' | 'paperNotes' | 'fluteType'> & {
  notes?: string | null
  paperNotes?: string | null
  fluteType?: 'N' | 'E'
}

const BASE_SPEC: BoxModelSpec = {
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
}

function addCompany(db: AppDatabase, name: string): number {
  const result = db.prepare('INSERT INTO companies (name) VALUES (?)').run(name)
  return Number(result.lastInsertRowid)
}

function addModel(db: AppDatabase, companyId: number, patch: Partial<ModelFixture> = {}): number {
  const spec: ModelFixture = { ...BASE_SPEC, ...patch }
  const result = db
    .prepare(
      `INSERT INTO models (
         company_id, model_name, length_mm, width_mm, height_mm, flap_mm,
         top_paper, flute_paper, bottom_paper, ply, ups,
         paper_rate_paise, liner_rate_paise, box_rate_paise,
         conversion_rate, printing, lamination, calculation_mode,
         manual_decal_inch, manual_cutting_inch, notes, paper_notes, flute_type
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      companyId,
      spec.modelName,
      spec.lengthMm,
      spec.widthMm,
      spec.heightMm,
      spec.flapMm,
      spec.topPaper,
      spec.flutePaper,
      spec.bottomPaper,
      spec.ply,
      spec.ups,
      spec.paperRatePaise,
      spec.linerRatePaise,
      spec.boxRatePaise,
      spec.conversionRate,
      spec.printing,
      spec.lamination,
      spec.calculationMode,
      spec.manualDecalInch,
      spec.manualCuttingInch,
      spec.notes ?? null,
      spec.paperNotes ?? null,
      spec.fluteType ?? 'N'
    )
  return Number(result.lastInsertRowid)
}

function order(
  companyId: number,
  modelId: number,
  patch: Partial<CreatePurchaseOrderInput> = {}
): CreatePurchaseOrderInput {
  return {
    poNumber: 101,
    poDate: '2026-12-15',
    companyId,
    modelId,
    boxOrder: 100,
    ...patch
  }
}

function count(db: AppDatabase, table: string): number {
  return (db.prepare(`SELECT COUNT(*) AS total FROM ${table}`).get() as { total: number }).total
}

function modelUsage(
  db: AppDatabase,
  modelId: number
): { times_used: number; last_used_date: string | null } {
  return db.prepare('SELECT times_used, last_used_date FROM models WHERE id = ?').get(modelId) as {
    times_used: number
    last_used_date: string | null
  }
}

function rawSnapshot(db: AppDatabase, id: number): string {
  return (
    db.prepare('SELECT snapshot_json FROM purchase_orders WHERE id = ?').get(id) as {
      snapshot_json: string
    }
  ).snapshot_json
}

describe('purchase order module', () => {
  let db: AppDatabase
  let purchaseOrders: PurchaseOrderModule
  let northwindId: number
  let acmeId: number
  let northwindModelId: number
  let acmeModelId: number

  beforeEach(() => {
    db = openDatabase(':memory:')
    runMigrations(db, migrations)
    northwindId = addCompany(db, 'Northwind Packaging')
    acmeId = addCompany(db, 'Acme Packers')
    northwindModelId = addModel(db, northwindId)
    acmeModelId = addModel(db, acmeId, {
      modelName: 'Promo carton 250 × 200 × 150',
      lengthMm: 250,
      widthMm: 200,
      heightMm: 150,
      flapMm: 30
    })
    purchaseOrders = createPurchaseOrderModule(db)
  })

  afterEach(() => {
    db.close()
  })

  describe('create and read', () => {
    it('creates a purchase order with an authoritative snapshot and derived usage', () => {
      const created = purchaseOrders.create(order(northwindId, northwindModelId))

      const expectedCalculation = calculatePreview(BASE_SPEC, 100)
      const expectedSnapshot: PurchaseOrderSnapshot = {
        schemaVersion: 1,
        calculationVersion: CALCULATION_VERSION,
        company: { id: northwindId, name: 'Northwind Packaging' },
        model: { id: northwindModelId, name: BASE_SPEC.modelName, spec: BASE_SPEC },
        boxOrder: 100,
        calculation: expectedCalculation
      }

      expect(created).toMatchObject({
        poNumber: 101,
        poDate: '2026-12-15',
        companyId: northwindId,
        companyName: 'Northwind Packaging',
        modelId: northwindModelId,
        modelName: BASE_SPEC.modelName,
        boxOrder: 100,
        pdfPath: null,
        snapshot: expectedSnapshot
      })
      expect(created.id).toBeGreaterThan(0)
      expect(created.createdAt).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/)
      expect(created.snapshot?.calculation.calculatedFinalValue).toBe(3.9)
      expect(created.snapshot?.calculation.paperCount).toBe(25)
      expect(created.snapshot?.calculation.linerCount).toBe(50)

      expect(purchaseOrders.get(created.id)).toEqual(created)
      expect(JSON.parse(rawSnapshot(db, created.id))).toEqual(expectedSnapshot)
      expect(count(db, 'stock_document_order')).toBe(1)
      expect(modelUsage(db, northwindModelId)).toEqual({
        times_used: 1,
        last_used_date: '2026-12-15'
      })
    })

    it('stores the normalized manual-mode spec used by the calculator', () => {
      const manualModelId = addModel(db, northwindId, {
        modelName: 'Manual shipper',
        ups: 2.5,
        calculationMode: 'manual',
        manualDecalInch: 96.5,
        manualCuttingInch: 82.25,
        fluteType: 'E'
      })

      const created = purchaseOrders.create(
        order(northwindId, manualModelId, { poNumber: 102, boxOrder: 7 })
      )

      expect(created.snapshot?.model.spec).toMatchObject({
        calculationMode: 'manual',
        manualDecalInch: 96.5,
        manualCuttingInch: 82.25,
        fluteType: 'E'
      })
      expect(created.snapshot?.calculation.calculatedFinalValue).toBe(99.86)
      expect(created.snapshot?.calculation.paperCount).toBe(2.8)
      expect(created.snapshot?.calculation.linerCount).toBe(5.6)
    })

    it('reads legacy or corrupt snapshots as null without failing the record', () => {
      const created = purchaseOrders.create(order(northwindId, northwindModelId))

      db.prepare("UPDATE purchase_orders SET snapshot_json = '{}' WHERE id = ?").run(created.id)
      expect(purchaseOrders.get(created.id)).toMatchObject({
        id: created.id,
        snapshot: null,
        poNumber: 101
      })
      expect(purchaseOrders.list({}).items).toHaveLength(1)

      db.prepare("UPDATE purchase_orders SET snapshot_json = 'not json' WHERE id = ?").run(
        created.id
      )
      expect(purchaseOrders.get(created.id).snapshot).toBeNull()
    })

    it('rejects malformed fields, unexpected keys and missing required fields', () => {
      const base = order(northwindId, northwindModelId)
      const cases: unknown[] = [
        null,
        {},
        [],
        { ...base, extra: true },
        { ...base, poNumber: 0 },
        { ...base, poNumber: -1 },
        { ...base, poNumber: 1.5 },
        { ...base, poNumber: '101' },
        { ...base, poNumber: Number.MAX_SAFE_INTEGER + 1 },
        { ...base, poDate: '' },
        { ...base, poDate: '2026-02-30' },
        { ...base, poDate: '15-12-2026' },
        { ...base, poDate: '2026-1-5' },
        { ...base, companyId: 0 },
        { ...base, companyId: '1' },
        { ...base, modelId: 0 },
        { ...base, boxOrder: 0 },
        { ...base, boxOrder: 12.5 },
        { ...base, boxOrder: '100' }
      ]

      for (const input of cases) {
        expect(() => purchaseOrders.create(input)).toThrowError(
          expect.objectContaining({ code: 'INVALID_INPUT' })
        )
      }
      expect(count(db, 'purchase_orders')).toBe(0)
    })

    it('rejects missing or mismatched company and box model without writing', () => {
      expect(() => purchaseOrders.create(order(999, northwindModelId))).toThrowError(
        expect.objectContaining({
          code: 'COMPANY_NOT_FOUND',
          fieldErrors: { companyId: 'Select an existing company.' }
        })
      )
      expect(() => purchaseOrders.create(order(northwindId, 999))).toThrowError(
        expect.objectContaining({
          code: 'MODEL_NOT_FOUND',
          fieldErrors: { modelId: 'Select an existing box model.' }
        })
      )
      expect(() => purchaseOrders.create(order(northwindId, acmeModelId))).toThrowError(
        expect.objectContaining({
          code: 'MODEL_COMPANY_MISMATCH',
          fieldErrors: { modelId: 'Select a box model for this company.' }
        })
      )
      expect(count(db, 'purchase_orders')).toBe(0)
      expect(count(db, 'stock_document_order')).toBe(0)
    })

    it('rejects stored Box Model data the calculator cannot use', () => {
      const brokenModelId = addModel(db, northwindId, {
        modelName: 'Broken manual model',
        calculationMode: 'manual',
        manualDecalInch: null,
        manualCuttingInch: null
      })

      expect(() => purchaseOrders.create(order(northwindId, brokenModelId))).toThrowError(
        expect.objectContaining({
          code: 'MODEL_NOT_CALCULABLE',
          fieldErrors: { modelId: 'This box model has invalid calculation data.' }
        })
      )
      expect(count(db, 'purchase_orders')).toBe(0)
    })

    it('rejects a duplicate purchase order number', () => {
      purchaseOrders.create(order(northwindId, northwindModelId))

      expect(() =>
        purchaseOrders.create(
          order(northwindId, northwindModelId, { poNumber: 101, poDate: '2026-12-16' })
        )
      ).toThrowError(
        expect.objectContaining({
          code: 'PO_NUMBER_TAKEN',
          fieldErrors: { poNumber: 'A purchase order with this number already exists.' }
        })
      )
      expect(count(db, 'purchase_orders')).toBe(1)
      expect(modelUsage(db, northwindModelId).times_used).toBe(1)
    })

    it('rejects unknown and malformed ids', () => {
      expect(() => purchaseOrders.get(999)).toThrowError(
        expect.objectContaining({ code: 'NOT_FOUND' })
      )
      for (const id of [0, -1, 1.5, '1', null]) {
        expect(() => purchaseOrders.get(id)).toThrowError(
          expect.objectContaining({ code: 'INVALID_INPUT' })
        )
      }
    })
  })

  describe('list', () => {
    it('orders by business date newest first and paginates with an exact total', () => {
      const first = purchaseOrders.create(
        order(northwindId, northwindModelId, { poNumber: 101, poDate: '2026-12-15' })
      )
      const second = purchaseOrders.create(
        order(acmeId, acmeModelId, { poNumber: 102, poDate: '2026-12-20' })
      )
      const third = purchaseOrders.create(
        order(northwindId, northwindModelId, {
          poNumber: 103,
          poDate: '2026-12-18',
          boxOrder: 20
        })
      )

      const page = purchaseOrders.list({ limit: 2, offset: 0 })
      expect(page).toMatchObject({ total: 3, limit: 2, offset: 0 })
      expect(page.items.map((item) => item.id)).toEqual([second.id, third.id])
      expect(page.items[0]).toMatchObject({
        poNumber: 102,
        poDate: '2026-12-20',
        companyName: 'Acme Packers',
        modelName: 'Promo carton 250 × 200 × 150',
        boxOrder: 100
      })

      const next = purchaseOrders.list({ limit: 2, offset: 2 })
      expect(next.items.map((item) => item.id)).toEqual([first.id])
      expect(next.total).toBe(3)
    })

    it('filters by company and searches company, model or number text', () => {
      purchaseOrders.create(
        order(northwindId, northwindModelId, { poNumber: 101, poDate: '2026-12-15' })
      )
      purchaseOrders.create(order(acmeId, acmeModelId, { poNumber: 209, poDate: '2026-12-20' }))

      const byCompany = purchaseOrders.list({ companyId: northwindId })
      expect(byCompany.total).toBe(1)
      expect(byCompany.items.map((item) => item.poNumber)).toEqual([101])

      expect(purchaseOrders.list({ search: '  northwind  ' }).items.map((i) => i.poNumber)).toEqual(
        [101]
      )
      expect(purchaseOrders.list({ search: 'promo' }).items.map((i) => i.poNumber)).toEqual([209])
      expect(purchaseOrders.list({ search: '209' }).items.map((i) => i.poNumber)).toEqual([209])
      expect(purchaseOrders.list({ search: '400 × 300' }).items.map((i) => i.poNumber)).toEqual([
        101
      ])
      expect(purchaseOrders.list({ companyId: northwindId, search: 'promo' }).items).toEqual([])
      expect(purchaseOrders.list({ search: 'missing' })).toMatchObject({ items: [], total: 0 })
    })

    it('uses the documented defaults and rejects malformed queries', () => {
      expect(purchaseOrders.list({})).toMatchObject({ items: [], total: 0, limit: 25, offset: 0 })

      for (const query of [
        null,
        [],
        { limit: 0 },
        { limit: 101 },
        { limit: 1.5 },
        { offset: -1 },
        { offset: 1.5 },
        { companyId: 0 },
        { companyId: '1' },
        { search: 4 },
        { search: 'x'.repeat(121) },
        { status: 'open' }
      ]) {
        expect(() => purchaseOrders.list(query)).toThrowError(
          expect.objectContaining({ code: 'INVALID_INPUT' })
        )
      }
    })
  })

  describe('update', () => {
    it('updates metadata without rewriting the stored snapshot', () => {
      const created = purchaseOrders.create(order(northwindId, northwindModelId))
      const snapshotBefore = rawSnapshot(db, created.id)

      const updated = purchaseOrders.update({
        ...order(northwindId, northwindModelId),
        id: created.id,
        poNumber: 501,
        poDate: '2026-12-16'
      })

      expect(updated).toMatchObject({
        id: created.id,
        poNumber: 501,
        poDate: '2026-12-16',
        createdAt: created.createdAt
      })
      expect(rawSnapshot(db, created.id)).toBe(snapshotBefore)
      expect(updated.snapshot).toEqual(created.snapshot)
      expect(modelUsage(db, northwindModelId)).toEqual({
        times_used: 1,
        last_used_date: '2026-12-16'
      })
    })

    it('returns the existing record unchanged when nothing differs', () => {
      const created = purchaseOrders.create(order(northwindId, northwindModelId))
      db.prepare("UPDATE purchase_orders SET snapshot_json = '{}' WHERE id = ?").run(created.id)

      const updated = purchaseOrders.update({
        ...order(northwindId, northwindModelId),
        id: created.id
      })

      expect(updated).toMatchObject({ id: created.id, snapshot: null, poNumber: 101 })
      expect(rawSnapshot(db, created.id)).toBe('{}')
    })

    it('recomputes quantities from the stored snapshot when only box order changes', () => {
      const created = purchaseOrders.create(order(northwindId, northwindModelId))

      // Rename and resize the Box Model after the order was placed.
      const changedSpec: BoxModelSpec = {
        ...BASE_SPEC,
        modelName: 'Renamed and resized carton',
        lengthMm: 500,
        boxRatePaise: '20000'
      }
      db.prepare(
        `UPDATE models
         SET model_name = ?, length_mm = ?, box_rate_paise = ?
         WHERE id = ?`
      ).run(changedSpec.modelName, changedSpec.lengthMm, changedSpec.boxRatePaise, northwindModelId)

      const updated = purchaseOrders.update({
        ...order(northwindId, northwindModelId, { boxOrder: 40 }),
        id: created.id
      })

      expect(updated.boxOrder).toBe(40)
      expect(updated.modelName).toBe('Renamed and resized carton')
      expect(updated.snapshot).toEqual({
        ...created.snapshot,
        boxOrder: 40,
        calculation: calculatePreview(BASE_SPEC, 40)
      })
      expect(updated.snapshot?.model.name).toBe(BASE_SPEC.modelName)
      expect(updated.snapshot?.model.spec).toEqual(BASE_SPEC)
    })

    it('captures a fresh snapshot when the Box Model changes and refreshes both models usage', () => {
      const created = purchaseOrders.create(order(northwindId, northwindModelId, { poNumber: 101 }))
      const replacementModelId = addModel(db, northwindId, {
        modelName: 'Replacement carton',
        lengthMm: 305,
        widthMm: 205,
        heightMm: 150,
        flapMm: 45
      })

      const updated = purchaseOrders.update({
        id: created.id,
        ...order(northwindId, replacementModelId, {
          poNumber: 101,
          poDate: '2026-12-18',
          boxOrder: 60
        })
      })

      const replacementSpec: BoxModelSpec = {
        ...BASE_SPEC,
        modelName: 'Replacement carton',
        lengthMm: 305,
        widthMm: 205,
        heightMm: 150,
        flapMm: 45
      }
      expect(updated).toMatchObject({
        modelId: replacementModelId,
        modelName: 'Replacement carton',
        boxOrder: 60
      })
      expect(updated.snapshot).toEqual({
        schemaVersion: 1,
        calculationVersion: CALCULATION_VERSION,
        company: { id: northwindId, name: 'Northwind Packaging' },
        model: { id: replacementModelId, name: 'Replacement carton', spec: replacementSpec },
        boxOrder: 60,
        calculation: calculatePreview(replacementSpec, 60)
      })
      expect(modelUsage(db, northwindModelId)).toEqual({ times_used: 0, last_used_date: null })
      expect(modelUsage(db, replacementModelId)).toEqual({
        times_used: 1,
        last_used_date: '2026-12-18'
      })
    })

    it('can move the order to another company with one of its models', () => {
      const created = purchaseOrders.create(order(northwindId, northwindModelId))
      const updated = purchaseOrders.update({
        id: created.id,
        ...order(acmeId, acmeModelId, { boxOrder: 25 })
      })

      expect(updated).toMatchObject({
        companyId: acmeId,
        companyName: 'Acme Packers',
        modelId: acmeModelId,
        modelName: 'Promo carton 250 × 200 × 150'
      })
      expect(updated.snapshot?.company).toEqual({ id: acmeId, name: 'Acme Packers' })
      expect(modelUsage(db, northwindModelId).times_used).toBe(0)
      expect(modelUsage(db, acmeModelId).times_used).toBe(1)
    })

    it('rebuilds a legacy snapshot when box order changes', () => {
      const created = purchaseOrders.create(order(northwindId, northwindModelId))
      db.prepare("UPDATE purchase_orders SET snapshot_json = '{}' WHERE id = ?").run(created.id)

      const updated = purchaseOrders.update({
        ...order(northwindId, northwindModelId, { boxOrder: 10 }),
        id: created.id
      })

      expect(updated.snapshot).toMatchObject({
        schemaVersion: 1,
        calculationVersion: CALCULATION_VERSION,
        company: { id: northwindId, name: 'Northwind Packaging' },
        model: { id: northwindModelId, name: BASE_SPEC.modelName },
        boxOrder: 10,
        calculation: calculatePreview(BASE_SPEC, 10)
      })
    })

    it('keeps last_used_date as the latest date across remaining purchase orders', () => {
      const may = purchaseOrders.create(
        order(northwindId, northwindModelId, { poNumber: 101, poDate: '2026-05-01' })
      )
      const june = purchaseOrders.create(
        order(northwindId, northwindModelId, { poNumber: 102, poDate: '2026-06-01' })
      )
      expect(modelUsage(db, northwindModelId)).toEqual({
        times_used: 2,
        last_used_date: '2026-06-01'
      })

      purchaseOrders.update({
        ...order(northwindId, northwindModelId, { poNumber: 102, poDate: '2026-04-01' }),
        id: june.id
      })
      expect(modelUsage(db, northwindModelId)).toEqual({
        times_used: 2,
        last_used_date: '2026-05-01'
      })

      purchaseOrders.delete(may.id)
      expect(modelUsage(db, northwindModelId)).toEqual({
        times_used: 1,
        last_used_date: '2026-04-01'
      })
    })

    it('validates targets, duplicates, ids and input shape', () => {
      const created = purchaseOrders.create(order(northwindId, northwindModelId))
      purchaseOrders.create(
        order(northwindId, northwindModelId, { poNumber: 102, poDate: '2026-12-16' })
      )
      const snapshotBefore = rawSnapshot(db, created.id)

      expect(() =>
        purchaseOrders.update({
          ...order(northwindId, northwindModelId, { poNumber: 102 }),
          id: created.id
        })
      ).toThrowError(
        expect.objectContaining({
          code: 'PO_NUMBER_TAKEN',
          fieldErrors: { poNumber: 'A purchase order with this number already exists.' }
        })
      )
      expect(rawSnapshot(db, created.id)).toBe(snapshotBefore)

      expect(() =>
        purchaseOrders.update({ ...order(northwindId, acmeModelId), id: created.id })
      ).toThrowError(
        expect.objectContaining({
          code: 'MODEL_COMPANY_MISMATCH',
          fieldErrors: { modelId: 'Select a box model for this company.' }
        })
      )
      expect(() => purchaseOrders.update({ ...order(acmeId, acmeModelId), id: 999 })).toThrowError(
        expect.objectContaining({ code: 'NOT_FOUND' })
      )
      expect(() =>
        purchaseOrders.update({ ...order(northwindId, northwindModelId), id: 0 })
      ).toThrowError(expect.objectContaining({ code: 'INVALID_INPUT' }))
      expect(() =>
        purchaseOrders.update({
          ...order(northwindId, northwindModelId),
          id: created.id,
          snapshot: {}
        })
      ).toThrowError(expect.objectContaining({ code: 'INVALID_INPUT' }))
      expect(() =>
        purchaseOrders.update({
          ...order(northwindId, northwindModelId),
          id: created.id,
          boxOrder: -5
        })
      ).toThrowError(expect.objectContaining({ code: 'INVALID_INPUT' }))
    })
  })

  describe('delete', () => {
    it('hard-deletes the order, its stock tracker row and resets model usage', () => {
      const created = purchaseOrders.create(order(northwindId, northwindModelId))

      expect(purchaseOrders.delete(created.id)).toEqual({ id: created.id })
      expect(count(db, 'purchase_orders')).toBe(0)
      expect(count(db, 'stock_document_order')).toBe(0)
      expect(modelUsage(db, northwindModelId)).toEqual({ times_used: 0, last_used_date: null })
      expect(() => purchaseOrders.get(created.id)).toThrowError(
        expect.objectContaining({ code: 'NOT_FOUND' })
      )
    })

    it('rejects unknown and malformed ids', () => {
      expect(() => purchaseOrders.delete(999)).toThrowError(
        expect.objectContaining({ code: 'NOT_FOUND' })
      )
      for (const id of [0, '1', null]) {
        expect(() => purchaseOrders.delete(id)).toThrowError(
          expect.objectContaining({ code: 'INVALID_INPUT' })
        )
      }
    })
  })
})
