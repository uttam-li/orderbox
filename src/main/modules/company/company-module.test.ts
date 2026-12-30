import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { openDatabase, type AppDatabase } from '../../db/database'
import { runMigrations } from '../../db/migrate'
import { migrations } from '../../db/migrations'
import { CompanyModuleError } from './company-input'
import { createCompanyModule, type CompanyModule } from './company-module'

type Opening = {
  amountPaise: string
  direction: 'owed' | 'advance'
  openingDate: string | null
}

const BALANCE: Opening = {
  amountPaise: '1250050',
  direction: 'owed',
  openingDate: '2026-04-01'
}

function count(db: AppDatabase, table: string): number {
  return (db.prepare(`SELECT COUNT(*) AS total FROM ${table}`).get() as { total: number }).total
}

function addModel(db: AppDatabase, companyId: number, name = 'Box A'): number {
  const result = db
    .prepare(
      `INSERT INTO models (
         company_id, model_name, length_mm, width_mm, height_mm, flap_mm,
         top_paper, flute_paper, bottom_paper, ply, ups,
         paper_rate_paise, liner_rate_paise, box_rate_paise
       ) VALUES (?, ?, 100, 80, 60, 30, 1.5, 1.2, 1.5, 3, 4, '5000', '4500', '12000')`
    )
    .run(companyId, name)
  return Number(result.lastInsertRowid)
}

let poNumber = 0
function addPurchaseOrder(db: AppDatabase, companyId: number): void {
  const modelId = addModel(db, companyId, `PO Box ${poNumber + 1}`)
  poNumber += 1
  db.prepare(
    `INSERT INTO purchase_orders (po_number, po_date, company_id, model_id, box_order, snapshot_json)
     VALUES (?, '2026-05-01', ?, ?, 100, '{}')`
  ).run(poNumber, companyId, modelId)
}

function addChallan(db: AppDatabase, companyId: number): void {
  db.prepare(
    "INSERT INTO challans (challan_number, challan_date, company_id) VALUES (?, '2026-05-02', ?)"
  ).run(companyId, companyId)
}

function addCredit(db: AppDatabase, companyId: number): void {
  db.prepare(
    "INSERT INTO credits (company_id, credit_date, amount_paise, mode) VALUES (?, '2026-05-03', '50000', 'cash')"
  ).run(companyId)
}

