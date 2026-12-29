import type { CreditDetail, CreditListPage, CreditMode, CreditSummary } from '@shared/credit'
import type { AppDatabase } from '../../db/database'
import {
  CreditModuleError,
  parseCreateCreditInput,
  parseId,
  parseListQuery,
  parseUpdateCreditInput,
  type ParsedCreditFields,
  type ParsedListQuery
} from './credit-input'

interface CreditSummaryRow {
  id: number
  company_id: number
  company_name: string
  credit_date: string
  amount_paise: string
  mode: string
  reference_number: string | null
  created_at: string
}

interface CreditDetailRow extends CreditSummaryRow {
  notes: string | null
}

const CREDIT_COLUMNS = `
  cr.id,
  cr.company_id,
  c.name AS company_name,
  cr.credit_date,
  cr.amount_paise,
  cr.mode,
  cr.reference_number,
  cr.created_at
`

const SUMMARY_SELECT = `
  SELECT ${CREDIT_COLUMNS}
  FROM credits cr
  JOIN companies c ON c.id = cr.company_id
`

const DETAIL_SELECT = `
  SELECT ${CREDIT_COLUMNS}, cr.notes
  FROM credits cr
  JOIN companies c ON c.id = cr.company_id
`

const LIST_ORDER = 'ORDER BY cr.credit_date DESC, cr.id DESC'

const SEARCH_CONDITION = `(
  instr(c.name_normalized, lower(?)) > 0
  OR instr(lower(COALESCE(cr.reference_number, '')), lower(?)) > 0
)`

function modeFrom(value: string): CreditMode {
  return value === 'cash' ? 'cash' : 'bank'
}

function toSummary(row: CreditSummaryRow): CreditSummary {
  return {
    id: row.id,
    companyId: row.company_id,
    companyName: row.company_name,
    creditDate: row.credit_date,
    amountPaise: row.amount_paise,
    mode: modeFrom(row.mode),
    referenceNumber: row.reference_number,
    createdAt: row.created_at
  }
}

function toDetail(row: CreditDetailRow): CreditDetail {
  return {
    ...toSummary(row),
    notes: row.notes
  }
}

function hasSameFields(row: CreditDetailRow, fields: ParsedCreditFields): boolean {
  return (
    row.company_id === fields.companyId &&
    row.credit_date === fields.creditDate &&
    row.amount_paise === fields.amountPaise &&
    row.mode === fields.mode &&
    row.reference_number === fields.referenceNumber &&
    row.notes === fields.notes
  )
}

function notFound(): CreditModuleError {
  return new CreditModuleError('NOT_FOUND', 'This credit no longer exists.')
}

function companyNotFound(): CreditModuleError {
  return new CreditModuleError('COMPANY_NOT_FOUND', 'The selected company no longer exists.', {
    companyId: 'Select an existing company.'
  })
}

export type CreditModule = ReturnType<typeof createCreditModule>

/**
 * The credit feature's complete Main-process surface. It owns validation, SQL
 * and transaction boundaries for a Credit. Credits have no derived rows or
 * snapshots; the paise amount is stored exactly as validated.
 */
