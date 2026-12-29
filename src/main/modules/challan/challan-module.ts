import type { ChallanDetail, ChallanListPage, ChallanSummary } from '@shared/challan'
import type { AppDatabase } from '../../db/database'
import {
  ChallanModuleError,
  parseCreateChallanInput,
  parseId,
  parseListQuery,
  parseUpdateChallanInput,
  type ParsedChallanFields,
  type ParsedListQuery
} from './challan-input'

interface ChallanSummaryRow {
  id: number
  challan_number: number
  challan_date: string
  company_id: number
  company_name: string
  created_at: string
}

interface ChallanDetailRow extends ChallanSummaryRow {
  notes: string | null
  pdf_path: string | null
}

const SUMMARY_SELECT = `
  SELECT
    ch.id,
    ch.challan_number,
    ch.challan_date,
    ch.company_id,
    c.name AS company_name,
    ch.created_at
  FROM challans ch
  JOIN companies c ON c.id = ch.company_id
`

const DETAIL_SELECT = `
  SELECT
    ch.id,
    ch.challan_number,
    ch.challan_date,
    ch.company_id,
    c.name AS company_name,
    ch.notes,
    ch.pdf_path,
    ch.created_at
  FROM challans ch
  JOIN companies c ON c.id = ch.company_id
`

const LIST_ORDER = 'ORDER BY ch.challan_date DESC, ch.id DESC'

const SEARCH_CONDITION = `(
  instr(c.name_normalized, lower(?)) > 0
  OR instr(CAST(ch.challan_number AS TEXT), ?) > 0
)`

function toSummary(row: ChallanSummaryRow): ChallanSummary {
  return {
    id: row.id,
    challanNumber: row.challan_number,
    challanDate: row.challan_date,
    companyId: row.company_id,
    companyName: row.company_name,
    createdAt: row.created_at
  }
}

function toDetail(row: ChallanDetailRow): ChallanDetail {
  return {
    ...toSummary(row),
    notes: row.notes,
    pdfPath: row.pdf_path
  }
}

function isChallanNumberViolation(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === 'SQLITE_CONSTRAINT_UNIQUE' &&
    'message' in error &&
    typeof error.message === 'string' &&
    error.message.includes('challans.challan_number')
  )
}

function notFound(): ChallanModuleError {
  return new ChallanModuleError('NOT_FOUND', 'This challan no longer exists.')
}

function companyNotFound(): ChallanModuleError {
  return new ChallanModuleError('COMPANY_NOT_FOUND', 'The selected company no longer exists.', {
    companyId: 'Select an existing company.'
  })
}

function challanNumberTaken(): ChallanModuleError {
  return new ChallanModuleError(
    'CHALLAN_NUMBER_TAKEN',
    'A challan with this number already exists.',
    { challanNumber: 'A challan with this number already exists.' }
  )
}

export type ChallanModule = ReturnType<typeof createChallanModule>

/**
 * The challan feature's complete Main-process surface. It owns validation,
 * SQL and transaction boundaries for a Challan. Stock ordering rows are kept
 * by the schema's insert/delete triggers, so no extra bookkeeping is needed.
 */
