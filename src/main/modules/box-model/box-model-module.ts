import type {
  BoxModelDetail,
  BoxModelFluteType,
  BoxModelListPage,
  BoxModelOption,
  BoxModelSpec,
  BoxModelSummary
} from '@shared/box-model'
import type { CalculationMode } from '@shared/box-model-calculation'
import type { AppDatabase } from '../../db/database'
import {
  BoxModelModuleError,
  parseCreateBoxModelInput,
  parseId,
  parseListQuery,
  parseUpdateBoxModelInput,
  type ParsedListQuery
} from './box-model-input'

interface BoxModelDetailRow {
  id: number
  company_id: number
  company_name: string
  model_name: string
  length_mm: number
  width_mm: number
  height_mm: number
  flap_mm: number
  top_paper: number
  flute_paper: number
  bottom_paper: number
  ply: number
  ups: number
  paper_rate_paise: string
  liner_rate_paise: string
  box_rate_paise: string
  conversion_rate: number
  printing: number
  lamination: number
  calculation_mode: string
  manual_decal_inch: number | null
  manual_cutting_inch: number | null
  notes: string | null
  paper_notes: string | null
  flute_type: string
  created_at: string
  updated_at: string
  has_purchase_orders: number
}

interface BoxModelSummaryRow {
  id: number
  company_id: number
  company_name: string
  model_name: string
  length_mm: number
  width_mm: number
  height_mm: number
  flap_mm: number
  ply: number
  flute_type: string
  ups: number
  box_rate_paise: string
  updated_at: string
}

interface BoxModelOptionRow {
  id: number
  company_id: number
  model_name: string
}

const SUMMARY_SELECT = `
  SELECT
    m.id,
    m.company_id,
    c.name AS company_name,
    m.model_name,
    m.length_mm,
    m.width_mm,
    m.height_mm,
    m.flap_mm,
    m.ply,
    m.flute_type,
    m.ups,
    m.box_rate_paise,
    m.updated_at
  FROM models m
  JOIN companies c ON c.id = m.company_id
`

const DETAIL_SELECT = `
  SELECT
    m.id,
    m.company_id,
    c.name AS company_name,
    m.model_name,
    m.length_mm,
    m.width_mm,
    m.height_mm,
    m.flap_mm,
    m.top_paper,
    m.flute_paper,
    m.bottom_paper,
    m.ply,
    m.ups,
    m.paper_rate_paise,
    m.liner_rate_paise,
    m.box_rate_paise,
    m.conversion_rate,
    m.printing,
    m.lamination,
    m.calculation_mode,
    m.manual_decal_inch,
    m.manual_cutting_inch,
    m.notes,
    m.paper_notes,
    m.flute_type,
    m.created_at,
    m.updated_at,
    CASE
      WHEN EXISTS (SELECT 1 FROM purchase_orders po WHERE po.model_id = m.id) THEN 1
      ELSE 0
    END AS has_purchase_orders
  FROM models m
  JOIN companies c ON c.id = m.company_id
`

const LIST_ORDER = 'ORDER BY c.name_normalized, m.model_name_normalized, m.id'

function fluteTypeFrom(value: string): BoxModelFluteType {
  return value === 'E' ? 'E' : 'N'
}

function calculationModeFrom(value: string): CalculationMode {
  return value === 'manual' ? 'manual' : 'auto'
}

function toSummary(row: BoxModelSummaryRow): BoxModelSummary {
  return {
    id: row.id,
    companyId: row.company_id,
    companyName: row.company_name,
    modelName: row.model_name,
    lengthMm: row.length_mm,
    widthMm: row.width_mm,
    heightMm: row.height_mm,
    flapMm: row.flap_mm,
    ply: row.ply as BoxModelSummary['ply'],
    fluteType: fluteTypeFrom(row.flute_type),
    ups: row.ups,
    boxRatePaise: row.box_rate_paise,
    updatedAt: row.updated_at
  }
}

