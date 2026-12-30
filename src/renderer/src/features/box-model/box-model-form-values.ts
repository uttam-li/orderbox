import type {
  BoxModelDetail,
  BoxModelField,
  BoxModelFluteType,
  BoxModelSpec
} from '@shared/box-model'
import {
  BoxModelCalculationError,
  calculatePreview,
  type BoxModelCalculationInput,
  type CalculationResult,
  type CalculationMode,
  type Ply
} from '@shared/box-model-calculation'
import { paiseToRupees, parseRupeesToPaise } from '@shared/money'
import { isBlank } from '@renderer/lib/validation'

export type BoxModelFormValues = {
  companyId: string
  modelName: string
  lengthMm: string
  widthMm: string
  heightMm: string
  flapMm: string
  topPaper: string
  flutePaper: string
  bottomPaper: string
  ply: string
  fluteType: BoxModelFluteType
  ups: string
  paperRate: string
  linerRate: string
  boxRate: string
  conversionRate: string
  printing: string
  lamination: string
  calculationMode: CalculationMode
  manualDecalInch: string
  manualCuttingInch: string
  notes: string
  paperNotes: string
}

export const EMPTY_BOX_MODEL_FORM_VALUES: BoxModelFormValues = {
  companyId: '',
  modelName: '',
  lengthMm: '',
  widthMm: '',
  heightMm: '',
  flapMm: '',
  topPaper: '',
  flutePaper: '',
  bottomPaper: '',
  ply: '',
  fluteType: 'N',
  ups: '',
  paperRate: '',
  linerRate: '',
  boxRate: '',
  conversionRate: '',
  printing: '',
  lamination: '',
  calculationMode: 'auto',
  manualDecalInch: '',
  manualCuttingInch: '',
  notes: '',
  paperNotes: ''
}

const MAX_NAME_LENGTH = 120
const MAX_NOTES_LENGTH = 2000
const MONEY_PATTERN = /^\d+(?:\.\d{1,2})?$/
const DECIMAL_PATTERN = /^\d+(?:\.\d+)?$/

function parsePositiveInteger(value: string): number | null {
  const trimmed = value.trim()
  if (!/^\d+$/.test(trimmed)) {
    return null
  }
  const parsed = Number(trimmed)
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null
}

function parsePositiveDecimal(value: string): number | null {
  const trimmed = value.trim()
  if (!DECIMAL_PATTERN.test(trimmed)) {
    return null
  }
  const parsed = Number(trimmed)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null
}

/** Blank optional rupee amounts count as zero, matching the stored defaults. */
function parseOptionalNonNegativeDecimal(value: string): number | null {
  const trimmed = value.trim()
  if (trimmed === '') {
    return 0
  }
  if (!DECIMAL_PATTERN.test(trimmed)) {
    return null
  }
  const parsed = Number(trimmed)
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null
}

function parsePly(value: string): Ply | null {
  switch (value.trim()) {
    case '3':
      return 3
    case '5':
      return 5
    case '7':
      return 7
    case '9':
      return 9
    default:
      return null
  }
}

export function requiredPositiveInteger(value: string): true | string {
  if (isBlank(value)) {
    return 'This field is required'
  }
  return parsePositiveInteger(value) !== null || 'Enter a whole number greater than zero'
}

export function requiredPositiveDecimal(value: string): true | string {
  if (isBlank(value)) {
    return 'This field is required'
  }
  return parsePositiveDecimal(value) !== null || 'Enter a number greater than zero'
}

export function requiredMoney(value: string): true | string {
  const trimmed = value.trim()
  if (trimmed === '') {
    return 'This field is required'
  }
  if (!MONEY_PATTERN.test(trimmed)) {
    return 'Enter an amount like 1250 or 1250.50'
  }
  return (
    parseRupeesToPaise(trimmed) !== null ||
    'Amount must be greater than zero and within the allowed limit'
  )
}

export function optionalNonNegativeDecimal(value: string): true | string {
  if (isBlank(value)) {
    return true
  }
  return parseOptionalNonNegativeDecimal(value) !== null || 'Enter zero or a positive number'
}

/**
 * Narrows untrusted form strings into the calculation module's typed input.
 * Returns null while any calculation field is blank or invalid so callers can
 * render an incomplete preview without throwing.
 */
