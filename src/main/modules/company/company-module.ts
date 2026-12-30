import type {
  CompanyCapabilities,
  CompanyDetail,
  CompanyListPage,
  CompanyOption,
  CompanySummary,
  OpeningBalanceDto
} from '@shared/company'
import type { AppDatabase } from '../../db/database'
import {
  CompanyModuleError,
  parseCreateCompanyInput,
  parseId,
  parseListQuery,
  parseUpdateCompanyInput,
  type ParsedListQuery
} from './company-input'

interface CompanyJoinedRow {
  id: number
  name: string
  created_at: string
  updated_at: string
  opening_amount_paise: string | null
  opening_direction: string | null
  opening_date: string | null
}

interface DependencyFlags {
  has_models: number
  has_purchase_orders: number
  has_challans: number
  has_credits: number
}

const COMPANY_SELECT = `
  SELECT
    c.id,
    c.name,
    c.created_at,
    c.updated_at,
    ob.amount_paise AS opening_amount_paise,
    ob.direction AS opening_direction,
    ob.opening_date AS opening_date
  FROM companies c
  LEFT JOIN company_opening_balances ob ON ob.company_id = c.id
`

function openingFromRow(row: CompanyJoinedRow): OpeningBalanceDto | null {
  if (row.opening_amount_paise === null || row.opening_direction === null) {
    return null
  }
  return {
    amountPaise: row.opening_amount_paise,
    direction: row.opening_direction as OpeningBalanceDto['direction'],
    openingDate: row.opening_date
  }
}

function toSummary(row: CompanyJoinedRow): CompanySummary {
  return {
    id: row.id,
    name: row.name,
    openingBalance: openingFromRow(row),
    createdAt: row.created_at,
    updatedAt: row.updated_at
  }
}

/** Compares stored amount text numerically; legacy rows may have leading zeros. */
function normalisePaise(amount: string): string {
  return amount.replace(/^0+(?=\d)/, '')
}

function balancesEqual(
  existing: OpeningBalanceDto | null,
  wanted: OpeningBalanceDto | null
): boolean {
  if (existing === null || wanted === null) {
    return existing === wanted
  }
  return (
    normalisePaise(existing.amountPaise) === normalisePaise(wanted.amountPaise) &&
    existing.direction === wanted.direction &&
    existing.openingDate === wanted.openingDate
  )
}

function capabilitiesFrom(flags: DependencyFlags): CompanyCapabilities {
  const hasFinancialActivity =
    flags.has_purchase_orders === 1 || flags.has_challans === 1 || flags.has_credits === 1
  const hasAnyDependency = hasFinancialActivity || flags.has_models === 1
  return {
    canEditOpeningBalance: !hasFinancialActivity,
    canDelete: !hasAnyDependency
  }
}

function isCompanyNameViolation(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === 'SQLITE_CONSTRAINT_UNIQUE' &&
    'message' in error &&
    typeof error.message === 'string' &&
    error.message.includes('companies.name_normalized')
  )
}

function nameTaken(): CompanyModuleError {
  return new CompanyModuleError('NAME_TAKEN', 'A company with this name already exists.', {
    name: 'A company with this name already exists.'
  })
}

function notFound(): CompanyModuleError {
  return new CompanyModuleError('NOT_FOUND', 'This company no longer exists.')
}

function companyInUse(): CompanyModuleError {
  return new CompanyModuleError(
    'COMPANY_IN_USE',
    'This company has related records and cannot be deleted.'
  )
}

function openingBalanceLocked(): CompanyModuleError {
  return new CompanyModuleError(
    'OPENING_BALANCE_LOCKED',
    'Opening balance cannot be changed once the company has purchase orders, challans or credits.'
  )
}

export type CompanyModule = ReturnType<typeof createCompanyModule>

/**
 * The company feature's complete Main-process surface. It owns validation,
 * SQL and the transaction boundaries for a company and its opening balance.
 */
