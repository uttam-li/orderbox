import type {
  BoxModelError,
  BoxModelErrorCode,
  BoxModelField,
  BoxModelFluteType,
  BoxModelSpec
} from '@shared/box-model'
import {
  BoxModelCalculationError,
  calculatePreview,
  type BoxModelCalculationField,
  type CalculationMode,
  type Ply
} from '@shared/box-model-calculation'
import { isCanonicalPaise } from '@shared/money'

const DEFAULT_PAGE_SIZE = 25
const MAX_PAGE_SIZE = 100
const MAX_NAME_LENGTH = 120
const MAX_NOTES_LENGTH = 2000

const SPEC_KEYS = [
  'modelName',
  'lengthMm',
  'widthMm',
  'heightMm',
  'flapMm',
  'topPaper',
  'flutePaper',
  'bottomPaper',
  'ply',
  'ups',
  'paperRatePaise',
  'linerRatePaise',
  'boxRatePaise',
  'conversionRate',
  'printing',
  'lamination',
  'calculationMode',
  'manualDecalInch',
  'manualCuttingInch',
  'notes',
  'paperNotes',
  'fluteType'
] as const

type UnknownRecord = Record<string, unknown>

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function hasOnlyKeys(value: UnknownRecord, allowed: readonly string[]): boolean {
  return Object.keys(value).every((key) => allowed.includes(key))
}

/** A rule the box model module rejected; IPC adapters turn this into a result. */
export class BoxModelModuleError extends Error {
  readonly code: BoxModelErrorCode
  readonly fieldErrors: Partial<Record<BoxModelField, string>> | undefined

  constructor(
    code: BoxModelErrorCode,
    message: string,
    fieldErrors?: Partial<Record<BoxModelField, string>>
  ) {
    super(message)
    this.name = 'BoxModelModuleError'
    this.code = code
    this.fieldErrors = fieldErrors
  }

  toApiError(): BoxModelError {
    return {
      code: this.code,
      message: this.message,
      ...(this.fieldErrors ? { fieldErrors: this.fieldErrors } : {})
    }
  }
}

export type ParsedListQuery = {
  companyId: number | null
  search: string
  limit: number
  offset: number
}

function isPositiveSafeInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0
}

function isPositiveFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0
}

function isNonNegativeFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
}

function isPly(value: unknown): value is Ply {
  return value === 3 || value === 5 || value === 7 || value === 9
}

function parseOptionalNotes(
  value: unknown,
  field: 'notes' | 'paperNotes',
  errors: Partial<Record<BoxModelField, string>>
): string | null {
  if (value === null || value === undefined) {
    return null
  }
  if (typeof value !== 'string') {
    errors[field] = 'Notes must be text.'
    return null
  }
  const trimmed = value.trim()
  if (trimmed.length > MAX_NOTES_LENGTH) {
    errors[field] = `Keep notes under ${MAX_NOTES_LENGTH} characters.`
    return null
  }
  return trimmed === '' ? null : trimmed
}

function calculationFieldToFormField(field: BoxModelCalculationField): BoxModelField | null {
  switch (field) {
    case 'paperRatePaise':
      return 'paperRate'
    case 'linerRatePaise':
      return 'linerRate'
    case 'boxRatePaise':
      return 'boxRate'
    case 'boxOrder':
      return null
    default:
      return field
  }
}

function validateCalculation(spec: BoxModelSpec): void {
  try {
    calculatePreview(spec)
  } catch (error) {
    if (!(error instanceof BoxModelCalculationError)) {
      throw error
    }
    const field = calculationFieldToFormField(error.field)
    if (field === null) {
      throw new BoxModelModuleError('INVALID_INPUT', 'The box model calculation is invalid.')
    }
    throw new BoxModelModuleError('INVALID_INPUT', 'Check the highlighted fields.', {
      [field]: 'This value cannot be used in the box model calculation.'
    })
  }
}