export function boxModelCalculationInput(
  values: BoxModelFormValues
): BoxModelCalculationInput | null {
  const lengthMm = parsePositiveInteger(values.lengthMm)
  const widthMm = parsePositiveInteger(values.widthMm)
  const heightMm = parsePositiveInteger(values.heightMm)
  const flapMm = parsePositiveInteger(values.flapMm)
  const topPaper = parsePositiveDecimal(values.topPaper)
  const flutePaper = parsePositiveDecimal(values.flutePaper)
  const bottomPaper = parsePositiveDecimal(values.bottomPaper)
  const ply = parsePly(values.ply)
  const ups = parsePositiveDecimal(values.ups)
  const paperRatePaise = parseRupeesToPaise(values.paperRate)
  const linerRatePaise = parseRupeesToPaise(values.linerRate)
  const boxRatePaise = parseRupeesToPaise(values.boxRate)
  const conversionRate = parseOptionalNonNegativeDecimal(values.conversionRate)
  const printing = parseOptionalNonNegativeDecimal(values.printing)
  const lamination = parseOptionalNonNegativeDecimal(values.lamination)

  if (
    lengthMm === null ||
    widthMm === null ||
    heightMm === null ||
    flapMm === null ||
    topPaper === null ||
    flutePaper === null ||
    bottomPaper === null ||
    ply === null ||
    ups === null ||
    paperRatePaise === null ||
    linerRatePaise === null ||
    boxRatePaise === null ||
    conversionRate === null ||
    printing === null ||
    lamination === null
  ) {
    return null
  }

  let manualDecalInch: number | null = null
  let manualCuttingInch: number | null = null
  if (values.calculationMode === 'manual') {
    manualDecalInch = parsePositiveDecimal(values.manualDecalInch)
    manualCuttingInch = parsePositiveDecimal(values.manualCuttingInch)
    if (manualDecalInch === null || manualCuttingInch === null) {
      return null
    }
  }

  return {
    lengthMm,
    widthMm,
    heightMm,
    flapMm,
    topPaper,
    flutePaper,
    bottomPaper,
    ply,
    ups,
    paperRatePaise,
    linerRatePaise,
    boxRatePaise,
    conversionRate,
    printing,
    lamination,
    calculationMode: values.calculationMode,
    manualDecalInch,
    manualCuttingInch
  }
}

/** Renderer preview only: Main recomputes from validated data when saving. */
export function calculateBoxModelPreview(
  values: BoxModelFormValues,
  boxOrder = 1
): CalculationResult | null {
  const model = boxModelCalculationInput(values)
  if (!model) {
    return null
  }
  try {
    return calculatePreview(model, boxOrder)
  } catch (error) {
    if (error instanceof BoxModelCalculationError) {
      return null
    }
    throw error
  }
}

export function boxModelToFormValues(model: BoxModelDetail): BoxModelFormValues {
  return {
    companyId: String(model.companyId),
    modelName: model.modelName,
    lengthMm: String(model.lengthMm),
    widthMm: String(model.widthMm),
    heightMm: String(model.heightMm),
    flapMm: String(model.flapMm),
    topPaper: String(model.topPaper),
    flutePaper: String(model.flutePaper),
    bottomPaper: String(model.bottomPaper),
    ply: String(model.ply),
    fluteType: model.fluteType,
    ups: String(model.ups),
    paperRate: paiseToRupees(model.paperRatePaise),
    linerRate: paiseToRupees(model.linerRatePaise),
    boxRate: paiseToRupees(model.boxRatePaise),
    conversionRate: String(model.conversionRate),
    printing: String(model.printing),
    lamination: String(model.lamination),
    calculationMode: model.calculationMode,
    manualDecalInch: model.manualDecalInch === null ? '' : String(model.manualDecalInch),
    manualCuttingInch: model.manualCuttingInch === null ? '' : String(model.manualCuttingInch),
    notes: model.notes ?? '',
    paperNotes: model.paperNotes ?? ''
  }
}

export type BoxModelSpecEdit =
  | { ok: true; value: BoxModelSpec }
  | { ok: false; fieldErrors: Partial<Record<BoxModelField, string>> }

function invalidMessage(result: true | string): string {
  return result === true ? '' : result
}