export function createChallanModule(db: AppDatabase) {
  const getDetailRow = db.prepare(`${DETAIL_SELECT} WHERE ch.id = ?`)
  const companyExists = db.prepare('SELECT 1 AS present FROM companies WHERE id = ?')

  const listAll = db.prepare(`${SUMMARY_SELECT} ${LIST_ORDER} LIMIT ? OFFSET ?`)
  const listMatching = db.prepare(
    `${SUMMARY_SELECT} WHERE ${SEARCH_CONDITION} ${LIST_ORDER} LIMIT ? OFFSET ?`
  )
  const listByCompany = db.prepare(
    `${SUMMARY_SELECT} WHERE ch.company_id = ? ${LIST_ORDER} LIMIT ? OFFSET ?`
  )
  const listByCompanyMatching = db.prepare(
    `${SUMMARY_SELECT}
     WHERE ch.company_id = ? AND ${SEARCH_CONDITION} ${LIST_ORDER} LIMIT ? OFFSET ?`
  )

  const countAll = db.prepare('SELECT COUNT(*) AS total FROM challans')
  const countMatching = db.prepare(`
    SELECT COUNT(*) AS total
    FROM challans ch
    JOIN companies c ON c.id = ch.company_id
    WHERE ${SEARCH_CONDITION}
  `)
  const countByCompany = db.prepare('SELECT COUNT(*) AS total FROM challans WHERE company_id = ?')
  const countByCompanyMatching = db.prepare(`
    SELECT COUNT(*) AS total
    FROM challans ch
    JOIN companies c ON c.id = ch.company_id
    WHERE ch.company_id = ? AND ${SEARCH_CONDITION}
  `)

  // snapshot_json stays at its '{}' default and pdf_path stays NULL until the
  // document gains line items or a PDF path. Editing never rewrites them.
  const insertChallan = db.prepare(`
    INSERT INTO challans (challan_number, challan_date, company_id, notes)
    VALUES (?, ?, ?, ?)
  `)

  const updateChallan = db.prepare(`
    UPDATE challans
    SET challan_number = ?, challan_date = ?, company_id = ?, notes = ?
    WHERE id = ?
  `)

  const deleteChallan = db.prepare('DELETE FROM challans WHERE id = ?')

  function readDetail(id: number): ChallanDetail | undefined {
    const row = getDetailRow.get(id) as ChallanDetailRow | undefined
    return row ? toDetail(row) : undefined
  }

  function assertCompanyExists(companyId: number): void {
    if (!companyExists.get(companyId)) {
      throw companyNotFound()
    }
  }

  const listTransaction = db.transaction((query: ParsedListQuery): ChallanListPage => {
    const { companyId, search, limit, offset } = query
    let rows: ChallanSummaryRow[]
    let totalRow: { total: number }

    if (companyId === null && search === '') {
      rows = listAll.all(limit, offset) as ChallanSummaryRow[]
      totalRow = countAll.get() as { total: number }
    } else if (companyId === null) {
      rows = listMatching.all(search, search, limit, offset) as ChallanSummaryRow[]
      totalRow = countMatching.get(search, search) as { total: number }
    } else if (search === '') {
      rows = listByCompany.all(companyId, limit, offset) as ChallanSummaryRow[]
      totalRow = countByCompany.get(companyId) as { total: number }
    } else {
      rows = listByCompanyMatching.all(
        companyId,
        search,
        search,
        limit,
        offset
      ) as ChallanSummaryRow[]
      totalRow = countByCompanyMatching.get(companyId, search, search) as { total: number }
    }

    return { items: rows.map(toSummary), total: totalRow.total, limit, offset }
  })

  const getTransaction = db.transaction((id: number): ChallanDetail => {
    const detail = readDetail(id)
    if (!detail) {
      throw notFound()
    }
    return detail
  })

  const createTransaction = db.transaction((fields: ParsedChallanFields): ChallanDetail => {
    assertCompanyExists(fields.companyId)

    const result = insertChallan.run(
      fields.challanNumber,
      fields.challanDate,
      fields.companyId,
      fields.notes
    )

    const created = readDetail(Number(result.lastInsertRowid))
    if (!created) {
      throw new Error('The challan was inserted but could not be read back.')
    }
    return created
  })

  const updateTransaction = db.transaction(
    (id: number, fields: ParsedChallanFields): ChallanDetail => {
      const existingRow = getDetailRow.get(id) as ChallanDetailRow | undefined
      if (!existingRow) {
        throw notFound()
      }
      assertCompanyExists(fields.companyId)

      const changed =
        fields.challanNumber !== existingRow.challan_number ||
        fields.challanDate !== existingRow.challan_date ||
        fields.companyId !== existingRow.company_id ||
        fields.notes !== existingRow.notes

      if (!changed) {
        return toDetail(existingRow)
      }

      updateChallan.run(
        fields.challanNumber,
        fields.challanDate,
        fields.companyId,
        fields.notes,
        id
      )

      const updated = readDetail(id)
      if (!updated) {
        throw new Error('The challan was updated but could not be read back.')
      }
      return updated
    }
  )

  const deleteTransaction = db.transaction((id: number): { id: number } => {
    const row = getDetailRow.get(id) as { id: number } | undefined
    if (!row) {
      throw notFound()
    }
    deleteChallan.run(id)
    return { id }
  })

  function withChallanNumberConflict<T>(operation: () => T): T {
    try {
      return operation()
    } catch (error) {
      if (isChallanNumberViolation(error)) {
        throw challanNumberTaken()
      }
      throw error
    }
  }

  return {
    list(input: unknown): ChallanListPage {
      return listTransaction(parseListQuery(input))
    },

    get(input: unknown): ChallanDetail {
      return getTransaction(parseId(input))
    },

    create(input: unknown): ChallanDetail {
      const parsed = parseCreateChallanInput(input)
      return withChallanNumberConflict(() => createTransaction.immediate(parsed))
    },

    update(input: unknown): ChallanDetail {
      const parsed = parseUpdateChallanInput(input)
      return withChallanNumberConflict(() => updateTransaction.immediate(parsed.id, parsed))
    },

    delete(input: unknown): { id: number } {
      return deleteTransaction.immediate(parseId(input))
    }
  }
}