function toDetail(row: BoxModelDetailRow): BoxModelDetail {
  const calculationMode = calculationModeFrom(row.calculation_mode)
  // Hidden manual inches are not part of an auto-mode specification.
  const manualDecalInch = calculationMode === 'manual' ? row.manual_decal_inch : null
  const manualCuttingInch = calculationMode === 'manual' ? row.manual_cutting_inch : null
  return {
    id: row.id,
    companyId: row.company_id,
    companyName: row.company_name,
    modelName: row.model_name,
    lengthMm: row.length_mm,
    widthMm: row.width_mm,
    heightMm: row.height_mm,
    flapMm: row.flap_mm,
    topPaper: row.top_paper,
    flutePaper: row.flute_paper,
    bottomPaper: row.bottom_paper,
    ply: row.ply as BoxModelDetail['ply'],
    ups: row.ups,
    paperRatePaise: row.paper_rate_paise,
    linerRatePaise: row.liner_rate_paise,
    boxRatePaise: row.box_rate_paise,
    conversionRate: row.conversion_rate,
    printing: row.printing,
    lamination: row.lamination,
    calculationMode,
    manualDecalInch,
    manualCuttingInch,
    notes: row.notes,
    paperNotes: row.paper_notes,
    fluteType: fluteTypeFrom(row.flute_type),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    capabilities: { canDelete: row.has_purchase_orders !== 1 }
  }
}

function normalisePaise(amount: string): string {
  return amount.replace(/^0+(?=\d)/, '')
}

function specsEqual(existing: BoxModelSpec, wanted: BoxModelSpec): boolean {
  return (
    existing.modelName === wanted.modelName &&
    existing.lengthMm === wanted.lengthMm &&
    existing.widthMm === wanted.widthMm &&
    existing.heightMm === wanted.heightMm &&
    existing.flapMm === wanted.flapMm &&
    existing.topPaper === wanted.topPaper &&
    existing.flutePaper === wanted.flutePaper &&
    existing.bottomPaper === wanted.bottomPaper &&
    existing.ply === wanted.ply &&
    existing.ups === wanted.ups &&
    normalisePaise(existing.paperRatePaise) === normalisePaise(wanted.paperRatePaise) &&
    normalisePaise(existing.linerRatePaise) === normalisePaise(wanted.linerRatePaise) &&
    normalisePaise(existing.boxRatePaise) === normalisePaise(wanted.boxRatePaise) &&
    existing.conversionRate === wanted.conversionRate &&
    existing.printing === wanted.printing &&
    existing.lamination === wanted.lamination &&
    existing.calculationMode === wanted.calculationMode &&
    existing.manualDecalInch === wanted.manualDecalInch &&
    existing.manualCuttingInch === wanted.manualCuttingInch &&
    existing.notes === wanted.notes &&
    existing.paperNotes === wanted.paperNotes &&
    existing.fluteType === wanted.fluteType
  )
}

function isModelNameViolation(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === 'SQLITE_CONSTRAINT_UNIQUE' &&
    'message' in error &&
    typeof error.message === 'string' &&
    error.message.includes('models.model_name_normalized')
  )
}

function isForeignKeyViolation(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === 'SQLITE_CONSTRAINT_FOREIGNKEY'
  )
}

function nameTaken(): BoxModelModuleError {
  return new BoxModelModuleError(
    'NAME_TAKEN',
    'A box model with this name already exists for this company.',
    { modelName: 'A box model with this name already exists for this company.' }
  )
}

function notFound(): BoxModelModuleError {
  return new BoxModelModuleError('NOT_FOUND', 'This box model no longer exists.')
}

function companyNotFound(): BoxModelModuleError {
  return new BoxModelModuleError('COMPANY_NOT_FOUND', 'The selected company no longer exists.', {
    companyId: 'Select an existing company.'
  })
}

function modelInUse(): BoxModelModuleError {
  return new BoxModelModuleError(
    'MODEL_IN_USE',
    'This box model has purchase orders and cannot be deleted.'
  )
}

