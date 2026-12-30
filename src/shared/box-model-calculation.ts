// Formulas documented at docs/calculations.md — update both places when changing

import Decimal from 'decimal.js'
import { paiseToRupees } from './money'

export type Ply = 3 | 5 | 7 | 9
export type CalculationMode = 'auto' | 'manual'

/**
 * Only the Box Model fields the formulas read. Persisted rows, form values and
 * IPC DTOs are mapped to this shape at their own boundaries.
 */
export type BoxModelCalculationInput = {
  lengthMm: number
  widthMm: number
  heightMm: number
  flapMm: number
  topPaper: number
  flutePaper: number
  bottomPaper: number
  ply: Ply
  ups: number
  paperRatePaise: string
  linerRatePaise: string
  boxRatePaise: string
  conversionRate: number
  printing: number
  lamination: number
  calculationMode: CalculationMode
  manualDecalInch: number | null
  manualCuttingInch: number | null
}

export type CalculationOverrides = {
  manualDecalInch?: number
  manualCuttingInch?: number
}

export type CalculationResult = {
  decalInchRaw: number
  cuttingInchRaw: number
  decalInch: number
  cuttingInch: number
  linerGsm: number
  linerGsmWithPly: number
  paperWeight: number
  linerWeightPerLayer: number
  linerWeight: number
  boxTotalWeight: number
  paperValue: number
  linerValuePerLayer: number
  linerValue: number
  conversionValue: number
  boxTotalValue: number
  calculatedFinalValue: number
  effectiveRate: number
  paperCount: number
  linerCount: number
  paperLayers: number
  linerLayers: number
}

export type BoxModelCalculationField = keyof BoxModelCalculationInput | 'boxOrder'

/** Raised when calculation input breaks a numeric or domain precondition. */
export class BoxModelCalculationError extends Error {
  readonly field: BoxModelCalculationField

  constructor(field: BoxModelCalculationField, message: string) {
    super(message)
    this.name = 'BoxModelCalculationError'
    this.field = field
  }
}

/**
 * Bump when a formula change alters stored results. Purchase order snapshots
 * carry this value next to their calculation so old documents stay explainable.
 */
export const CALCULATION_VERSION = 1

const INCH_MM = new Decimal(25.4)
const CUTTING_ALLOWANCE_MM = new Decimal(50)
const PAPER_WEIGHT_DIVISOR = new Decimal(1550)
const GRAMS_PER_KILOGRAM = new Decimal(1000)

function invalid(field: BoxModelCalculationField, message: string): never {
  throw new BoxModelCalculationError(field, message)
}

function requirePositiveNumber(value: unknown, field: BoxModelCalculationField): Decimal {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
    invalid(field, `${field} must be a finite number greater than zero.`)
  }
  return new Decimal(value)
}

function requireNonNegativeNumber(value: unknown, field: BoxModelCalculationField): Decimal {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    invalid(field, `${field} must be a finite number of zero or more.`)
  }
  return new Decimal(value)
}

function requirePaiseRate(value: unknown, field: BoxModelCalculationField): Decimal {
  if (typeof value !== 'string' || !/^\d+$/.test(value)) {
    invalid(field, `${field} must be a whole number of paise written as digits.`)
  }
  return new Decimal(paiseToRupees(value))
}

function requireOverride(value: unknown, field: BoxModelCalculationField): Decimal | null {
  if (value === undefined) {
    return null
  }
  return requirePositiveNumber(value, field)
}

function isPly(value: unknown): value is Ply {
  return value === 3 || value === 5 || value === 7 || value === 9
}

function getLayerConfig(ply: Ply): { paperLayers: number; linerLayers: number } {
  switch (ply) {
    case 3:
      return { paperLayers: 1, linerLayers: 1 }
    case 5:
      return { paperLayers: 1, linerLayers: 2 }
    case 7:
      return { paperLayers: 1, linerLayers: 3 }
    case 9:
      return { paperLayers: 1, linerLayers: 4 }
    default:
      return invalid('ply', 'ply must be 3, 5, 7 or 9.')
  }
}

function ceilEvenInch(mmExpression: Decimal): Decimal {
  const inches = mmExpression.div(INCH_MM)
  return inches.div(2).ceil().mul(2)
}

function ceilInch(mmExpression: Decimal): Decimal {
  return mmExpression.div(INCH_MM).ceil()
}

/** Truncates toward zero to two decimals; intermediate math stays untruncated. */
function outputNumber(value: Decimal): number {
  return value.toDecimalPlaces(2, Decimal.ROUND_DOWN).toNumber()
}

/**
 * Computes box weights, cost and sheet counts. Valid input matches the legacy
 * Box Model calculator exactly; invalid input throws BoxModelCalculationError
 * rather than returning NaN.
 */