function parseSpec(value: UnknownRecord): BoxModelSpec {
  const errors: Partial<Record<BoxModelField, string>> = {}

  const rawName = value['modelName']
  let modelName = ''
  if (typeof rawName !== 'string' || rawName.trim() === '') {
    errors.modelName = 'Model name is required.'
  } else {
    modelName = rawName.trim()
    if (modelName.length > MAX_NAME_LENGTH) {
      errors.modelName = 'Keep the model name under 120 characters.'
    }
  }

  const dimensions = [
    ['lengthMm', 'Length'],
    ['widthMm', 'Width'],
    ['heightMm', 'Height'],
    ['flapMm', 'Flap']
  ] as const
  for (const [field, label] of dimensions) {
    if (!isPositiveSafeInteger(value[field])) {
      errors[field] = `${label} must be a whole number greater than zero.`
    }
  }

  const positiveNumbers = [
    ['topPaper', 'Top paper'],
    ['flutePaper', 'Flute paper'],
    ['bottomPaper', 'Bottom paper'],
    ['ups', 'UPS']
  ] as const
  for (const [field, label] of positiveNumbers) {
    if (!isPositiveFiniteNumber(value[field])) {
      errors[field] = `${label} must be a number greater than zero.`
    }
  }

  if (!isPly(value['ply'])) {
    errors.ply = 'Select 3, 5, 7 or 9 ply.'
  }

  const fluteType = value['fluteType']
  if (fluteType !== 'N' && fluteType !== 'E') {
    errors.fluteType = 'Choose N or E flute.'
  }

  const rates = [
    ['paperRatePaise', 'paperRate', 'Paper rate'],
    ['linerRatePaise', 'linerRate', 'Liner rate'],
    ['boxRatePaise', 'boxRate', 'Box rate']
  ] as const
  for (const [field, errorField, label] of rates) {
    if (typeof value[field] !== 'string' || !isCanonicalPaise(value[field])) {
      errors[errorField] = `${label} must be a positive whole number of paise.`
    }
  }

  const nonNegativeNumbers = [
    ['conversionRate', 'Conversion rate'],
    ['printing', 'Printing'],
    ['lamination', 'Lamination']
  ] as const
  for (const [field, label] of nonNegativeNumbers) {
    if (!isNonNegativeFiniteNumber(value[field])) {
      errors[field] = `${label} must be zero or a positive finite number.`
    }
  }

  const calculationMode = value['calculationMode']
  if (calculationMode !== 'auto' && calculationMode !== 'manual') {
    errors.calculationMode = 'Choose auto or manual calculation.'
  }

  let manualDecalInch: number | null = null
  let manualCuttingInch: number | null = null
  const rawDecal = value['manualDecalInch']
  const rawCutting = value['manualCuttingInch']
  if (calculationMode === 'manual') {
    if (isPositiveFiniteNumber(rawDecal)) {
      manualDecalInch = rawDecal
    } else {
      errors.manualDecalInch = 'Enter a decal size greater than zero.'
    }
    if (isPositiveFiniteNumber(rawCutting)) {
      manualCuttingInch = rawCutting
    } else {
      errors.manualCuttingInch = 'Enter a cutting size greater than zero.'
    }
  } else if (calculationMode === 'auto') {
    // Hidden manual inches are normalized away in auto mode, even when a draft
    // carried values over from manual mode.
    if (rawDecal !== null && rawDecal !== undefined && !isPositiveFiniteNumber(rawDecal)) {
      errors.manualDecalInch = 'Manual decal must be a positive number.'
    }
    if (rawCutting !== null && rawCutting !== undefined && !isPositiveFiniteNumber(rawCutting)) {
      errors.manualCuttingInch = 'Manual cutting must be a positive number.'
    }
  }

  const notes = parseOptionalNotes(value['notes'], 'notes', errors)
  const paperNotes = parseOptionalNotes(value['paperNotes'], 'paperNotes', errors)

  if (Object.keys(errors).length > 0) {
    throw new BoxModelModuleError('INVALID_INPUT', 'Check the highlighted fields.', errors)
  }

  const spec: BoxModelSpec = {
    modelName,
    lengthMm: value['lengthMm'] as number,
    widthMm: value['widthMm'] as number,
    heightMm: value['heightMm'] as number,
    flapMm: value['flapMm'] as number,
    topPaper: value['topPaper'] as number,
    flutePaper: value['flutePaper'] as number,
    bottomPaper: value['bottomPaper'] as number,
    ply: value['ply'] as Ply,
    ups: value['ups'] as number,
    paperRatePaise: value['paperRatePaise'] as string,
    linerRatePaise: value['linerRatePaise'] as string,
    boxRatePaise: value['boxRatePaise'] as string,
    conversionRate: value['conversionRate'] as number,
    printing: value['printing'] as number,
    lamination: value['lamination'] as number,
    calculationMode: calculationMode as CalculationMode,
    manualDecalInch,
    manualCuttingInch,
    notes,
    paperNotes,
    fluteType: fluteType as BoxModelFluteType
  }

  validateCalculation(spec)
  return spec
}