/** Turns form text into the IPC spec, matching Main's validation rules. */
export function formValuesToBoxModelSpec(values: BoxModelFormValues): BoxModelSpecEdit {
  const fieldErrors: Partial<Record<BoxModelField, string>> = {}

  const modelName = values.modelName.trim()
  if (modelName === '') {
    fieldErrors.modelName = 'Model name is required.'
  } else if (modelName.length > MAX_NAME_LENGTH) {
    fieldErrors.modelName = 'Keep the model name under 120 characters.'
  }

  const lengthMm = parsePositiveInteger(values.lengthMm)
  if (lengthMm === null) {
    fieldErrors.lengthMm = invalidMessage(requiredPositiveInteger(values.lengthMm))
  }
  const widthMm = parsePositiveInteger(values.widthMm)
  if (widthMm === null) {
    fieldErrors.widthMm = invalidMessage(requiredPositiveInteger(values.widthMm))
  }
  const heightMm = parsePositiveInteger(values.heightMm)
  if (heightMm === null) {
    fieldErrors.heightMm = invalidMessage(requiredPositiveInteger(values.heightMm))
  }
  const flapMm = parsePositiveInteger(values.flapMm)
  if (flapMm === null) {
    fieldErrors.flapMm = invalidMessage(requiredPositiveInteger(values.flapMm))
  }

  const topPaper = parsePositiveDecimal(values.topPaper)
  if (topPaper === null) {
    fieldErrors.topPaper = invalidMessage(requiredPositiveDecimal(values.topPaper))
  }
  const flutePaper = parsePositiveDecimal(values.flutePaper)
  if (flutePaper === null) {
    fieldErrors.flutePaper = invalidMessage(requiredPositiveDecimal(values.flutePaper))
  }
  const bottomPaper = parsePositiveDecimal(values.bottomPaper)
  if (bottomPaper === null) {
    fieldErrors.bottomPaper = invalidMessage(requiredPositiveDecimal(values.bottomPaper))
  }

  const ply = parsePly(values.ply)
  if (ply === null) {
    fieldErrors.ply = 'Select the ply count.'
  }

  const fluteType = values.fluteType === 'N' || values.fluteType === 'E' ? values.fluteType : null
  if (fluteType === null) {
    fieldErrors.fluteType = 'Choose N or E flute.'
  }

  const ups = parsePositiveDecimal(values.ups)
  if (ups === null) {
    fieldErrors.ups = invalidMessage(requiredPositiveDecimal(values.ups))
  }

  const paperRatePaise = parseRupeesToPaise(values.paperRate)
  if (paperRatePaise === null) {
    fieldErrors.paperRate = invalidMessage(requiredMoney(values.paperRate))
  }
  const linerRatePaise = parseRupeesToPaise(values.linerRate)
  if (linerRatePaise === null) {
    fieldErrors.linerRate = invalidMessage(requiredMoney(values.linerRate))
  }
  const boxRatePaise = parseRupeesToPaise(values.boxRate)
  if (boxRatePaise === null) {
    fieldErrors.boxRate = invalidMessage(requiredMoney(values.boxRate))
  }

  const conversionRate = parseOptionalNonNegativeDecimal(values.conversionRate)
  if (conversionRate === null) {
    fieldErrors.conversionRate = invalidMessage(optionalNonNegativeDecimal(values.conversionRate))
  }
  const printing = parseOptionalNonNegativeDecimal(values.printing)
  if (printing === null) {
    fieldErrors.printing = invalidMessage(optionalNonNegativeDecimal(values.printing))
  }
  const lamination = parseOptionalNonNegativeDecimal(values.lamination)
  if (lamination === null) {
    fieldErrors.lamination = invalidMessage(optionalNonNegativeDecimal(values.lamination))
  }

  const calculationMode = values.calculationMode
  if (calculationMode !== 'auto' && calculationMode !== 'manual') {
    fieldErrors.calculationMode = 'Choose auto or manual calculation.'
  }

  let manualDecalInch: number | null = null
  let manualCuttingInch: number | null = null
  if (calculationMode === 'manual') {
    manualDecalInch = parsePositiveDecimal(values.manualDecalInch)
    if (manualDecalInch === null) {
      fieldErrors.manualDecalInch = invalidMessage(requiredPositiveDecimal(values.manualDecalInch))
    }
    manualCuttingInch = parsePositiveDecimal(values.manualCuttingInch)
    if (manualCuttingInch === null) {
      fieldErrors.manualCuttingInch = invalidMessage(
        requiredPositiveDecimal(values.manualCuttingInch)
      )
    }
  }

  const notes = values.notes.trim()
  if (notes.length > MAX_NOTES_LENGTH) {
    fieldErrors.notes = 'Keep notes under 2000 characters.'
  }
  const paperNotes = values.paperNotes.trim()
  if (paperNotes.length > MAX_NOTES_LENGTH) {
    fieldErrors.paperNotes = 'Keep paper notes under 2000 characters.'
  }

  if (Object.keys(fieldErrors).length > 0) {
    return { ok: false, fieldErrors }
  }

  return {
    ok: true,
    value: {
      modelName,
      lengthMm: lengthMm as number,
      widthMm: widthMm as number,
      heightMm: heightMm as number,
      flapMm: flapMm as number,
      topPaper: topPaper as number,
      flutePaper: flutePaper as number,
      bottomPaper: bottomPaper as number,
      ply: ply as Ply,
      ups: ups as number,
      paperRatePaise: paperRatePaise as string,
      linerRatePaise: linerRatePaise as string,
      boxRatePaise: boxRatePaise as string,
      conversionRate: conversionRate as number,
      printing: printing as number,
      lamination: lamination as number,
      calculationMode: calculationMode as CalculationMode,
      manualDecalInch,
      manualCuttingInch,
      notes: notes === '' ? null : notes,
      paperNotes: paperNotes === '' ? null : paperNotes,
      fluteType: fluteType as BoxModelFluteType
    }
  }
}

export function parseBoxModelCompanyId(value: string): number | null {
  const trimmed = value.trim()
  if (!/^[1-9]\d*$/.test(trimmed)) {
    return null
  }
  const id = Number(trimmed)
  return Number.isSafeInteger(id) ? id : null
}
