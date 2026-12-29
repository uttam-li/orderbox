import { BoxModelCalculationError } from '@shared/box-model-calculation'
import {
  PURCHASE_ORDER_FIELD_MESSAGES,
  type PurchaseOrderDetail,
  type PurchaseOrderListPage,
  type PurchaseOrderSummary
} from '@shared/purchase-order'
import type { AppDatabase } from '../../db/database'
import {
  PurchaseOrderModuleError,
  parseCreatePurchaseOrderInput,
  parseId,
  parseListQuery,
  parseUpdatePurchaseOrderInput,
  type ParsedListQuery,
  type ParsedOrderFields
} from './purchase-order-input'
import {
  buildPurchaseOrderSnapshot,
  parsePurchaseOrderSnapshot,
  rebuildSnapshotForBoxOrder,
  type SnapshotModelRow
} from './purchase-order-snapshot'

interface PurchaseOrderSummaryRow {
  id: number
  po_number: number
  po_date: string
  company_id: number
  company_name: string
  model_id: number
  model_name: string
  box_order: number
  created_at: string
}

interface PurchaseOrderDetailRow extends PurchaseOrderSummaryRow {
  pdf_path: string | null
  snapshot_json: string
}

const SUMMARY_SELECT = `
  SELECT
    po.id,
    po.po_number,
    po.po_date,
    po.company_id,
    c.name AS company_name,
    po.model_id,
    m.model_name,
    po.box_order,
    po.created_at
  FROM purchase_orders po
  JOIN companies c ON c.id = po.company_id
  JOIN models m ON m.id = po.model_id
`

const DETAIL_SELECT = `
  SELECT
    po.id,
    po.po_number,
    po.po_date,
    po.company_id,
    c.name AS company_name,
    po.model_id,
    m.model_name,
    po.box_order,
    po.pdf_path,
    po.snapshot_json,
    po.created_at
  FROM purchase_orders po
  JOIN companies c ON c.id = po.company_id
  JOIN models m ON m.id = po.model_id
`

const LIST_ORDER = 'ORDER BY po.po_date DESC, po.id DESC'

const SEARCH_CONDITION = `(
  instr(c.name_normalized, lower(?)) > 0
  OR instr(m.model_name_normalized, lower(?)) > 0
  OR instr(CAST(po.po_number AS TEXT), ?) > 0
)`

const MODEL_SNAPSHOT_SELECT = `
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
    m.flute_type
  FROM models m
  JOIN companies c ON c.id = m.company_id
  WHERE m.id = ?
`

function toSummary(row: PurchaseOrderSummaryRow): PurchaseOrderSummary {
  return {
    id: row.id,
    poNumber: row.po_number,
    poDate: row.po_date,
    companyId: row.company_id,
    companyName: row.company_name,
    modelId: row.model_id,
    modelName: row.model_name,
    boxOrder: row.box_order,
    createdAt: row.created_at
  }
}

function toDetail(row: PurchaseOrderDetailRow): PurchaseOrderDetail {
  return {
    ...toSummary(row),
    pdfPath: row.pdf_path,
    snapshot: parsePurchaseOrderSnapshot(row.snapshot_json)
  }
}

function isPurchaseOrderNumberViolation(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === 'SQLITE_CONSTRAINT_UNIQUE' &&
    'message' in error &&
    typeof error.message === 'string' &&
    error.message.includes('purchase_orders.po_number')
  )
}

function notFound(): PurchaseOrderModuleError {
  return new PurchaseOrderModuleError('NOT_FOUND', 'This purchase order no longer exists.')
}

function companyNotFound(): PurchaseOrderModuleError {
  return new PurchaseOrderModuleError(
    'COMPANY_NOT_FOUND',
    'The selected company no longer exists.',
    { companyId: 'Select an existing company.' }
  )
}

function modelNotFound(): PurchaseOrderModuleError {
  return new PurchaseOrderModuleError(
    'MODEL_NOT_FOUND',
    'The selected box model no longer exists.',
    {
      modelId: 'Select an existing box model.'
    }
  )
}

function modelCompanyMismatch(): PurchaseOrderModuleError {
  return new PurchaseOrderModuleError(
    'MODEL_COMPANY_MISMATCH',
    'The selected box model does not belong to the selected company.',
    { modelId: PURCHASE_ORDER_FIELD_MESSAGES.modelCompanyMismatch }
  )
}

function modelNotCalculable(): PurchaseOrderModuleError {
  return new PurchaseOrderModuleError(
    'MODEL_NOT_CALCULABLE',
    'The selected box model cannot be calculated. Check its specification.',
    { modelId: 'This box model has invalid calculation data.' }
  )
}

function poNumberTaken(): PurchaseOrderModuleError {
  return new PurchaseOrderModuleError(
    'PO_NUMBER_TAKEN',
    'A purchase order with this number already exists.',
    { poNumber: 'A purchase order with this number already exists.' }
  )
}

