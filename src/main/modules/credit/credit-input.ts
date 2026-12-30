import {
  CREDIT_FIELD_MESSAGES,
  CREDIT_NOTES_MAX_LENGTH,
  CREDIT_REFERENCE_MAX_LENGTH,
  type CreditError,
  type CreditErrorCode,
  type CreditField,
  type CreditMode
} from '@shared/credit'
import { isCalendarDate } from '@shared/date'
import { isCanonicalPaise } from '@shared/money'

const DEFAULT_PAGE_SIZE = 25
const MAX_PAGE_SIZE = 100
const MAX_SEARCH_LENGTH = 120

const CREDIT_FIELDS = [
  'companyId',
  'creditDate',
  'amountPaise',
  'mode',
  'referenceNumber',
  'notes'
] as const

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

/** A rule the credit module rejected; IPC adapters turn this into a result. */
export class CreditModuleError extends Error {
  readonly code: CreditErrorCode
  readonly fieldErrors: Partial<Record<CreditField, string>> | undefined

  constructor(
    code: CreditErrorCode,
    message: string,
    fieldErrors?: Partial<Record<CreditField, string>>
  ) {
    super(message)
    this.name = 'CreditModuleError'
    this.code = code
    this.fieldErrors = fieldErrors
  }

  toApiError(): CreditError {
    return {
      code: this.code,
      message: this.message,
      ...(this.fieldErrors ? { fieldErrors: this.fieldErrors } : {})
    }
  }
}

export type ParsedCreditFields = {
  companyId: number
  creditDate: string
  amountPaise: string
  mode: CreditMode
  referenceNumber: string | null
  notes: string | null
}

export type ParsedListQuery = {
  companyId: number | null
  search: string
  limit: number
  offset: number
}

export function parseId(value: unknown): number {
  if (!isPositiveSafeInteger(value)) {
    throw new CreditModuleError('INVALID_INPUT', 'The credit id is invalid.')
  }
  return value
}

function parseOptionalText(
  value: unknown,
  field: 'referenceNumber' | 'notes',
  label: string,
  maxLength: number,
  message: string,
  errors: Partial<Record<CreditField, string>>
): string | null {
  if (value === null || value === undefined) {
    return null
  }
  if (typeof value !== 'string') {
    errors[field] = `${label} must be text.`
    return null
  }
  const trimmed = value.trim()
  if (trimmed.length > maxLength) {
    errors[field] = message
    return null
  }
  return trimmed === '' ? null : trimmed
}

function parseCreditFields(value: UnknownRecord): ParsedCreditFields {
  const errors: Partial<Record<CreditField, string>> = {}

  if (!isPositiveSafeInteger(value['companyId'])) {
    errors.companyId = CREDIT_FIELD_MESSAGES.companyId
  }

  const creditDate = value['creditDate']
  if (typeof creditDate !== 'string' || !isCalendarDate(creditDate)) {
    errors.creditDate = CREDIT_FIELD_MESSAGES.creditDate
  }

  const amountPaise = value['amountPaise']
  if (typeof amountPaise !== 'string' || !isCanonicalPaise(amountPaise)) {
    errors.amount = CREDIT_FIELD_MESSAGES.amount
  }

  const mode = value['mode']
  if (mode !== 'bank' && mode !== 'cash') {
    errors.mode = CREDIT_FIELD_MESSAGES.mode
  }

  const referenceNumber = parseOptionalText(
    value['referenceNumber'],
    'referenceNumber',
    'Reference number',
    CREDIT_REFERENCE_MAX_LENGTH,
    CREDIT_FIELD_MESSAGES.referenceNumber,
    errors
  )
  const notes = parseOptionalText(
    value['notes'],
    'notes',
    'Notes',
    CREDIT_NOTES_MAX_LENGTH,
    CREDIT_FIELD_MESSAGES.notes,
    errors
  )

  if (Object.keys(errors).length > 0) {
    throw new CreditModuleError('INVALID_INPUT', 'Check the highlighted fields.', errors)
  }

  return {
    companyId: value['companyId'] as number,
    creditDate: creditDate as string,
    amountPaise: amountPaise as string,
    mode: mode as CreditMode,
    referenceNumber,
    notes
  }
}

export function parseCreateCreditInput(input: unknown): ParsedCreditFields {
  if (!isRecord(input)) {
    throw new CreditModuleError('INVALID_INPUT', 'The credit details are missing.')
  }
  if (!hasOnlyKeys(input, CREDIT_FIELDS)) {
    throw new CreditModuleError('INVALID_INPUT', 'The credit request contains unexpected fields.')
  }
  return parseCreditFields(input)
}

export function parseUpdateCreditInput(input: unknown): ParsedCreditFields & { id: number } {
  if (!isRecord(input)) {
    throw new CreditModuleError('INVALID_INPUT', 'The credit details are missing.')
  }
  if (!hasOnlyKeys(input, ['id', ...CREDIT_FIELDS])) {
    throw new CreditModuleError('INVALID_INPUT', 'The credit request contains unexpected fields.')
  }
  return { id: parseId(input['id']), ...parseCreditFields(input) }
}

export function parseListQuery(input: unknown): ParsedListQuery {
  if (!isRecord(input) || !hasOnlyKeys(input, ['companyId', 'search', 'limit', 'offset'])) {
    throw new CreditModuleError('INVALID_INPUT', 'The credit list query is invalid.')
  }

  const rawCompanyId = input['companyId']
  let companyId: number | null = null
  if (rawCompanyId !== undefined) {
    if (!isPositiveSafeInteger(rawCompanyId)) {
      throw new CreditModuleError('INVALID_INPUT', 'The company filter is invalid.')
    }
    companyId = rawCompanyId
  }

  const rawSearch = input['search']
  if (rawSearch !== undefined && typeof rawSearch !== 'string') {
    throw new CreditModuleError('INVALID_INPUT', 'The credit search text must be a string.')
  }
  const search = rawSearch?.trim() ?? ''
  if (search.length > MAX_SEARCH_LENGTH) {
    throw new CreditModuleError(
      'INVALID_INPUT',
      `Search text must be ${MAX_SEARCH_LENGTH} characters or fewer.`
    )
  }

  const rawLimit = input['limit']
  const limit = rawLimit === undefined ? DEFAULT_PAGE_SIZE : rawLimit
  if (!isPositiveSafeInteger(limit) || limit > MAX_PAGE_SIZE) {
    throw new CreditModuleError(
      'INVALID_INPUT',
      `Page size must be between 1 and ${MAX_PAGE_SIZE}.`
    )
  }

  const rawOffset = input['offset']
  const offset = rawOffset === undefined ? 0 : rawOffset
  if (typeof offset !== 'number' || !Number.isSafeInteger(offset) || offset < 0) {
    throw new CreditModuleError('INVALID_INPUT', 'The page offset must be a non-negative integer.')
  }

  return { companyId, search, limit, offset }
}