export function createCreditModule(db: AppDatabase) {
  const getDetailRow = db.prepare(`${DETAIL_SELECT} WHERE cr.id = ?`)
  const companyExists = db.prepare('SELECT 1 AS present FROM companies WHERE id = ?')
  const creditExists = db.prepare('SELECT 1 AS present FROM credits WHERE id = ?')

  const listAll = db.prepare(`${SUMMARY_SELECT} ${LIST_ORDER} LIMIT ? OFFSET ?`)
  const listMatching = db.prepare(
    `${SUMMARY_SELECT} WHERE ${SEARCH_CONDITION} ${LIST_ORDER} LIMIT ? OFFSET ?`
  )
  const listByCompany = db.prepare(
    `${SUMMARY_SELECT} WHERE cr.company_id = ? ${LIST_ORDER} LIMIT ? OFFSET ?`
  )
  const listByCompanyMatching = db.prepare(
    `${SUMMARY_SELECT}
     WHERE cr.company_id = ? AND ${SEARCH_CONDITION} ${LIST_ORDER} LIMIT ? OFFSET ?`
  )

  const countAll = db.prepare('SELECT COUNT(*) AS total FROM credits')
  const countMatching = db.prepare(`
    SELECT COUNT(*) AS total
    FROM credits cr
    JOIN companies c ON c.id = cr.company_id
    WHERE ${SEARCH_CONDITION}
  `)
  const countByCompany = db.prepare('SELECT COUNT(*) AS total FROM credits WHERE company_id = ?')
  const countByCompanyMatching = db.prepare(`
    SELECT COUNT(*) AS total
    FROM credits cr
    JOIN companies c ON c.id = cr.company_id
    WHERE cr.company_id = ? AND ${SEARCH_CONDITION}
  `)

  const insertCredit = db.prepare(`
    INSERT INTO credits (company_id, credit_date, amount_paise, mode, reference_number, notes)
    VALUES (?, ?, ?, ?, ?, ?)
  `)

  const updateCredit = db.prepare(`
    UPDATE credits
    SET company_id = ?, credit_date = ?, amount_paise = ?, mode = ?, reference_number = ?, notes = ?
    WHERE id = ?
  `)

  const deleteCredit = db.prepare('DELETE FROM credits WHERE id = ?')

  function readDetail(id: number): CreditDetail | undefined {
    const row = getDetailRow.get(id) as CreditDetailRow | undefined
    return row ? toDetail(row) : undefined
  }

  function assertCompanyExists(companyId: number): void {
    if (!companyExists.get(companyId)) {
      throw companyNotFound()
    }
  }

  const listTransaction = db.transaction((query: ParsedListQuery): CreditListPage => {
    const { companyId, search, limit, offset } = query
    let rows: CreditSummaryRow[]
    let totalRow: { total: number }

    if (companyId === null && search === '') {
      rows = listAll.all(limit, offset) as CreditSummaryRow[]
      totalRow = countAll.get() as { total: number }
    } else if (companyId === null) {
      rows = listMatching.all(search, search, limit, offset) as CreditSummaryRow[]
      totalRow = countMatching.get(search, search) as { total: number }
    } else if (search === '') {
      rows = listByCompany.all(companyId, limit, offset) as CreditSummaryRow[]
      totalRow = countByCompany.get(companyId) as { total: number }
    } else {
      rows = listByCompanyMatching.all(
        companyId,
        search,
        search,
        limit,
        offset
      ) as CreditSummaryRow[]
      totalRow = countByCompanyMatching.get(companyId, search, search) as { total: number }
    }

    return { items: rows.map(toSummary), total: totalRow.total, limit, offset }
  })

  const getTransaction = db.transaction((id: number): CreditDetail => {
    const detail = readDetail(id)
    if (!detail) {
      throw notFound()
    }
    return detail
  })

  const createTransaction = db.transaction((fields: ParsedCreditFields): CreditDetail => {
    assertCompanyExists(fields.companyId)

    const result = insertCredit.run(
      fields.companyId,
      fields.creditDate,
      fields.amountPaise,
      fields.mode,
      fields.referenceNumber,
      fields.notes
    )

    const created = readDetail(Number(result.lastInsertRowid))
    if (!created) {
      throw new Error('The credit was inserted but could not be read back.')
    }
    return created
  })

  const updateTransaction = db.transaction(
    (id: number, fields: ParsedCreditFields): CreditDetail => {
      const existingRow = getDetailRow.get(id) as CreditDetailRow | undefined
      if (!existingRow) {
        throw notFound()
      }
      assertCompanyExists(fields.companyId)

      if (hasSameFields(existingRow, fields)) {
        return toDetail(existingRow)
      }

      updateCredit.run(
        fields.companyId,
        fields.creditDate,
        fields.amountPaise,
        fields.mode,
        fields.referenceNumber,
        fields.notes,
        id
      )

      const updated = readDetail(id)
      if (!updated) {
        throw new Error('The credit was updated but could not be read back.')
      }
      return updated
    }
  )

  const deleteTransaction = db.transaction((id: number): { id: number } => {
    if (!creditExists.get(id)) {
      throw notFound()
    }
    deleteCredit.run(id)
    return { id }
  })

  return {
    list(input: unknown): CreditListPage {
      return listTransaction(parseListQuery(input))
    },

    get(input: unknown): CreditDetail {
      return getTransaction(parseId(input))
    },

    create(input: unknown): CreditDetail {
      const parsed = parseCreateCreditInput(input)
      return createTransaction.immediate(parsed)
    },

    update(input: unknown): CreditDetail {
      const parsed = parseUpdateCreditInput(input)
      return updateTransaction.immediate(parsed.id, parsed)
    },

    delete(input: unknown): { id: number } {
      return deleteTransaction.immediate(parseId(input))
    }
  }
}
