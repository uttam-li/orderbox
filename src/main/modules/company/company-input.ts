import type {
  CompanyError,
  CompanyErrorCode,
  CompanyField,
  OpeningBalanceDto
} from '@shared/company'
import { isCanonicalPaise } from '@shared/money'

/** A rule the company module rejected; IPC adapters turn this into a result. */
export class CompanyModuleError extends Error {
  readonly code: CompanyErrorCode
  readonly fieldErrors: Partial<Record<CompanyField, string>> | undefined

  constructor(
    code: CompanyErrorCode,
    message: string,
    fieldErrors?: Partial<Record<CompanyField, string>>
  ) {
    super(message)
    this.name = 'CompanyModuleError'
    this.code = code
    this.fieldErrors = fieldErrors
  }

  toApiError(): CompanyError {
    return {
      code: this.code,
      message: this.message,
      ...(this.fieldErrors ? { fieldErrors: this.fieldErrors } : {})
    }
  }
}

export type ParsedCompanyFields = {
  name: string
  openingBalance: OpeningBalanceDto | null
}

export type ParsedListQuery = {
  search: string
  limit: number
  offset: number
}

export const DEFAULT_PAGE_SIZE = 25
export const MAX_PAGE_SIZE = 100

type UnknownRecord = Record<string, unknown>

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function hasOnlyKeys(value: UnknownRecord, allowed: readonly string[]): boolean {
  return Object.keys(value).every((key) => allowed.includes(key))
}

function isCalendarDate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!match) {
    return false
  }

  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  if (year < 1 || month < 1 || month > 12 || day < 1) {
    return false
  }

  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0)
  const daysInMonth = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
  return day <= (daysInMonth[month - 1] ?? 0)
}

function parseOpeningBalance(
  value: unknown,
  errors: Partial<Record<CompanyField, string>>
): OpeningBalanceDto | null {
  if (value === null) {
    return null
  }
  if (!isRecord(value) || !hasOnlyKeys(value, ['amountPaise', 'direction', 'openingDate'])) {
    errors.openingBalance = 'Opening balance must be empty or a valid balance.'
    return null
  }

  const amount = value['amountPaise']
  if (typeof amount !== 'string' || !isCanonicalPaise(amount)) {
    errors.openingBalance = 'Enter a positive amount in paise, such as 125000.'
  }

  const direction = value['direction']
  if (direction !== 'owed' && direction !== 'advance') {
    errors.direction = 'Choose whether the company owes you or holds an advance.'
  }

  const openingDate = value['openingDate']
  if (openingDate !== null && (typeof openingDate !== 'string' || !isCalendarDate(openingDate))) {
    errors.openingDate = 'Enter a real date in YYYY-MM-DD format.'
  }

  if (Object.keys(errors).length > 0) {
    return null
  }

  return {
    amountPaise: amount as string,
    direction: direction as OpeningBalanceDto['direction'],
    openingDate: openingDate as string | null
  }
}

function parseCompanyFields(value: UnknownRecord, allowId = false): ParsedCompanyFields {
  const errors: Partial<Record<CompanyField, string>> = {}

  if (
    !hasOnlyKeys(value, allowId ? ['id', 'name', 'openingBalance'] : ['name', 'openingBalance'])
  ) {
    throw new CompanyModuleError('INVALID_INPUT', 'The company request contains unexpected fields.')
  }

  const rawName = value['name']
  let name = ''
  if (typeof rawName !== 'string' || rawName.trim() === '') {
    errors.name = 'Company name is required.'
  } else {
    name = rawName.trim()
    if (name.length > 120) {
      errors.name = 'Keep the name under 120 characters.'
    }
  }

  if (!Object.hasOwn(value, 'openingBalance')) {
    errors.openingBalance = 'Opening balance must be present, or null when there is none.'
  }
  const openingBalance = Object.hasOwn(value, 'openingBalance')
    ? parseOpeningBalance(value['openingBalance'], errors)
    : null

  if (Object.keys(errors).length > 0) {
    throw new CompanyModuleError('INVALID_INPUT', 'Check the highlighted fields.', errors)
  }

  return { name, openingBalance }
}

export function parseCreateCompanyInput(input: unknown): ParsedCompanyFields {
  if (!isRecord(input)) {
    throw new CompanyModuleError('INVALID_INPUT', 'The company details are missing.')
  }
  return parseCompanyFields(input)
}

export function parseUpdateCompanyInput(input: unknown): ParsedCompanyFields & { id: number } {
  if (!isRecord(input)) {
    throw new CompanyModuleError('INVALID_INPUT', 'The company details are missing.')
  }
  if (!hasOnlyKeys(input, ['id', 'name', 'openingBalance'])) {
    throw new CompanyModuleError('INVALID_INPUT', 'The company request contains unexpected fields.')
  }
  return { id: parseId(input['id']), ...parseCompanyFields(input, true) }
}

export function parseId(value: unknown): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 1) {
    throw new CompanyModuleError('INVALID_INPUT', 'The company id is invalid.')
  }
  return value
}

export function parseListQuery(input: unknown): ParsedListQuery {
  if (!isRecord(input) || !hasOnlyKeys(input, ['search', 'limit', 'offset'])) {
    throw new CompanyModuleError('INVALID_INPUT', 'The company list query is invalid.')
  }

  const rawSearch = input['search']
  if (rawSearch !== undefined && typeof rawSearch !== 'string') {
    throw new CompanyModuleError('INVALID_INPUT', 'The company search text must be a string.')
  }
  const search = rawSearch?.trim() ?? ''
  if (search.length > 120) {
    throw new CompanyModuleError('INVALID_INPUT', 'Search text must be 120 characters or fewer.')
  }

  const rawLimit = input['limit']
  const limit = rawLimit === undefined ? DEFAULT_PAGE_SIZE : rawLimit
  if (
    typeof limit !== 'number' ||
    !Number.isSafeInteger(limit) ||
    limit < 1 ||
    limit > MAX_PAGE_SIZE
  ) {
    throw new CompanyModuleError(
      'INVALID_INPUT',
      `Page size must be between 1 and ${MAX_PAGE_SIZE}.`
    )
  }

  const rawOffset = input['offset']
  const offset = rawOffset === undefined ? 0 : rawOffset
  if (typeof offset !== 'number' || !Number.isSafeInteger(offset) || offset < 0) {
    throw new CompanyModuleError('INVALID_INPUT', 'The page offset must be a non-negative integer.')
  }

  return { search, limit, offset }
}
