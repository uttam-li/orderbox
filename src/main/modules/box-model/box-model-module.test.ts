import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { BoxModelFluteType, CreateBoxModelInput, UpdateBoxModelInput } from '@shared/box-model'
import { openDatabase, type AppDatabase } from '../../db/database'
import { runMigrations } from '../../db/migrate'
import { migrations } from '../../db/migrations'
import { BoxModelModuleError } from './box-model-input'
import { createBoxModelModule, type BoxModelModule } from './box-model-module'

type ModelSpec = Omit<CreateBoxModelInput, 'companyId'>

const BASE_SPEC: ModelSpec = {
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

const BASE_MODEL: CreateBoxModelInput = { companyId: 1, ...BASE_SPEC }

type ModelPatch = Partial<CreateBoxModelInput>

function model(patch: ModelPatch = {}): CreateBoxModelInput {
  return { ...BASE_MODEL, ...patch }
}

function updateInput(id: number, patch: Partial<ModelSpec> = {}): UpdateBoxModelInput {
  return { id, ...BASE_SPEC, ...patch }
}

function count(db: AppDatabase, table: string): number {
  return (db.prepare(`SELECT COUNT(*) AS total FROM ${table}`).get() as { total: number }).total
}

function addCompany(db: AppDatabase, name: string): number {
  const result = db.prepare('INSERT INTO companies (name) VALUES (?)').run(name)
  return Number(result.lastInsertRowid)
}

let poNumber = 0
function addPurchaseOrder(db: AppDatabase, companyId: number, modelId: number): number {
  poNumber += 1
  const result = db
    .prepare(
      `INSERT INTO purchase_orders (po_number, po_date, company_id, model_id, box_order, snapshot_json)
       VALUES (?, '2026-05-01', ?, ?, 100, '{}')`
    )
    .run(poNumber, companyId, modelId)
  return Number(result.lastInsertRowid)
}

describe('box model module', () => {
  let db: AppDatabase
  let boxModels: BoxModelModule

  beforeEach(() => {
    poNumber = 0
    db = openDatabase(':memory:')
    runMigrations(db, migrations)
    addCompany(db, 'Northwind Packaging')
    addCompany(db, 'Acme Packers')
    boxModels = createBoxModelModule(db)
  })

  afterEach(() => {
    db.close()
  })

  describe('create and read', () => {
    it('creates a box model for a company and returns its complete detail', () => {
      const created = boxModels.create(model({ modelName: '  Carton 400 × 300 × 200  ' }))

      expect(created).toMatchObject({
        ...model(),
        modelName: 'Carton 400 × 300 × 200',
        companyId: 1,
        companyName: 'Northwind Packaging',
        capabilities: { canDelete: true }
      })
      expect(created.id).toBeGreaterThan(0)
      expect(created.createdAt).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/)
      expect(boxModels.get(created.id)).toEqual(created)
      expect(
        db.prepare('SELECT times_used, last_used_date FROM models WHERE id = ?').get(created.id)
      ).toEqual({ times_used: 0, last_used_date: null })
    })

    it('trims optional notes and stores blank notes as null', () => {
      const withNotes = boxModels.create(model({ notes: '  Keep dry  ', paperNotes: '   ' }))
      expect(withNotes.notes).toBe('Keep dry')
      expect(withNotes.paperNotes).toBeNull()

      const blank = boxModels.create(
        model({ modelName: 'Blank notes', notes: ' ', paperNotes: null })
      )
      expect(blank.notes).toBeNull()
      expect(blank.paperNotes).toBeNull()
    })

    it('normalizes hidden manual inches to null in auto mode', () => {
      const created = boxModels.create(model({ manualDecalInch: 96.5, manualCuttingInch: 82.25 }))
      expect(created.calculationMode).toBe('auto')
      expect(created.manualDecalInch).toBeNull()
      expect(created.manualCuttingInch).toBeNull()
      expect(
        db
          .prepare('SELECT manual_decal_inch, manual_cutting_inch FROM models WHERE id = ?')
          .get(created.id)
      ).toEqual({ manual_decal_inch: null, manual_cutting_inch: null })
    })

    it('stores manual inches and flute type when manual mode is selected', () => {
      const created = boxModels.create(
        model({
          modelName: 'Manual shipper',
          calculationMode: 'manual',
          manualDecalInch: 96.5,
          manualCuttingInch: 82.25,
          fluteType: 'E'
        })
      )
      expect(created).toMatchObject({
        calculationMode: 'manual',
        manualDecalInch: 96.5,
        manualCuttingInch: 82.25,
        fluteType: 'E'
      })
      expect(boxModels.get(created.id)).toEqual(created)
    })

    it('rejects a company that does not exist without writing a row', () => {
      expect(() => boxModels.create(model({ companyId: 999 }))).toThrowError(
        expect.objectContaining({
          code: 'COMPANY_NOT_FOUND',
          fieldErrors: { companyId: 'Select an existing company.' }
        })
      )
      expect(count(db, 'models')).toBe(0)
    })

    it('rejects malformed fields, unexpected keys and missing required fields', () => {
      const validKeys = { ...BASE_MODEL }
      const missingName: Record<string, unknown> = { ...validKeys }
      delete missingName['modelName']

      const cases: unknown[] = [
        null,
        {},
        missingName,
        model({ modelName: '' }),
        model({ modelName: '   ' }),
        model({ modelName: 'x'.repeat(121) }),
        model({ companyId: 0 }),
        model({ companyId: '1' as unknown as number }),
        model({ lengthMm: 0 }),
        model({ lengthMm: 305.5 }),
        model({ lengthMm: Number.MAX_SAFE_INTEGER + 1 }),
        model({ widthMm: -1 }),
        model({ heightMm: Number.NaN }),
        model({ flapMm: Number.POSITIVE_INFINITY }),
        model({ topPaper: 0 }),
        model({ flutePaper: -1 }),
        model({ bottomPaper: Number.NaN }),
        model({ ply: 4 as unknown as CreateBoxModelInput['ply'] }),
        model({ ups: 0 }),
        model({ fluteType: 'X' as unknown as BoxModelFluteType }),
        model({ paperRatePaise: '0' }),
        model({ paperRatePaise: '0123' }),
        model({ paperRatePaise: '52.50' }),
        model({ linerRatePaise: 'abc' }),
        model({ boxRatePaise: '' }),
        model({ conversionRate: -1 }),
        model({ printing: Number.POSITIVE_INFINITY }),
        model({ lamination: Number.NaN }),
        model({ calculationMode: 'other' as unknown as CreateBoxModelInput['calculationMode'] }),
        model({ calculationMode: 'manual', manualDecalInch: null, manualCuttingInch: 82.25 }),
        model({ calculationMode: 'manual', manualDecalInch: 0, manualCuttingInch: 82.25 }),
        model({ calculationMode: 'manual', manualDecalInch: 96.5, manualCuttingInch: null }),
        model({ notes: 7 as unknown as string }),
        model({ notes: 'x'.repeat(2001) }),
        model({ paperNotes: 'x'.repeat(2001) }),
        { ...model(), extra: true }
      ]

      for (const input of cases) {
        expect(() => boxModels.create(input), JSON.stringify(input)).toThrowError(
          BoxModelModuleError
        )
      }
      expect(count(db, 'models')).toBe(0)
    })

    it('reports field errors together so the form can highlight each field', () => {
      let error: unknown
      try {
        boxModels.create({
          ...model(),
          companyId: 0,
          modelName: '',
          lengthMm: 0,
          topPaper: 0,
          ply: 4,
          fluteType: 'X',
          paperRatePaise: 'nope',
          conversionRate: -1,
          calculationMode: 'manual',
          manualDecalInch: null,
          manualCuttingInch: 0,
          notes: 4
        })
      } catch (caught) {
        error = caught
      }

      expect(error).toBeInstanceOf(BoxModelModuleError)
      expect((error as BoxModelModuleError).fieldErrors).toMatchObject({
        companyId: 'Select a company.',
        modelName: 'Model name is required.',
        lengthMm: 'Length must be a whole number greater than zero.',
        topPaper: 'Top paper must be a number greater than zero.',
        ply: 'Select 3, 5, 7 or 9 ply.',
        fluteType: 'Choose N or E flute.',
        paperRate: 'Paper rate must be a positive whole number of paise.',
        conversionRate: 'Conversion rate must be zero or a positive finite number.',
        manualDecalInch: 'Enter a decal size greater than zero.',
        manualCuttingInch: 'Enter a cutting size greater than zero.',
        notes: 'Notes must be text.'
      })
    })

    it('reports an invalid calculation mode as a field error', () => {
      expect(() =>
        boxModels.create(
          model({ calculationMode: 'other' as unknown as CreateBoxModelInput['calculationMode'] })
        )
      ).toThrowError(
        expect.objectContaining({
          code: 'INVALID_INPUT',
          fieldErrors: { calculationMode: 'Choose auto or manual calculation.' }
        })
      )
    })

    it('rejects duplicate names per company ignoring case and surrounding spaces', () => {
      boxModels.create(model({ modelName: 'Carton 400 × 300 × 200' }))

      expect(() =>
        boxModels.create(model({ modelName: '  carton 400 × 300 × 200  ' }))
      ).toThrowError(
        expect.objectContaining({
          code: 'NAME_TAKEN',
          fieldErrors: { modelName: 'A box model with this name already exists for this company.' }
        })
      )
      expect(count(db, 'models')).toBe(1)
    })

    it('allows the same model name for a different company', () => {
      const first = boxModels.create(model())
      const second = boxModels.create(model({ companyId: 2 }))

      expect(first.companyName).toBe('Northwind Packaging')
      expect(second.companyName).toBe('Acme Packers')
      expect(count(db, 'models')).toBe(2)
    })

    it('rejects unknown and malformed ids when reading', () => {
      expect(() => boxModels.get(999)).toThrowError(expect.objectContaining({ code: 'NOT_FOUND' }))
      expect(() => boxModels.get(0)).toThrowError(
        expect.objectContaining({ code: 'INVALID_INPUT' })
      )
      expect(() => boxModels.get('1')).toThrowError(
        expect.objectContaining({ code: 'INVALID_INPUT' })
      )
    })
  })

  describe('update', () => {
    it('replaces the mutable specification while preserving identity and usage metadata', () => {
      const created = boxModels.create(model())
      db.prepare(
        `UPDATE models
         SET times_used = 7, last_used_date = '2026-05-01', updated_at = '2000-01-01 00:00:00'
         WHERE id = ?`
      ).run(created.id)

      const updated = boxModels.update(
        updateInput(created.id, {
          modelName: 'Updated carton',
          lengthMm: 401,
          widthMm: 301,
          heightMm: 201,
          flapMm: 41,
          topPaper: 200,
          flutePaper: 150,
          bottomPaper: 190,
          ply: 7,
          ups: 5,
          paperRatePaise: '6000',
          linerRatePaise: '5000',
          boxRatePaise: '15000',
          conversionRate: 3.5,
          printing: 4.25,
          lamination: 2.25,
          notes: 'Updated note',
          paperNotes: 'Updated paper note',
          fluteType: 'E'
        })
      )

      expect(updated).toMatchObject({
        id: created.id,
        companyId: created.companyId,
        companyName: created.companyName,
        modelName: 'Updated carton',
        lengthMm: 401,
        widthMm: 301,
        heightMm: 201,
        flapMm: 41,
        topPaper: 200,
        flutePaper: 150,
        bottomPaper: 190,
        ply: 7,
        ups: 5,
        paperRatePaise: '6000',
        linerRatePaise: '5000',
        boxRatePaise: '15000',
        conversionRate: 3.5,
        printing: 4.25,
        lamination: 2.25,
        notes: 'Updated note',
        paperNotes: 'Updated paper note',
        fluteType: 'E',
        createdAt: created.createdAt
      })
      expect(updated.updatedAt).not.toBe('2000-01-01 00:00:00')
      expect(
        db.prepare('SELECT times_used, last_used_date FROM models WHERE id = ?').get(created.id)
      ).toEqual({ times_used: 7, last_used_date: '2026-05-01' })
      expect(boxModels.get(created.id)).toEqual(updated)
    })

    it('does not rewrite or bump an unchanged box model', () => {
      const created = boxModels.create(model())
      db.prepare("UPDATE models SET updated_at = '2000-01-01 00:00:00' WHERE id = ?").run(
        created.id
      )

      const unchanged = boxModels.update(updateInput(created.id))
      expect(unchanged.updatedAt).toBe('2000-01-01 00:00:00')

      const renamed = boxModels.update(updateInput(created.id, { modelName: 'Renamed' }))
      expect(renamed.updatedAt).not.toBe('2000-01-01 00:00:00')
    })

    it('treats numerically equal legacy paise text as unchanged', () => {
      const created = boxModels.create(model())
      db.prepare(
        `UPDATE models
         SET paper_rate_paise = '005250', updated_at = '2000-01-01 00:00:00'
         WHERE id = ?`
      ).run(created.id)

      const unchanged = boxModels.update(updateInput(created.id))
      expect(unchanged.updatedAt).toBe('2000-01-01 00:00:00')
    })

    it('allows changing only the casing of a model name', () => {
      const created = boxModels.create(model({ modelName: 'Carton' }))
      expect(boxModels.update(updateInput(created.id, { modelName: 'CARTON' })).modelName).toBe(
        'CARTON'
      )
    })

    it('switches between manual and auto modes and clears hidden manual inches', () => {
      const created = boxModels.create(
        model({
          calculationMode: 'manual',
          manualDecalInch: 96.5,
          manualCuttingInch: 82.25
        })
      )
      expect(
        db
          .prepare('SELECT manual_decal_inch, manual_cutting_inch FROM models WHERE id = ?')
          .get(created.id)
      ).toEqual({ manual_decal_inch: 96.5, manual_cutting_inch: 82.25 })

      const automatic = boxModels.update(
        updateInput(created.id, {
          calculationMode: 'auto',
          manualDecalInch: null,
          manualCuttingInch: null
        })
      )
      expect(automatic).toMatchObject({
        calculationMode: 'auto',
        manualDecalInch: null,
        manualCuttingInch: null
      })
      expect(
        db
          .prepare('SELECT manual_decal_inch, manual_cutting_inch FROM models WHERE id = ?')
          .get(created.id)
      ).toEqual({ manual_decal_inch: null, manual_cutting_inch: null })
    })

    it('rejects a rename that collides with another model in the same company', () => {
      const one = boxModels.create(model({ modelName: 'Carton A' }))
      const two = boxModels.create(model({ modelName: 'Carton B', printing: 9 }))

      expect(() =>
        boxModels.update(updateInput(two.id, { modelName: ' carton a ', printing: 10 }))
      ).toThrowError(expect.objectContaining({ code: 'NAME_TAKEN' }))

      expect(boxModels.get(one.id).modelName).toBe('Carton A')
      expect(boxModels.get(two.id)).toMatchObject({ modelName: 'Carton B', printing: 9 })
    })

    it('allows a rename to a name already used by another company', () => {
      boxModels.create(model({ companyId: 1, modelName: 'Carton' }))
      const other = boxModels.create(model({ companyId: 2, modelName: 'Shipper' }))

      expect(boxModels.update(updateInput(other.id, { modelName: 'Carton' })).modelName).toBe(
        'Carton'
      )
    })

    it('allows editing a box model referenced by a purchase order and keeps it undeletable', () => {
      const created = boxModels.create(model())
      addPurchaseOrder(db, created.companyId, created.id)
      expect(boxModels.get(created.id).capabilities).toEqual({ canDelete: false })

      const updated = boxModels.update(
        updateInput(created.id, { modelName: 'Updated while referenced', printing: 4 })
      )
      expect(updated).toMatchObject({
        modelName: 'Updated while referenced',
        printing: 4,
        capabilities: { canDelete: false }
      })
    })

    it('rejects unknown ids, malformed ids, company changes and invalid specs', () => {
      const created = boxModels.create(model())

      expect(() => boxModels.update(updateInput(999))).toThrowError(
        expect.objectContaining({ code: 'NOT_FOUND' })
      )
      expect(() => boxModels.update({ ...updateInput(created.id), id: 0 })).toThrowError(
        expect.objectContaining({ code: 'INVALID_INPUT' })
      )
      expect(() =>
        boxModels.update({
          ...updateInput(created.id, { modelName: 'Changed' }),
          companyId: 2
        } as unknown as UpdateBoxModelInput)
      ).toThrowError(expect.objectContaining({ code: 'INVALID_INPUT' }))
      expect(() =>
        boxModels.update(updateInput(created.id, { lengthMm: 0, modelName: 'Changed' }))
      ).toThrowError(BoxModelModuleError)

      expect(boxModels.get(created.id)).toMatchObject({
        companyId: 1,
        modelName: 'Carton 400 × 300 × 200',
        lengthMm: 400
      })
    })
  })

  describe('list', () => {
    it('orders by company name then model name and returns an exact total', () => {
      boxModels.create(model({ companyId: 2, modelName: 'zeta box' }))
      boxModels.create(model({ companyId: 1, modelName: 'Beta box' }))
      boxModels.create(model({ companyId: 1, modelName: 'alpha box' }))
      boxModels.create(model({ companyId: 2, modelName: 'Alpha box' }))

      const page = boxModels.list({ limit: 3, offset: 0 })
      expect(page.items.map((item) => `${item.companyName} / ${item.modelName}`)).toEqual([
        'Acme Packers / Alpha box',
        'Acme Packers / zeta box',
        'Northwind Packaging / alpha box'
      ])
      expect(page).toMatchObject({ total: 4, limit: 3, offset: 0 })

      const second = boxModels.list({ limit: 3, offset: 3 })
      expect(second.items.map((item) => item.modelName)).toEqual(['Beta box'])
      expect(second.total).toBe(4)
    })

    it('lists compact options ordered by company and model name', () => {
      const acme = boxModels.create(model({ companyId: 2, modelName: 'zeta box' }))
      const beta = boxModels.create(model({ companyId: 1, modelName: 'Beta box' }))
      const alpha = boxModels.create(model({ companyId: 1, modelName: 'alpha box' }))

      expect(boxModels.options()).toEqual([
        { id: acme.id, companyId: 2, modelName: 'zeta box' },
        { id: alpha.id, companyId: 1, modelName: 'alpha box' },
        { id: beta.id, companyId: 1, modelName: 'Beta box' }
      ])
    })

    it('returns summaries and uses documented defaults', () => {
      const created = boxModels.create(model())
      const page = boxModels.list({})
      expect(page).toMatchObject({ total: 1, limit: 25, offset: 0 })
      expect(page.items[0]).toEqual({
        id: created.id,
        companyId: created.companyId,
        companyName: created.companyName,
        modelName: created.modelName,
        lengthMm: created.lengthMm,
        widthMm: created.widthMm,
        heightMm: created.heightMm,
        flapMm: created.flapMm,
        ply: created.ply,
        fluteType: created.fluteType,
        ups: created.ups,
        boxRatePaise: created.boxRatePaise,
        updatedAt: created.updatedAt
      })
    })

    it('filters by company and searches a literal substring, trimming the search text', () => {
      boxModels.create(model({ companyId: 1, modelName: '100% Carton' }))
      boxModels.create(model({ companyId: 1, modelName: 'Box_Works' }))
      boxModels.create(model({ companyId: 1, modelName: 'BoxXWorks' }))
      boxModels.create(model({ companyId: 2, modelName: '100% Carton' }))

      expect(boxModels.list({ companyId: 1 }).items.map((item) => item.modelName)).toEqual([
        '100% Carton',
        'Box_Works',
        'BoxXWorks'
      ])
      expect(boxModels.list({ search: '  box_  ' }).items.map((item) => item.modelName)).toEqual([
        'Box_Works'
      ])
      expect(boxModels.list({ search: '100%' }).total).toBe(2)
      expect(boxModels.list({ companyId: 2, search: '100%' })).toMatchObject({
        total: 1,
        items: [{ companyId: 2, modelName: '100% Carton' }]
      })
      expect(boxModels.list({ companyId: 1, search: '100%' }).total).toBe(1)
      expect(boxModels.list({ search: 'missing' })).toMatchObject({ items: [], total: 0 })
    })

    it('returns an empty page for an unknown company filter', () => {
      boxModels.create(model())
      expect(boxModels.list({ companyId: 999 })).toMatchObject({
        items: [],
        total: 0,
        limit: 25,
        offset: 0
      })
    })

    it('rejects malformed list queries', () => {
      for (const query of [
        null,
        { companyId: 0 },
        { companyId: '1' },
        { limit: 0 },
        { limit: 101 },
        { limit: 1.5 },
        { offset: -1 },
        { offset: 1.5 },
        { search: 4 },
        { search: 'x'.repeat(121) },
        { owner: 'me' }
      ]) {
        expect(() => boxModels.list(query), JSON.stringify(query)).toThrowError(
          expect.objectContaining({ code: 'INVALID_INPUT' })
        )
      }
    })
  })

  describe('delete', () => {
    it('hard-deletes an unused box model', () => {
      const created = boxModels.create(model())
      expect(boxModels.delete(created.id)).toEqual({ id: created.id })
      expect(count(db, 'models')).toBe(0)
      expect(() => boxModels.get(created.id)).toThrowError(
        expect.objectContaining({ code: 'NOT_FOUND' })
      )
    })

    it('refuses to delete a box model referenced by a purchase order', () => {
      const created = boxModels.create(model())
      addPurchaseOrder(db, created.companyId, created.id)

      expect(() => boxModels.delete(created.id)).toThrowError(
        expect.objectContaining({
          code: 'MODEL_IN_USE',
          message: 'This box model has purchase orders and cannot be deleted.'
        })
      )
      expect(count(db, 'models')).toBe(1)
      expect(count(db, 'purchase_orders')).toBe(1)
    })

    it('rejects unknown and malformed ids', () => {
      expect(() => boxModels.delete(999)).toThrowError(
        expect.objectContaining({ code: 'NOT_FOUND' })
      )
      expect(() => boxModels.delete('1')).toThrowError(
        expect.objectContaining({ code: 'INVALID_INPUT' })
      )
    })
  })
})
