import type { ApiError, ApiResult as ApiResultEnvelope } from './api'
import type { BoxModelSpec } from './box-model'
import type { CalculationResult } from './box-model-calculation'

/** Bump only when the stored snapshot layout changes incompatibly. */
export const PURCHASE_ORDER_SNAPSHOT_SCHEMA_VERSION = 1 as const

/**
 * Everything copied from a Box Model when a Purchase Order is captured, plus
 * the authoritative calculation Main produced for the ordered quantity. Later
 * edits to the Box Model or Company never rewrite this stored snapshot.
 */
export type PurchaseOrderSnapshot = {
  schemaVersion: typeof PURCHASE_ORDER_SNAPSHOT_SCHEMA_VERSION
  calculationVersion: number
  company: {
    id: number
    name: string
  }
  model: {
    id: number
    name: string
    spec: BoxModelSpec
  }
  boxOrder: number
  calculation: CalculationResult
}

export type PurchaseOrderSummary = {
  id: number
  poNumber: number
  poDate: string
  companyId: number
  companyName: string
  modelId: number
  modelName: string
  boxOrder: number
  createdAt: string
}

export type PurchaseOrderDetail = PurchaseOrderSummary & {
  pdfPath: string | null
  /**
   * Null for legacy or unreadable snapshots; those rows stay readable and are
   * rebuilt from the current Box Model the next time model or quantity changes.
   */
  snapshot: PurchaseOrderSnapshot | null
}

export type CreatePurchaseOrderInput = {
  poNumber: number
  poDate: string
  companyId: number
  modelId: number
  boxOrder: number
}

export type UpdatePurchaseOrderInput = CreatePurchaseOrderInput & {
  id: number
}

export type PurchaseOrderListQuery = {
  companyId?: number
  search?: string
  limit?: number
  offset?: number
}

export type PurchaseOrderListPage = {
  items: PurchaseOrderSummary[]
  total: number
  limit: number
  offset: number
}

/** Form-facing names so Main field errors map directly onto form inputs. */
export type PurchaseOrderField = 'poNumber' | 'poDate' | 'companyId' | 'modelId' | 'boxOrder'

/** Shared validation copy so renderer and Main report the same field errors. */
export const PURCHASE_ORDER_FIELD_MESSAGES = {
  poNumber: 'Purchase order number must be a whole number greater than zero.',
  poDate: 'Enter a real date in YYYY-MM-DD format.',
  companyId: 'Select a company.',
  modelId: 'Select a box model.',
  modelCompanyMismatch: 'Select a box model for this company.',
  boxOrder: 'Box order must be a whole number greater than zero.'
} as const

export type PurchaseOrderErrorCode =
  | 'INVALID_INPUT'
  | 'NOT_FOUND'
  | 'COMPANY_NOT_FOUND'
  | 'MODEL_NOT_FOUND'
  | 'MODEL_COMPANY_MISMATCH'
  | 'MODEL_NOT_CALCULABLE'
  | 'PO_NUMBER_TAKEN'
  | 'INTERNAL'

export type PurchaseOrderError = ApiError<PurchaseOrderErrorCode, PurchaseOrderField>

export type ApiResult<T> = ApiResultEnvelope<T, PurchaseOrderError>
