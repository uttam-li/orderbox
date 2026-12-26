import {
  BoxModelCalculationError,
  calculatePreview,
  type BoxModelCalculationInput,
  type CalculationResult,
  type Ply
} from '@shared/box-model-calculation'
import { parseRupeesToPaise } from '@shared/money'
import { isMoneyAmount, isPositiveDecimal, isPositiveInteger } from '@renderer/lib/validation'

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
  fluteType: 'N' | 'E'
  ups: string
  paperRate: string
  linerRate: string
  boxRate: string
  conversionRate: string
  printing: string
  lamination: string
  calculationMode: 'auto' | 'manual'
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

function parsePositiveInteger(value: string): number | null {
  const trimmed = value.trim()
  if (!isPositiveInteger(trimmed)) {
    return null
  }
  const parsed = Number(trimmed)
  return Number.isSafeInteger(parsed) ? parsed : null
}

function parsePositiveDecimal(value: string): number | null {
  const trimmed = value.trim()
  if (!isPositiveDecimal(trimmed)) {
    return null
  }
  const parsed = Number(trimmed)
  return Number.isFinite(parsed) ? parsed : null
}

/** Blank optional rupee amounts count as zero, matching the stored defaults. */
function parseOptionalMoney(value: string): number | null {
  const trimmed = value.trim()
  if (trimmed === '') {
    return 0
  }
  if (!isMoneyAmount(trimmed)) {
    return null
  }
  const parsed = Number(trimmed)
  return Number.isFinite(parsed) ? parsed : null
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
  const conversionRate = parseOptionalMoney(values.conversionRate)
  const printing = parseOptionalMoney(values.printing)
  const lamination = parseOptionalMoney(values.lamination)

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