function calculateSnapshot<T>(build: () => T): T {
  try {
    return build()
  } catch (error) {
    if (error instanceof BoxModelCalculationError) {
      throw modelNotCalculable()
    }
    throw error
  }
}

export type PurchaseOrderModule = ReturnType<typeof createPurchaseOrderModule>

/**
 * The purchase order feature's complete Main-process surface. It owns
 * validation, SQL, transaction boundaries, snapshot capture and model usage
 * counters for a Purchase Order.
 */
export function createPurchaseOrderModule(db: AppDatabase) {
  const getDetailRow = db.prepare(`${DETAIL_SELECT} WHERE po.id = ?`)
  const companyExists = db.prepare('SELECT 1 AS present FROM companies WHERE id = ?')
  const getModelForSnapshot = db.prepare(MODEL_SNAPSHOT_SELECT)

  const listAll = db.prepare(`${SUMMARY_SELECT} ${LIST_ORDER} LIMIT ? OFFSET ?`)
  const listMatching = db.prepare(
    `${SUMMARY_SELECT} WHERE ${SEARCH_CONDITION} ${LIST_ORDER} LIMIT ? OFFSET ?`
  )
  const listByCompany = db.prepare(
    `${SUMMARY_SELECT} WHERE po.company_id = ? ${LIST_ORDER} LIMIT ? OFFSET ?`
  )
  const listByCompanyMatching = db.prepare(
    `${SUMMARY_SELECT}
     WHERE po.company_id = ? AND ${SEARCH_CONDITION} ${LIST_ORDER} LIMIT ? OFFSET ?`
  )

  const countAll = db.prepare('SELECT COUNT(*) AS total FROM purchase_orders')
  const countMatching = db.prepare(`
    SELECT COUNT(*) AS total
    FROM purchase_orders po
    JOIN companies c ON c.id = po.company_id
    JOIN models m ON m.id = po.model_id
    WHERE ${SEARCH_CONDITION}
  `)
  const countByCompany = db.prepare(
    'SELECT COUNT(*) AS total FROM purchase_orders WHERE company_id = ?'
  )
  const countByCompanyMatching = db.prepare(`
    SELECT COUNT(*) AS total
    FROM purchase_orders po
    JOIN companies c ON c.id = po.company_id
    JOIN models m ON m.id = po.model_id
    WHERE po.company_id = ? AND ${SEARCH_CONDITION}
  `)

  const insertOrder = db.prepare(`
    INSERT INTO purchase_orders (po_number, po_date, company_id, model_id, box_order, snapshot_json)
    VALUES (?, ?, ?, ?, ?, ?)
  `)

  const updateOrder = db.prepare(`
    UPDATE purchase_orders
    SET po_number = ?, po_date = ?, company_id = ?, model_id = ?, box_order = ?, snapshot_json = ?
    WHERE id = ?
  `)

  const deleteOrder = db.prepare('DELETE FROM purchase_orders WHERE id = ?')

  // Usage columns are derived from purchase orders, so create, edit and delete
  // cannot drift them. Both subqueries use idx_purchase_orders_model_id.
  const refreshModelUsage = db.prepare(`
    UPDATE models
    SET
      times_used = (SELECT COUNT(*) FROM purchase_orders WHERE model_id = models.id),
      last_used_date = (SELECT MAX(po_date) FROM purchase_orders WHERE model_id = models.id)
    WHERE id = ?
  `)

  function readDetail(id: number): PurchaseOrderDetail | undefined {
    const row = getDetailRow.get(id) as PurchaseOrderDetailRow | undefined
    return row ? toDetail(row) : undefined
  }

  function resolveOrderTarget(companyId: number, modelId: number): SnapshotModelRow {
    if (!companyExists.get(companyId)) {
      throw companyNotFound()
    }
    const modelRow = getModelForSnapshot.get(modelId) as SnapshotModelRow | undefined
    if (!modelRow) {
      throw modelNotFound()
    }
    if (modelRow.company_id !== companyId) {
      throw modelCompanyMismatch()
    }
    return modelRow
  }

  const listTransaction = db.transaction((query: ParsedListQuery): PurchaseOrderListPage => {
    const { companyId, search, limit, offset } = query
    let rows: PurchaseOrderSummaryRow[]
    let totalRow: { total: number }

    if (companyId === null && search === '') {
      rows = listAll.all(limit, offset) as PurchaseOrderSummaryRow[]
      totalRow = countAll.get() as { total: number }
    } else if (companyId === null) {
      rows = listMatching.all(search, search, search, limit, offset) as PurchaseOrderSummaryRow[]
      totalRow = countMatching.get(search, search, search) as { total: number }
    } else if (search === '') {
      rows = listByCompany.all(companyId, limit, offset) as PurchaseOrderSummaryRow[]
      totalRow = countByCompany.get(companyId) as { total: number }
    } else {
      rows = listByCompanyMatching.all(
        companyId,
        search,
        search,
        search,
        limit,
        offset
      ) as PurchaseOrderSummaryRow[]
      totalRow = countByCompanyMatching.get(companyId, search, search, search) as { total: number }
    }

    return { items: rows.map(toSummary), total: totalRow.total, limit, offset }
  })

  const getTransaction = db.transaction((id: number): PurchaseOrderDetail => {
    const detail = readDetail(id)
    if (!detail) {
      throw notFound()
    }
    return detail
  })

  const createTransaction = db.transaction((fields: ParsedOrderFields): PurchaseOrderDetail => {
    const modelRow = resolveOrderTarget(fields.companyId, fields.modelId)
    const snapshot = calculateSnapshot(() => buildPurchaseOrderSnapshot(modelRow, fields.boxOrder))

    const result = insertOrder.run(
      fields.poNumber,
      fields.poDate,
      fields.companyId,
      fields.modelId,
      fields.boxOrder,
      JSON.stringify(snapshot)
    )
    refreshModelUsage.run(fields.modelId)

    const created = readDetail(Number(result.lastInsertRowid))
    if (!created) {
      throw new Error('The purchase order was inserted but could not be read back.')
    }
    return created
  })

  const updateTransaction = db.transaction(
    (id: number, fields: ParsedOrderFields): PurchaseOrderDetail => {
      const existingRow = getDetailRow.get(id) as PurchaseOrderDetailRow | undefined
      if (!existingRow) {
        throw notFound()
      }

      const modelRow = resolveOrderTarget(fields.companyId, fields.modelId)
      const modelChanged = fields.modelId !== existingRow.model_id
      const boxOrderChanged = existingRow.box_order !== fields.boxOrder

      let snapshotJson = existingRow.snapshot_json
      if (modelChanged) {
        // A different Box Model is a new specification snapshot.
        const snapshot = calculateSnapshot(() =>
          buildPurchaseOrderSnapshot(modelRow, fields.boxOrder)
        )
        snapshotJson = JSON.stringify(snapshot)
      } else if (boxOrderChanged) {
        // Same Box Model: keep the specification captured when it was ordered
        // and only recompute quantity-dependent figures. Legacy rows with no
        // readable snapshot are rebuilt from the current Box Model.
        const existingSnapshot = parsePurchaseOrderSnapshot(existingRow.snapshot_json)
        const reusable =
          existingSnapshot !== null &&
          existingSnapshot.model.id === existingRow.model_id &&
          existingSnapshot.company.id === existingRow.company_id
            ? existingSnapshot
            : null
        const snapshot = calculateSnapshot(() =>
          reusable
            ? rebuildSnapshotForBoxOrder(reusable, fields.boxOrder)
            : buildPurchaseOrderSnapshot(modelRow, fields.boxOrder)
        )
        snapshotJson = JSON.stringify(snapshot)
      }

      const changed =
        modelChanged ||
        boxOrderChanged ||
        fields.poNumber !== existingRow.po_number ||
        fields.poDate !== existingRow.po_date ||
        fields.companyId !== existingRow.company_id

      if (!changed) {
        return toDetail(existingRow)
      }

      updateOrder.run(
        fields.poNumber,
        fields.poDate,
        fields.companyId,
        fields.modelId,
        fields.boxOrder,
        snapshotJson,
        id
      )
      refreshModelUsage.run(existingRow.model_id)
      if (modelChanged) {
        refreshModelUsage.run(fields.modelId)
      }

      const updated = readDetail(id)
      if (!updated) {
        throw new Error('The purchase order was updated but could not be read back.')
      }
      return updated
    }
  )

  const deleteTransaction = db.transaction((id: number): { id: number } => {
    const row = getDetailRow.get(id) as { model_id: number } | undefined
    if (!row) {
      throw notFound()
    }
    deleteOrder.run(id)
    refreshModelUsage.run(row.model_id)
    return { id }
  })

  function withPoNumberConflict<T>(operation: () => T): T {
    try {
      return operation()
    } catch (error) {
      if (isPurchaseOrderNumberViolation(error)) {
        throw poNumberTaken()
      }
      throw error
    }
  }

  return {
    list(input: unknown): PurchaseOrderListPage {
      return listTransaction(parseListQuery(input))
    },

    get(input: unknown): PurchaseOrderDetail {
      return getTransaction(parseId(input))
    },

    create(input: unknown): PurchaseOrderDetail {
      const parsed = parseCreatePurchaseOrderInput(input)
      return withPoNumberConflict(() => createTransaction.immediate(parsed))
    },

    update(input: unknown): PurchaseOrderDetail {
      const parsed = parseUpdatePurchaseOrderInput(input)
      return withPoNumberConflict(() => updateTransaction.immediate(parsed.id, parsed))
    },

    delete(input: unknown): { id: number } {
      return deleteTransaction.immediate(parseId(input))
    }
  }
}