describe('company module', () => {
  let db: AppDatabase
  let companies: CompanyModule

  beforeEach(() => {
    poNumber = 0
    db = openDatabase(':memory:')
    runMigrations(db, migrations)
    companies = createCompanyModule(db)
  })

  afterEach(() => {
    db.close()
  })

  describe('create and read', () => {
    it('creates a company without an opening balance and trims its name', () => {
      const created = companies.create({ name: '  Northwind Packaging  ', openingBalance: null })

      expect(created).toMatchObject({
        name: 'Northwind Packaging',
        openingBalance: null,
        capabilities: { canEditOpeningBalance: true, canDelete: true }
      })
      expect(created.id).toBeGreaterThan(0)
      expect(created.createdAt).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/)
      expect(companies.get(created.id)).toEqual(created)
      expect(count(db, 'company_opening_balances')).toBe(0)
    })

    it('stores a complete opening balance atomically with the company', () => {
      const created = companies.create({ name: 'Acme', openingBalance: BALANCE })

      expect(created.openingBalance).toEqual(BALANCE)
      const stored = db
        .prepare(
          'SELECT amount_paise, direction, opening_date FROM company_opening_balances WHERE company_id = ?'
        )
        .get(created.id)
      expect(stored).toEqual({
        amount_paise: '1250050',
        direction: 'owed',
        opening_date: '2026-04-01'
      })
    })

    it('supports an opening balance without a date', () => {
      const opening = { ...BALANCE, openingDate: null }
      expect(companies.create({ name: 'Acme', openingBalance: opening }).openingBalance).toEqual(
        opening
      )
    })

    it('rejects an unknown company id', () => {
      expect(() => companies.get(999)).toThrowError(expect.objectContaining({ code: 'NOT_FOUND' }))
      expect(() => companies.get(0)).toThrowError(
        expect.objectContaining({ code: 'INVALID_INPUT' })
      )
    })

    it('rejects malformed company fields without writing anything', () => {
      const cases: unknown[] = [
        null,
        {},
        { name: 'Acme' },
        { name: '   ', openingBalance: null },
        { name: 7, openingBalance: null },
        { name: 'x'.repeat(121), openingBalance: null },
        { name: 'Acme', openingBalance: null, extra: true },
        {
          name: 'Acme',
          openingBalance: { amountPaise: '0', direction: 'owed', openingDate: null }
        },
        {
          name: 'Acme',
          openingBalance: { amountPaise: '12.50', direction: 'owed', openingDate: null }
        },
        {
          name: 'Acme',
          openingBalance: { amountPaise: '100', direction: 'credit', openingDate: null }
        },
        {
          name: 'Acme',
          openingBalance: { amountPaise: '100', direction: 'owed', openingDate: '2026-02-30' }
        },
        {
          name: 'Acme',
          openingBalance: { amountPaise: '100', direction: 'owed', openingDate: '01-04-2026' }
        },
        {
          name: 'Acme',
          openingBalance: { amountPaise: '100', direction: 'owed', openingDate: null, note: 'x' }
        }
      ]

      for (const input of cases) {
        expect(() => companies.create(input)).toThrowError(CompanyModuleError)
      }
      expect(count(db, 'companies')).toBe(0)
      expect(count(db, 'company_opening_balances')).toBe(0)
    })

    it('reports field errors together so the form can highlight each field', () => {
      let error: unknown
      try {
        companies.create({
          name: '',
          openingBalance: { amountPaise: 'nope', direction: 'sideways', openingDate: 'soon' }
        })
      } catch (caught) {
        error = caught
      }

      expect(error).toBeInstanceOf(CompanyModuleError)
      expect((error as CompanyModuleError).fieldErrors).toEqual({
        name: 'Company name is required.',
        openingBalance: 'Enter a positive amount in paise, such as 125000.',
        direction: 'Choose whether the company owes you or holds an advance.',
        openingDate: 'Enter a real date in YYYY-MM-DD format.'
      })
    })

    it('rejects duplicate names ignoring case and surrounding spaces', () => {
      companies.create({ name: 'Acme Packers', openingBalance: BALANCE })

      expect(() =>
        companies.create({ name: '  ACME packers ', openingBalance: null })
      ).toThrowError(
        expect.objectContaining({
          code: 'NAME_TAKEN',
          fieldErrors: { name: 'A company with this name already exists.' }
        })
      )
      expect(count(db, 'companies')).toBe(1)
      expect(count(db, 'company_opening_balances')).toBe(1)
    })
  })

  describe('update', () => {
    it('replaces the name and opening balance as one aggregate', () => {
      const created = companies.create({ name: 'Acme', openingBalance: null })
      const updated = companies.update({
        id: created.id,
        name: 'Acme Packaging',
        openingBalance: BALANCE
      })

      expect(updated.name).toBe('Acme Packaging')
      expect(updated.openingBalance).toEqual(BALANCE)
      expect(companies.get(created.id)).toEqual(updated)
    })

    it('removes an opening balance when null is submitted', () => {
      const created = companies.create({ name: 'Acme', openingBalance: BALANCE })
      const updated = companies.update({ id: created.id, name: 'Acme', openingBalance: null })

      expect(updated.openingBalance).toBeNull()
      expect(count(db, 'company_opening_balances')).toBe(0)
    })

    it('does not rewrite an unchanged company', () => {
      const created = companies.create({ name: 'Acme', openingBalance: BALANCE })
      db.prepare("UPDATE companies SET updated_at = '2000-01-01 00:00:00' WHERE id = ?").run(
        created.id
      )

      const unchanged = companies.update({ id: created.id, name: 'Acme', openingBalance: BALANCE })
      expect(unchanged.updatedAt).toBe('2000-01-01 00:00:00')

      const renamed = companies.update({ id: created.id, name: 'Acme 2', openingBalance: BALANCE })
      expect(renamed.updatedAt).not.toBe('2000-01-01 00:00:00')
    })

    it('treats numerically equal legacy paise text as unchanged', () => {
      const created = companies.create({ name: 'Acme', openingBalance: BALANCE })
      db.prepare(
        "UPDATE company_opening_balances SET amount_paise = '001250050' WHERE company_id = ?"
      ).run(created.id)
      db.prepare("UPDATE companies SET updated_at = '2000-01-01 00:00:00' WHERE id = ?").run(
        created.id
      )

      const updated = companies.update({ id: created.id, name: 'Acme', openingBalance: BALANCE })
      expect(updated.updatedAt).toBe('2000-01-01 00:00:00')
    })

    it('allows changing only the opening balance and bumps updated_at', () => {
      const created = companies.create({ name: 'Acme', openingBalance: null })
      db.prepare("UPDATE companies SET updated_at = '2000-01-01 00:00:00' WHERE id = ?").run(
        created.id
      )

      const updated = companies.update({
        id: created.id,
        name: 'Acme',
        openingBalance: { ...BALANCE, direction: 'advance', openingDate: null }
      })
      expect(updated.openingBalance).toEqual({
        ...BALANCE,
        direction: 'advance',
        openingDate: null
      })
      expect(updated.updatedAt).not.toBe('2000-01-01 00:00:00')
    })

    it('allows changing only the casing of the same company name', () => {
      const created = companies.create({ name: 'Acme Packers', openingBalance: null })
      expect(
        companies.update({ id: created.id, name: 'ACME PACKERS', openingBalance: null }).name
      ).toBe('ACME PACKERS')
    })

    it('rejects a rename that collides with another company and preserves both records', () => {
      const acme = companies.create({ name: 'Acme', openingBalance: BALANCE })
      const beta = companies.create({ name: 'Beta', openingBalance: null })

      expect(() =>
        companies.update({
          id: beta.id,
          name: ' acme ',
          openingBalance: { ...BALANCE, amountPaise: '99' }
        })
      ).toThrowError(expect.objectContaining({ code: 'NAME_TAKEN' }))

      expect(companies.get(acme.id).openingBalance).toEqual(BALANCE)
      expect(companies.get(beta.id)).toMatchObject({ name: 'Beta', openingBalance: null })
    })

    it('rejects an unknown id and invalid input', () => {
      expect(() => companies.update({ id: 999, name: 'Acme', openingBalance: null })).toThrowError(
        expect.objectContaining({ code: 'NOT_FOUND' })
      )
      expect(() =>
        companies.update({ id: 1, name: 'Acme', openingBalance: null, expectedVersion: 1 })
      ).toThrowError(expect.objectContaining({ code: 'INVALID_INPUT' }))
    })

    it.each(['purchaseOrders', 'challans', 'credits'] as const)(
      'locks opening balance changes after financial activity (%s) but still allows a rename',
      (kind) => {
        const created = companies.create({ name: 'Acme', openingBalance: BALANCE })
        if (kind === 'purchaseOrders') {
          addPurchaseOrder(db, created.id)
        } else if (kind === 'challans') {
          addChallan(db, created.id)
        } else {
          addCredit(db, created.id)
        }

        expect(companies.get(created.id).capabilities).toEqual({
          canEditOpeningBalance: false,
          canDelete: false
        })

        for (const balance of [
          { ...BALANCE, amountPaise: '999' },
          { ...BALANCE, direction: 'advance' as const },
          null
        ]) {
          expect(() =>
            companies.update({ id: created.id, name: 'Acme', openingBalance: balance })
          ).toThrowError(expect.objectContaining({ code: 'OPENING_BALANCE_LOCKED' }))
        }
        expect(companies.get(created.id).openingBalance).toEqual(BALANCE)

        const renamed = companies.update({
          id: created.id,
          name: 'Acme Packaging',
          openingBalance: BALANCE
        })
        expect(renamed.name).toBe('Acme Packaging')
        expect(renamed.openingBalance).toEqual(BALANCE)

        expect(() =>
          companies.update({ id: created.id, name: 'Acme Packaging', openingBalance: null })
        ).toThrowError(expect.objectContaining({ code: 'OPENING_BALANCE_LOCKED' }))

        const withoutBalance = companies.create({ name: 'Empty Co', openingBalance: null })
        addChallan(db, withoutBalance.id)
        expect(() =>
          companies.update({ id: withoutBalance.id, name: 'Empty Co', openingBalance: BALANCE })
        ).toThrowError(expect.objectContaining({ code: 'OPENING_BALANCE_LOCKED' }))
      }
    )

    it('does not lock the opening balance for a company that only has box models', () => {
      const created = companies.create({ name: 'Acme', openingBalance: null })
      addModel(db, created.id)

      expect(companies.get(created.id).capabilities).toEqual({
        canEditOpeningBalance: true,
        canDelete: false
      })
      expect(
        companies.update({ id: created.id, name: 'Acme', openingBalance: BALANCE }).openingBalance
      ).toEqual(BALANCE)
    })
  })

  describe('list', () => {
    it('orders names case-insensitively and returns an exact total', () => {
      companies.create({ name: 'zeta', openingBalance: null })
      companies.create({ name: 'Alpha', openingBalance: BALANCE })
      companies.create({ name: 'beta', openingBalance: null })

      const page = companies.list({ limit: 2, offset: 0 })
      expect(page.items.map((item) => item.name)).toEqual(['Alpha', 'beta'])
      expect(page.total).toBe(3)
      expect(page.limit).toBe(2)
      expect(page.offset).toBe(0)

      const second = companies.list({ limit: 2, offset: 2 })
      expect(second.items.map((item) => item.name)).toEqual(['zeta'])
      expect(second.total).toBe(3)
    })

    it('uses the documented defaults and returns opening balances', () => {
      companies.create({ name: 'Acme', openingBalance: BALANCE })
      const page = companies.list({})
      expect(page).toMatchObject({ total: 1, limit: 25, offset: 0 })
      expect(page.items[0]?.openingBalance).toEqual(BALANCE)
    })

    it('returns every company as an option ordered case-insensitively', () => {
      const zeta = companies.create({ name: 'zeta', openingBalance: null })
      const acme = companies.create({ name: 'Acme', openingBalance: BALANCE })
      const beta = companies.create({ name: 'beta', openingBalance: null })

      expect(companies.options()).toEqual([
        { id: acme.id, name: 'Acme' },
        { id: beta.id, name: 'beta' },
        { id: zeta.id, name: 'zeta' }
      ])
    })

    it('searches a literal substring, trimming the search text', () => {
      companies.create({ name: '100% Packaging', openingBalance: null })
      companies.create({ name: 'Box_Works', openingBalance: null })
      companies.create({ name: 'BoxXWorks', openingBalance: null })
      companies.create({ name: 'Acme', openingBalance: null })

      expect(companies.list({ search: '  box_  ' }).items.map((item) => item.name)).toEqual([
        'Box_Works'
      ])
      expect(companies.list({ search: '100%' }).total).toBe(1)
      expect(companies.list({ search: 'acme' }).items.map((item) => item.name)).toEqual(['Acme'])
      expect(companies.list({ search: 'missing' })).toMatchObject({ items: [], total: 0 })
    })

    it('rejects malformed list queries', () => {
      for (const query of [
        null,
        { limit: 0 },
        { limit: 101 },
        { limit: 1.5 },
        { offset: -1 },
        { search: 4 },
        { search: 'x'.repeat(121) },
        { owner: 'me' }
      ]) {
        expect(() => companies.list(query)).toThrowError(
          expect.objectContaining({ code: 'INVALID_INPUT' })
        )
      }
    })
  })

  describe('delete', () => {
    it('hard-deletes an unused company and its opening balance', () => {
      const created = companies.create({ name: 'Acme', openingBalance: BALANCE })
      expect(companies.delete(created.id)).toEqual({ id: created.id })
      expect(count(db, 'companies')).toBe(0)
      expect(count(db, 'company_opening_balances')).toBe(0)
      expect(() => companies.get(created.id)).toThrowError(
        expect.objectContaining({ code: 'NOT_FOUND' })
      )
    })

    it.each(['model', 'purchaseOrder', 'challan', 'credit'] as const)(
      'refuses to delete a company with a %s and leaves every row intact',
      (kind) => {
        const created = companies.create({ name: 'Acme', openingBalance: BALANCE })
        if (kind === 'model') {
          addModel(db, created.id)
        } else if (kind === 'purchaseOrder') {
          addPurchaseOrder(db, created.id)
        } else if (kind === 'challan') {
          addChallan(db, created.id)
        } else {
          addCredit(db, created.id)
        }

        const before = {
          companies: count(db, 'companies'),
          models: count(db, 'models'),
          purchaseOrders: count(db, 'purchase_orders'),
          challans: count(db, 'challans'),
          credits: count(db, 'credits'),
          balances: count(db, 'company_opening_balances')
        }

        expect(() => companies.delete(created.id)).toThrowError(
          expect.objectContaining({ code: 'COMPANY_IN_USE' })
        )

        expect({
          companies: count(db, 'companies'),
          models: count(db, 'models'),
          purchaseOrders: count(db, 'purchase_orders'),
          challans: count(db, 'challans'),
          credits: count(db, 'credits'),
          balances: count(db, 'company_opening_balances')
        }).toEqual(before)
        expect(companies.get(created.id).openingBalance).toEqual(BALANCE)
      }
    )

    it('rejects unknown and malformed ids', () => {
      expect(() => companies.delete(999)).toThrowError(
        expect.objectContaining({ code: 'NOT_FOUND' })
      )
      expect(() => companies.delete('1')).toThrowError(
        expect.objectContaining({ code: 'INVALID_INPUT' })
      )
    })
  })
})
