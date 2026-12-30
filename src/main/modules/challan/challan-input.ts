import {
  CHALLAN_FIELD_MESSAGES,
  CHALLAN_NOTES_MAX_LENGTH,
  type ChallanError,
  type ChallanErrorCode,
  type ChallanField
} from '@shared/challan'
import { isCalendarDate } from '@shared/date'

const DEFAULT_PAGE_SIZE = 25
const MAX_PAGE_SIZE = 100
const MAX_SEARCH_LENGTH = 120

const CHALLAN_FIELDS = ['challanNumber', 'challanDate', 'companyId', 'notes'] as const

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

/** A rule the challan module rejected; IPC adapters turn this into a result. */
export class ChallanModuleError extends Error {
  readonly code: ChallanErrorCode
  readonly fieldErrors: Partial<Record<ChallanField, string>> | undefined

  constructor(
    code: ChallanErrorCode,
    message: string,
    fieldErrors?: Partial<Record<ChallanField, string>>
  ) {
    super(message)
    this.name = 'ChallanModuleError'
    this.code = code
    this.fieldErrors = fieldErrors
  }

  toApiError(): ChallanError {
    return {
      code: this.code,
      message: this.message,
      ...(this.fieldErrors ? { fieldErrors: this.fieldErrors } : {})
    }
  }
}

export type ParsedChallanFields = {
  challanNumber: number
  challanDate: string
  companyId: number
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
    throw new ChallanModuleError('INVALID_INPUT', 'The challan id is invalid.')
  }
  return value
}

function parseOptionalNotes(
  value: unknown,
  errors: Partial<Record<ChallanField, string>>
): string | null {
  if (value === null || value === undefined) {
    return null
  }
  if (typeof value !== 'string') {
    errors.notes = 'Notes must be text.'
    return null
  }
  const trimmed = value.trim()
  if (trimmed.length > CHALLAN_NOTES_MAX_LENGTH) {
    errors.notes = CHALLAN_FIELD_MESSAGES.notes
    return null
  }
  return trimmed === '' ? null : trimmed
}

function parseChallanFields(value: UnknownRecord): ParsedChallanFields {
  const errors: Partial<Record<ChallanField, string>> = {}

  if (!isPositiveSafeInteger(value['challanNumber'])) {
    errors.challanNumber = CHALLAN_FIELD_MESSAGES.challanNumber
  }
  const challanDate = value['challanDate']
  if (typeof challanDate !== 'string' || !isCalendarDate(challanDate)) {
    errors.challanDate = CHALLAN_FIELD_MESSAGES.challanDate
  }
  if (!isPositiveSafeInteger(value['companyId'])) {
    errors.companyId = CHALLAN_FIELD_MESSAGES.companyId
  }
  const notes = parseOptionalNotes(value['notes'], errors)

  if (Object.keys(errors).length > 0) {
    throw new ChallanModuleError('INVALID_INPUT', 'Check the highlighted fields.', errors)
  }

  return {
    challanNumber: value['challanNumber'] as number,
    challanDate: challanDate as string,
    companyId: value['companyId'] as number,
    notes
  }
}

export function parseCreateChallanInput(input: unknown): ParsedChallanFields {
  if (!isRecord(input)) {
    throw new ChallanModuleError('INVALID_INPUT', 'The challan details are missing.')
  }
  if (!hasOnlyKeys(input, CHALLAN_FIELDS)) {
    throw new ChallanModuleError('INVALID_INPUT', 'The challan request contains unexpected fields.')
  }
  return parseChallanFields(input)
}

export function parseUpdateChallanInput(input: unknown): ParsedChallanFields & { id: number } {
  if (!isRecord(input)) {
    throw new ChallanModuleError('INVALID_INPUT', 'The challan details are missing.')
  }
  if (!hasOnlyKeys(input, ['id', ...CHALLAN_FIELDS])) {
    throw new ChallanModuleError('INVALID_INPUT', 'The challan request contains unexpected fields.')
  }
  return { id: parseId(input['id']), ...parseChallanFields(input) }
}

export function parseListQuery(input: unknown): ParsedListQuery {
  if (!isRecord(input) || !hasOnlyKeys(input, ['companyId', 'search', 'limit', 'offset'])) {
    throw new ChallanModuleError('INVALID_INPUT', 'The challan list query is invalid.')
  }

  const rawCompanyId = input['companyId']
  let companyId: number | null = null
  if (rawCompanyId !== undefined) {
    if (!isPositiveSafeInteger(rawCompanyId)) {
      throw new ChallanModuleError('INVALID_INPUT', 'The company filter is invalid.')
    }
    companyId = rawCompanyId
  }

  const rawSearch = input['search']
  if (rawSearch !== undefined && typeof rawSearch !== 'string') {
    throw new ChallanModuleError('INVALID_INPUT', 'The challan search text must be a string.')
  }
  const search = rawSearch?.trim() ?? ''
  if (search.length > MAX_SEARCH_LENGTH) {
    throw new ChallanModuleError(
      'INVALID_INPUT',
      `Search text must be ${MAX_SEARCH_LENGTH} characters or fewer.`
    )
  }

  const rawLimit = input['limit']
  const limit = rawLimit === undefined ? DEFAULT_PAGE_SIZE : rawLimit
  if (!isPositiveSafeInteger(limit) || limit > MAX_PAGE_SIZE) {
    throw new ChallanModuleError(
      'INVALID_INPUT',
      `Page size must be between 1 and ${MAX_PAGE_SIZE}.`
    )
  }

  const rawOffset = input['offset']
  const offset = rawOffset === undefined ? 0 : rawOffset
  if (typeof offset !== 'number' || !Number.isSafeInteger(offset) || offset < 0) {
    throw new ChallanModuleError('INVALID_INPUT', 'The page offset must be a non-negative integer.')
  }

  return { companyId, search, limit, offset }
}