export function createCompanyModule(db: AppDatabase) {
  const getCompanyRow = db.prepare(`${COMPANY_SELECT} WHERE c.id = ?`)
  const listOptions = db.prepare('SELECT id, name FROM companies ORDER BY name_normalized, id')
  const listAll = db.prepare(`${COMPANY_SELECT} ORDER BY c.name_normalized, c.id LIMIT ? OFFSET ?`)
  const listMatching = db.prepare(
    `${COMPANY_SELECT}
     WHERE instr(c.name_normalized, lower(?)) > 0
     ORDER BY c.name_normalized, c.id LIMIT ? OFFSET ?`
  )
  const countAll = db.prepare('SELECT COUNT(*) AS total FROM companies')
  const countMatching = db.prepare(
    'SELECT COUNT(*) AS total FROM companies WHERE instr(name_normalized, lower(?)) > 0'
  )
  const dependencyFlags = db.prepare(`
    SELECT
      EXISTS (SELECT 1 FROM models WHERE company_id = ?) AS has_models,
      EXISTS (SELECT 1 FROM purchase_orders WHERE company_id = ?) AS has_purchase_orders,
      EXISTS (SELECT 1 FROM challans WHERE company_id = ?) AS has_challans,
      EXISTS (SELECT 1 FROM credits WHERE company_id = ?) AS has_credits
  `)
  const insertCompany = db.prepare('INSERT INTO companies (name) VALUES (?)')
  const updateCompanyName = db.prepare(
    "UPDATE companies SET name = ?, updated_at = datetime('now') WHERE id = ?"
  )
  const insertOpening = db.prepare(
    `INSERT INTO company_opening_balances (company_id, amount_paise, direction, opening_date)
     VALUES (?, ?, ?, ?)`
  )
  const updateOpening = db.prepare(
    `UPDATE company_opening_balances
     SET amount_paise = ?, direction = ?, opening_date = ?
     WHERE company_id = ?`
  )
  const deleteOpening = db.prepare('DELETE FROM company_opening_balances WHERE company_id = ?')
  const deleteCompany = db.prepare('DELETE FROM companies WHERE id = ?')

  function readFlags(id: number): DependencyFlags {
    return dependencyFlags.get(id, id, id, id) as DependencyFlags
  }

  function readDetail(id: number): CompanyDetail | undefined {
    const row = getCompanyRow.get(id) as CompanyJoinedRow | undefined
    if (!row) {
      return undefined
    }
    return { ...toSummary(row), capabilities: capabilitiesFrom(readFlags(id)) }
  }

  const listTransaction = db.transaction((query: ParsedListQuery): CompanyListPage => {
    const { search, limit, offset } = query
    const rows = (
      search === '' ? listAll.all(limit, offset) : listMatching.all(search, limit, offset)
    ) as CompanyJoinedRow[]
    const totalRow = (search === '' ? countAll.get() : countMatching.get(search)) as {
      total: number
    }

    return { items: rows.map(toSummary), total: totalRow.total, limit, offset }
  })

  const getTransaction = db.transaction((id: number): CompanyDetail => {
    const detail = readDetail(id)
    if (!detail) {
      throw notFound()
    }
    return detail
  })

  const createTransaction = db.transaction(
    (name: string, openingBalance: OpeningBalanceDto | null): CompanyDetail => {
      const result = insertCompany.run(name)
      const id = Number(result.lastInsertRowid)
      if (openingBalance) {
        insertOpening.run(
          id,
          openingBalance.amountPaise,
          openingBalance.direction,
          openingBalance.openingDate
        )
      }
      const created = readDetail(id)
      if (!created) {
        throw new Error('The company was inserted but could not be read back.')
      }
      return created
    }
  )

  const updateTransaction = db.transaction(
    (id: number, name: string, openingBalance: OpeningBalanceDto | null): CompanyDetail => {
      const row = getCompanyRow.get(id) as CompanyJoinedRow | undefined
      if (!row) {
        throw notFound()
      }

      const existingBalance = openingFromRow(row)
      const nameChanged = name !== row.name
      const balanceChanged = !balancesEqual(existingBalance, openingBalance)

      const flags = balanceChanged ? readFlags(id) : undefined
      if (
        flags &&
        (flags.has_purchase_orders === 1 || flags.has_challans === 1 || flags.has_credits === 1)
      ) {
        throw openingBalanceLocked()
      }
      if (!nameChanged && !balanceChanged) {
        return { ...toSummary(row), capabilities: capabilitiesFrom(flags ?? readFlags(id)) }
      }

      updateCompanyName.run(name, id)

      if (balanceChanged) {
        if (openingBalance === null) {
          deleteOpening.run(id)
        } else if (existingBalance === null) {
          insertOpening.run(
            id,
            openingBalance.amountPaise,
            openingBalance.direction,
            openingBalance.openingDate
          )
        } else {
          updateOpening.run(
            openingBalance.amountPaise,
            openingBalance.direction,
            openingBalance.openingDate,
            id
          )
        }
      }

      const updated = readDetail(id)
      if (!updated) {
        throw new Error('The company was updated but could not be read back.')
      }
      return updated
    }
  )

  const deleteTransaction = db.transaction((id: number): { id: number } => {
    const row = getCompanyRow.get(id) as CompanyJoinedRow | undefined
    if (!row) {
      throw notFound()
    }
    const flags = readFlags(id)
    if (
      flags.has_models === 1 ||
      flags.has_purchase_orders === 1 ||
      flags.has_challans === 1 ||
      flags.has_credits === 1
    ) {
      throw companyInUse()
    }
    deleteCompany.run(id)
    return { id }
  })

  function withNameConflict<T>(operation: () => T): T {
    try {
      return operation()
    } catch (error) {
      if (isCompanyNameViolation(error)) {
        throw nameTaken()
      }
      throw error
    }
  }

  return {
    list(input: unknown): CompanyListPage {
      return listTransaction(parseListQuery(input))
    },

    options(): CompanyOption[] {
      return listOptions.all() as CompanyOption[]
    },

    get(input: unknown): CompanyDetail {
      return getTransaction(parseId(input))
    },

    create(input: unknown): CompanyDetail {
      const parsed = parseCreateCompanyInput(input)
      return withNameConflict(() => createTransaction.immediate(parsed.name, parsed.openingBalance))
    },

    update(input: unknown): CompanyDetail {
      const parsed = parseUpdateCompanyInput(input)
      return withNameConflict(() =>
        updateTransaction.immediate(parsed.id, parsed.name, parsed.openingBalance)
      )
    },

    delete(input: unknown): { id: number } {
      return deleteTransaction.immediate(parseId(input))
    }
  }
}