export function parseId(value: unknown): number {
  if (!isPositiveSafeInteger(value)) {
    throw new BoxModelModuleError('INVALID_INPUT', 'The box model id is invalid.')
  }
  return value
}

export function parseCreateBoxModelInput(input: unknown): BoxModelSpec & { companyId: number } {
  if (!isRecord(input)) {
    throw new BoxModelModuleError('INVALID_INPUT', 'The box model details are missing.')
  }
  if (!hasOnlyKeys(input, ['companyId', ...SPEC_KEYS])) {
    throw new BoxModelModuleError(
      'INVALID_INPUT',
      'The box model request contains unexpected fields.'
    )
  }

  const companyId = input['companyId']
  let companyIdError: Partial<Record<BoxModelField, string>> | undefined
  if (!isPositiveSafeInteger(companyId)) {
    companyIdError = { companyId: 'Select a company.' }
  }

  try {
    const spec = parseSpec(input)
    if (companyIdError) {
      throw new BoxModelModuleError(
        'INVALID_INPUT',
        'Check the highlighted fields.',
        companyIdError
      )
    }
    return { companyId: companyId as number, ...spec }
  } catch (error) {
    if (
      companyIdError &&
      error instanceof BoxModelModuleError &&
      error.code === 'INVALID_INPUT' &&
      error.fieldErrors
    ) {
      throw new BoxModelModuleError('INVALID_INPUT', error.message, {
        ...companyIdError,
        ...error.fieldErrors
      })
    }
    throw error
  }
}

export function parseUpdateBoxModelInput(input: unknown): BoxModelSpec & { id: number } {
  if (!isRecord(input)) {
    throw new BoxModelModuleError('INVALID_INPUT', 'The box model details are missing.')
  }
  if (!hasOnlyKeys(input, ['id', ...SPEC_KEYS])) {
    throw new BoxModelModuleError(
      'INVALID_INPUT',
      'The box model request contains unexpected fields.'
    )
  }

  return { id: parseId(input['id']), ...parseSpec(input) }
}

export function parseListQuery(input: unknown): ParsedListQuery {
  if (!isRecord(input) || !hasOnlyKeys(input, ['companyId', 'search', 'limit', 'offset'])) {
    throw new BoxModelModuleError('INVALID_INPUT', 'The box model list query is invalid.')
  }

  const rawCompanyId = input['companyId']
  let companyId: number | null = null
  if (rawCompanyId !== undefined) {
    if (!isPositiveSafeInteger(rawCompanyId)) {
      throw new BoxModelModuleError('INVALID_INPUT', 'The company filter is invalid.')
    }
    companyId = rawCompanyId
  }

  const rawSearch = input['search']
  if (rawSearch !== undefined && typeof rawSearch !== 'string') {
    throw new BoxModelModuleError('INVALID_INPUT', 'The box model search text must be a string.')
  }
  const search = rawSearch?.trim() ?? ''
  if (search.length > MAX_NAME_LENGTH) {
    throw new BoxModelModuleError('INVALID_INPUT', 'Search text must be 120 characters or fewer.')
  }

  const rawLimit = input['limit']
  const limit = rawLimit === undefined ? DEFAULT_PAGE_SIZE : rawLimit
  if (!isPositiveSafeInteger(limit) || limit > MAX_PAGE_SIZE) {
    throw new BoxModelModuleError(
      'INVALID_INPUT',
      `Page size must be between 1 and ${MAX_PAGE_SIZE}.`
    )
  }

  const rawOffset = input['offset']
  const offset = rawOffset === undefined ? 0 : rawOffset
  if (typeof offset !== 'number' || !Number.isSafeInteger(offset) || offset < 0) {
    throw new BoxModelModuleError(
      'INVALID_INPUT',
      'The page offset must be a non-negative integer.'
    )
  }

  return { companyId, search, limit, offset }
}