export type BoxModelModule = ReturnType<typeof createBoxModelModule>

/**
 * The box model feature's complete Main-process surface. It owns validation,
 * SQL, calculation checks and transaction boundaries for a Box Model.
 */
export function createBoxModelModule(db: AppDatabase) {
  const getDetailRow = db.prepare(`${DETAIL_SELECT} WHERE m.id = ?`)
  const companyExists = db.prepare('SELECT 1 AS present FROM companies WHERE id = ?')
  const listOptions = db.prepare(`
    SELECT m.id, m.company_id, m.model_name
    FROM models m
    JOIN companies c ON c.id = m.company_id
    ORDER BY c.name_normalized, m.model_name_normalized, m.id
  `)

  const listAll = db.prepare(`${SUMMARY_SELECT} ${LIST_ORDER} LIMIT ? OFFSET ?`)
  const listMatching = db.prepare(
    `${SUMMARY_SELECT}
     WHERE instr(m.model_name_normalized, lower(?)) > 0
     ${LIST_ORDER} LIMIT ? OFFSET ?`
  )
  const listByCompany = db.prepare(
    `${SUMMARY_SELECT} WHERE m.company_id = ? ${LIST_ORDER} LIMIT ? OFFSET ?`
  )
  const listByCompanyMatching = db.prepare(
    `${SUMMARY_SELECT}
     WHERE m.company_id = ? AND instr(m.model_name_normalized, lower(?)) > 0
     ${LIST_ORDER} LIMIT ? OFFSET ?`
  )

  const countAll = db.prepare('SELECT COUNT(*) AS total FROM models')
  const countMatching = db.prepare(
    'SELECT COUNT(*) AS total FROM models WHERE instr(model_name_normalized, lower(?)) > 0'
  )
  const countByCompany = db.prepare('SELECT COUNT(*) AS total FROM models WHERE company_id = ?')
  const countByCompanyMatching = db.prepare(
    `SELECT COUNT(*) AS total FROM models
     WHERE company_id = ? AND instr(model_name_normalized, lower(?)) > 0`
  )

  const insertModel = db.prepare(`
    INSERT INTO models (
      company_id,
      model_name,
      length_mm,
      width_mm,
      height_mm,
      flap_mm,
      top_paper,
      flute_paper,
      bottom_paper,
      ply,
      ups,
      paper_rate_paise,
      liner_rate_paise,
      conversion_rate,
      printing,
      lamination,
      calculation_mode,
      manual_decal_inch,
      manual_cutting_inch,
      box_rate_paise,
      notes,
      paper_notes,
      flute_type
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `)

  const updateModel = db.prepare(`
    UPDATE models
    SET
      model_name = ?,
      length_mm = ?,
      width_mm = ?,
      height_mm = ?,
      flap_mm = ?,
      top_paper = ?,
      flute_paper = ?,
      bottom_paper = ?,
      ply = ?,
      ups = ?,
      paper_rate_paise = ?,
      liner_rate_paise = ?,
      conversion_rate = ?,
      printing = ?,
      lamination = ?,
      calculation_mode = ?,
      manual_decal_inch = ?,
      manual_cutting_inch = ?,
      box_rate_paise = ?,
      notes = ?,
      paper_notes = ?,
      flute_type = ?,
      updated_at = datetime('now')
    WHERE id = ?
  `)

  const deleteModel = db.prepare('DELETE FROM models WHERE id = ?')

  function readDetail(id: number): BoxModelDetail | undefined {
    const row = getDetailRow.get(id) as BoxModelDetailRow | undefined
    return row ? toDetail(row) : undefined
  }

  const listTransaction = db.transaction((query: ParsedListQuery): BoxModelListPage => {
    const { companyId, search, limit, offset } = query
    let rows: BoxModelSummaryRow[]
    let totalRow: { total: number }

    if (companyId === null && search === '') {
      rows = listAll.all(limit, offset) as BoxModelSummaryRow[]
      totalRow = countAll.get() as { total: number }
    } else if (companyId === null) {
      rows = listMatching.all(search, limit, offset) as BoxModelSummaryRow[]
      totalRow = countMatching.get(search) as { total: number }
    } else if (search === '') {
      rows = listByCompany.all(companyId, limit, offset) as BoxModelSummaryRow[]
      totalRow = countByCompany.get(companyId) as { total: number }
    } else {
      rows = listByCompanyMatching.all(companyId, search, limit, offset) as BoxModelSummaryRow[]
      totalRow = countByCompanyMatching.get(companyId, search) as { total: number }
    }

    return { items: rows.map(toSummary), total: totalRow.total, limit, offset }
  })

  const getTransaction = db.transaction((id: number): BoxModelDetail => {
    const detail = readDetail(id)
    if (!detail) {
      throw notFound()
    }
    return detail
  })

  const createTransaction = db.transaction(
    (companyId: number, spec: BoxModelSpec): BoxModelDetail => {
      if (!companyExists.get(companyId)) {
        throw companyNotFound()
      }

      const result = insertModel.run(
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
        spec.conversionRate,
        spec.printing,
        spec.lamination,
        spec.calculationMode,
        spec.manualDecalInch,
        spec.manualCuttingInch,
        spec.boxRatePaise,
        spec.notes,
        spec.paperNotes,
        spec.fluteType
      )

      const created = readDetail(Number(result.lastInsertRowid))
      if (!created) {
        throw new Error('The box model was inserted but could not be read back.')
      }
      return created
    }
  )

  const updateTransaction = db.transaction((id: number, spec: BoxModelSpec): BoxModelDetail => {
    const existing = readDetail(id)
    if (!existing) {
      throw notFound()
    }
    if (specsEqual(existing, spec)) {
      return existing
    }

    updateModel.run(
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
      spec.conversionRate,
      spec.printing,
      spec.lamination,
      spec.calculationMode,
      spec.manualDecalInch,
      spec.manualCuttingInch,
      spec.boxRatePaise,
      spec.notes,
      spec.paperNotes,
      spec.fluteType,
      id
    )

    const updated = readDetail(id)
    if (!updated) {
      throw new Error('The box model was updated but could not be read back.')
    }
    return updated
  })

  const deleteTransaction = db.transaction((id: number): { id: number } => {
    const row = getDetailRow.get(id) as BoxModelDetailRow | undefined
    if (!row) {
      throw notFound()
    }
    if (row.has_purchase_orders === 1) {
      throw modelInUse()
    }
    deleteModel.run(id)
    return { id }
  })

  function withNameConflict<T>(operation: () => T): T {
    try {
      return operation()
    } catch (error) {
      if (isModelNameViolation(error)) {
        throw nameTaken()
      }
      throw error
    }
  }

  return {
    list(input: unknown): BoxModelListPage {
      return listTransaction(parseListQuery(input))
    },

    options(): BoxModelOption[] {
      const rows = listOptions.all() as BoxModelOptionRow[]
      return rows.map((row) => ({
        id: row.id,
        companyId: row.company_id,
        modelName: row.model_name
      }))
    },

    get(input: unknown): BoxModelDetail {
      return getTransaction(parseId(input))
    },

    create(input: unknown): BoxModelDetail {
      const parsed = parseCreateBoxModelInput(input)
      const { companyId, ...spec } = parsed
      return withNameConflict(() => createTransaction.immediate(companyId, spec))
    },

    update(input: unknown): BoxModelDetail {
      const parsed = parseUpdateBoxModelInput(input)
      const { id, ...spec } = parsed
      return withNameConflict(() => updateTransaction.immediate(id, spec))
    },

    delete(input: unknown): { id: number } {
      const id = parseId(input)
      try {
        return deleteTransaction.immediate(id)
      } catch (error) {
        if (isForeignKeyViolation(error)) {
          throw modelInUse()
        }
        throw error
      }
    }
  }
}