export function calculatePreview(
  model: BoxModelCalculationInput,
  boxOrder = 1,
  overrides: CalculationOverrides = {}
): CalculationResult {
  const lengthMm = requirePositiveNumber(model.lengthMm, 'lengthMm')
  const widthMm = requirePositiveNumber(model.widthMm, 'widthMm')
  const heightMm = requirePositiveNumber(model.heightMm, 'heightMm')
  const flapMm = requirePositiveNumber(model.flapMm, 'flapMm')
  const topPaper = requirePositiveNumber(model.topPaper, 'topPaper')
  const flutePaper = requirePositiveNumber(model.flutePaper, 'flutePaper')
  const bottomPaper = requirePositiveNumber(model.bottomPaper, 'bottomPaper')
  const ups = requirePositiveNumber(model.ups, 'ups')
  const conversionRate = requireNonNegativeNumber(model.conversionRate, 'conversionRate')
  const printing = requireNonNegativeNumber(model.printing, 'printing')
  const lamination = requireNonNegativeNumber(model.lamination, 'lamination')

  if (!isPly(model.ply)) {
    invalid('ply', 'ply must be 3, 5, 7 or 9.')
  }
  if (model.calculationMode !== 'auto' && model.calculationMode !== 'manual') {
    invalid('calculationMode', 'calculationMode must be auto or manual.')
  }
  if (typeof boxOrder !== 'number' || !Number.isSafeInteger(boxOrder) || boxOrder < 1) {
    invalid('boxOrder', 'boxOrder must be a whole number greater than zero.')
  }

  const paperRate = requirePaiseRate(model.paperRatePaise, 'paperRatePaise')
  const linerRate = requirePaiseRate(model.linerRatePaise, 'linerRatePaise')
  const boxRate = requirePaiseRate(model.boxRatePaise, 'boxRatePaise')

  const decalOverride = requireOverride(overrides.manualDecalInch, 'manualDecalInch')
  const cuttingOverride = requireOverride(overrides.manualCuttingInch, 'manualCuttingInch')

  const { paperLayers, linerLayers } = getLayerConfig(model.ply)

  const decalInchRaw = heightMm.add(flapMm).add(flapMm).div(INCH_MM)
  const cuttingInchRaw = lengthMm.add(widthMm).add(CUTTING_ALLOWANCE_MM).div(INCH_MM)
  const decalInchCalculated = ceilEvenInch(heightMm.add(flapMm).add(flapMm))
  const cuttingInchCalculated = ceilInch(lengthMm.add(widthMm).add(CUTTING_ALLOWANCE_MM))

  // Legacy precedence: an override always wins, then stored manual inches in
  // manual mode, otherwise the auto-rounded inches.
  let effectiveManualDecal: Decimal | null = decalOverride
  let effectiveManualCutting: Decimal | null = cuttingOverride
  if (model.calculationMode === 'manual') {
    if (!effectiveManualDecal) {
      effectiveManualDecal = requirePositiveNumber(model.manualDecalInch, 'manualDecalInch')
    }
    if (!effectiveManualCutting) {
      effectiveManualCutting = requirePositiveNumber(model.manualCuttingInch, 'manualCuttingInch')
    }
  }

  const decalInch = effectiveManualDecal ?? decalInchCalculated
  const cuttingInch = effectiveManualCutting ?? cuttingInchCalculated

  const linerGsm = flutePaper.mul(0.4).add(flutePaper).add(bottomPaper)

  const paperWeight = decalInch
    .mul(cuttingInch)
    .mul(topPaper)
    .mul(paperLayers)
    .div(PAPER_WEIGHT_DIVISOR)

  const linerWeightPerLayer = decalInch.mul(cuttingInch).mul(linerGsm).div(PAPER_WEIGHT_DIVISOR)

  const linerWeight = linerWeightPerLayer.mul(linerLayers)
  const boxTotalWeight = paperWeight.add(linerWeight)

  const paperValue = paperWeight.mul(paperRate).div(GRAMS_PER_KILOGRAM)
  const linerValuePerLayer = linerWeightPerLayer.mul(linerRate).div(GRAMS_PER_KILOGRAM)
  const linerValue = linerValuePerLayer.mul(linerLayers)
  const conversionValue = boxTotalWeight.mul(conversionRate).div(GRAMS_PER_KILOGRAM)
  const boxTotalValue = paperValue.add(linerValue).add(conversionValue)
  const calculatedFinalValue = boxTotalValue.add(printing).add(lamination).div(ups)

  const paperCount = new Decimal(boxOrder).mul(paperLayers).div(ups)
  const linerCount = new Decimal(boxOrder).mul(linerLayers).div(ups)

  return {
    decalInchRaw: outputNumber(effectiveManualDecal ?? decalInchRaw),
    cuttingInchRaw: outputNumber(effectiveManualCutting ?? cuttingInchRaw),
    decalInch: outputNumber(decalInch),
    cuttingInch: outputNumber(cuttingInch),
    linerGsm: outputNumber(linerGsm),
    linerGsmWithPly: outputNumber(linerGsm.mul(linerLayers)),
    paperWeight: outputNumber(paperWeight),
    linerWeightPerLayer: outputNumber(linerWeightPerLayer),
    linerWeight: outputNumber(linerWeight),
    boxTotalWeight: outputNumber(boxTotalWeight),
    paperValue: outputNumber(paperValue),
    linerValuePerLayer: outputNumber(linerValuePerLayer),
    linerValue: outputNumber(linerValue),
    conversionValue: outputNumber(conversionValue),
    boxTotalValue: outputNumber(boxTotalValue),
    calculatedFinalValue: outputNumber(calculatedFinalValue),
    effectiveRate: outputNumber(boxRate),
    paperCount: outputNumber(paperCount),
    linerCount: outputNumber(linerCount),
    paperLayers,
    linerLayers
  }
}
