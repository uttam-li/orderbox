import { isCalendarDate } from '@shared/date'
import {
  PURCHASE_ORDER_FIELD_MESSAGES,
  type PurchaseOrderError,
  type PurchaseOrderErrorCode,
  type PurchaseOrderField
} from '@shared/purchase-order'

const DEFAULT_PAGE_SIZE = 25
const MAX_PAGE_SIZE = 100
const MAX_SEARCH_LENGTH = 120

const ORDER_FIELDS = ['poNumber', 'poDate', 'companyId', 'modelId', 'boxOrder'] as const

type UnknownRecord = Record<string, unknown>

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function hasOnlyKeys(value: UnknownRecord, allowed: readonly string[]): boolean {
  return Object.keys(value).every((key) => allowed.includes(key))
}

function isPositiveSafeInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0
}

/** A rule the purchase order module rejected; IPC adapters turn this into a result. */
export class PurchaseOrderModuleError extends Error {
  readonly code: PurchaseOrderErrorCode
  readonly fieldErrors: Partial<Record<PurchaseOrderField, string>> | undefined

  constructor(
    code: PurchaseOrderErrorCode,
    message: string,
    fieldErrors?: Partial<Record<PurchaseOrderField, string>>
  ) {
    super(message)
    this.name = 'PurchaseOrderModuleError'
    this.code = code
    this.fieldErrors = fieldErrors
  }

  toApiError(): PurchaseOrderError {
    return {
      code: this.code,
      message: this.message,
      ...(this.fieldErrors ? { fieldErrors: this.fieldErrors } : {})
    }
  }
}

export type ParsedOrderFields = {
  poNumber: number
  poDate: string
  companyId: number
  modelId: number
  boxOrder: number
}

export type ParsedListQuery = {
  companyId: number | null
  search: string
  limit: number
  offset: number
}

export function parseId(value: unknown): number {
  if (!isPositiveSafeInteger(value)) {
    throw new PurchaseOrderModuleError('INVALID_INPUT', 'The purchase order id is invalid.')
  }
  return value
}

function parseOrderFields(value: UnknownRecord): ParsedOrderFields {
  const errors: Partial<Record<PurchaseOrderField, string>> = {}

  if (!isPositiveSafeInteger(value['poNumber'])) {
    errors.poNumber = PURCHASE_ORDER_FIELD_MESSAGES.poNumber
  }
  const poDate = value['poDate']
  if (typeof poDate !== 'string' || !isCalendarDate(poDate)) {
    errors.poDate = PURCHASE_ORDER_FIELD_MESSAGES.poDate
  }
  if (!isPositiveSafeInteger(value['companyId'])) {
    errors.companyId = PURCHASE_ORDER_FIELD_MESSAGES.companyId
  }
  if (!isPositiveSafeInteger(value['modelId'])) {
    errors.modelId = PURCHASE_ORDER_FIELD_MESSAGES.modelId
  }
  if (!isPositiveSafeInteger(value['boxOrder'])) {
    errors.boxOrder = PURCHASE_ORDER_FIELD_MESSAGES.boxOrder
  }

  if (Object.keys(errors).length > 0) {
    throw new PurchaseOrderModuleError('INVALID_INPUT', 'Check the highlighted fields.', errors)
  }

  return {
    poNumber: value['poNumber'] as number,
    poDate: poDate as string,
    companyId: value['companyId'] as number,
    modelId: value['modelId'] as number,
    boxOrder: value['boxOrder'] as number
  }
}

export function parseCreatePurchaseOrderInput(input: unknown): ParsedOrderFields {
  if (!isRecord(input)) {
    throw new PurchaseOrderModuleError('INVALID_INPUT', 'The purchase order details are missing.')
  }
  if (!hasOnlyKeys(input, ORDER_FIELDS)) {
    throw new PurchaseOrderModuleError(
      'INVALID_INPUT',
      'The purchase order request contains unexpected fields.'
    )
  }
  return parseOrderFields(input)
}

export function parseUpdatePurchaseOrderInput(input: unknown): ParsedOrderFields & { id: number } {
  if (!isRecord(input)) {
    throw new PurchaseOrderModuleError('INVALID_INPUT', 'The purchase order details are missing.')
  }
  if (!hasOnlyKeys(input, ['id', ...ORDER_FIELDS])) {
    throw new PurchaseOrderModuleError(
      'INVALID_INPUT',
      'The purchase order request contains unexpected fields.'
    )
  }
  return { id: parseId(input['id']), ...parseOrderFields(input) }
}

export function parseListQuery(input: unknown): ParsedListQuery {
  if (!isRecord(input) || !hasOnlyKeys(input, ['companyId', 'search', 'limit', 'offset'])) {
    throw new PurchaseOrderModuleError('INVALID_INPUT', 'The purchase order list query is invalid.')
  }

  const rawCompanyId = input['companyId']
  let companyId: number | null = null
  if (rawCompanyId !== undefined) {
    if (!isPositiveSafeInteger(rawCompanyId)) {
      throw new PurchaseOrderModuleError('INVALID_INPUT', 'The company filter is invalid.')
    }
    companyId = rawCompanyId
  }

  const rawSearch = input['search']
  if (rawSearch !== undefined && typeof rawSearch !== 'string') {
    throw new PurchaseOrderModuleError(
      'INVALID_INPUT',
      'The purchase order search text must be a string.'
    )
  }
  const search = rawSearch?.trim() ?? ''
  if (search.length > MAX_SEARCH_LENGTH) {
    throw new PurchaseOrderModuleError(
      'INVALID_INPUT',
      `Search text must be ${MAX_SEARCH_LENGTH} characters or fewer.`
    )
  }

  const rawLimit = input['limit']
  const limit = rawLimit === undefined ? DEFAULT_PAGE_SIZE : rawLimit
  if (!isPositiveSafeInteger(limit) || limit > MAX_PAGE_SIZE) {
    throw new PurchaseOrderModuleError(
      'INVALID_INPUT',
      `Page size must be between 1 and ${MAX_PAGE_SIZE}.`
    )
  }

  const rawOffset = input['offset']
  const offset = rawOffset === undefined ? 0 : rawOffset
  if (typeof offset !== 'number' || !Number.isSafeInteger(offset) || offset < 0) {
    throw new PurchaseOrderModuleError(
      'INVALID_INPUT',
      'The page offset must be a non-negative integer.'
    )
  }

  return { companyId, search, limit, offset }
}
