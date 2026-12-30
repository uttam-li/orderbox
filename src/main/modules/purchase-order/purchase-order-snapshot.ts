import type { BoxModelFluteType, BoxModelSpec } from '@shared/box-model'
import {
  CALCULATION_VERSION,
  calculatePreview,
  type CalculationMode,
  type CalculationResult,
  type Ply
} from '@shared/box-model-calculation'
import {
  PURCHASE_ORDER_SNAPSHOT_SCHEMA_VERSION,
  type PurchaseOrderSnapshot
} from '@shared/purchase-order'

/** The model join the purchase order module reads before capturing a snapshot. */
export interface SnapshotModelRow {
  id: number
  company_id: number
  company_name: string
  model_name: string
  length_mm: number
  width_mm: number
  height_mm: number
  flap_mm: number
  top_paper: number
  flute_paper: number
  bottom_paper: number
  ply: number
  ups: number
  paper_rate_paise: string
  liner_rate_paise: string
  box_rate_paise: string
  conversion_rate: number
  printing: number
  lamination: number
  calculation_mode: string
  manual_decal_inch: number | null
  manual_cutting_inch: number | null
  notes: string | null
  paper_notes: string | null
  flute_type: string
}

type UnknownRecord = Record<string, unknown>

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

function isPositiveNumber(value: unknown): value is number {
  return isFiniteNumber(value) && value > 0
}

function isNonNegativeNumber(value: unknown): value is number {
  return isFiniteNumber(value) && value >= 0
}

function isPositiveSafeInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0
}

function isPly(value: unknown): value is Ply {
  return value === 3 || value === 5 || value === 7 || value === 9
}

function isCalculationMode(value: unknown): value is CalculationMode {
  return value === 'auto' || value === 'manual'
}

function isFluteType(value: unknown): value is BoxModelFluteType {
  return value === 'N' || value === 'E'
}

function isPaiseDigits(value: unknown): value is string {
  return typeof value === 'string' && /^\d+$/.test(value)
}

function isNullableString(value: unknown): value is string | null {
  return value === null || typeof value === 'string'
}

function parseSpec(value: unknown): BoxModelSpec | null {
  if (!isRecord(value)) {
    return null
  }
  const {
    modelName,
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
    calculationMode,
    manualDecalInch,
    manualCuttingInch,
    notes,
    paperNotes,
    fluteType
  } = value

  if (
    typeof modelName !== 'string' ||
    !isPositiveSafeInteger(lengthMm) ||
    !isPositiveSafeInteger(widthMm) ||
    !isPositiveSafeInteger(heightMm) ||
    !isPositiveSafeInteger(flapMm) ||
    !isPositiveNumber(topPaper) ||
    !isPositiveNumber(flutePaper) ||
    !isPositiveNumber(bottomPaper) ||
    !isPly(ply) ||
    !isPositiveNumber(ups) ||
    !isPaiseDigits(paperRatePaise) ||
    !isPaiseDigits(linerRatePaise) ||
    !isPaiseDigits(boxRatePaise) ||
    !isNonNegativeNumber(conversionRate) ||
    !isNonNegativeNumber(printing) ||
    !isNonNegativeNumber(lamination) ||
    !isCalculationMode(calculationMode) ||
    !(manualDecalInch === null || isPositiveNumber(manualDecalInch)) ||
    !(manualCuttingInch === null || isPositiveNumber(manualCuttingInch)) ||
    !isNullableString(notes) ||
    !isNullableString(paperNotes) ||
    !isFluteType(fluteType)
  ) {
    return null
  }

  return {
    modelName,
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
    calculationMode,
    manualDecalInch,
    manualCuttingInch,
    notes,
    paperNotes,
    fluteType
  }
}

const CALCULATION_RESULT_FIELDS = [
  'decalInchRaw',
  'cuttingInchRaw',
  'decalInch',
  'cuttingInch',
  'linerGsm',
  'linerGsmWithPly',
  'paperWeight',
  'linerWeightPerLayer',
  'linerWeight',
  'boxTotalWeight',
  'paperValue',
  'linerValuePerLayer',
  'linerValue',
  'conversionValue',
  'boxTotalValue',
  'calculatedFinalValue',
  'effectiveRate',
  'paperCount',
  'linerCount',
  'paperLayers',
  'linerLayers'
] as const

type CalculationField = (typeof CALCULATION_RESULT_FIELDS)[number]

function parseCalculation(value: unknown): CalculationResult | null {
  if (!isRecord(value)) {
    return null
  }
  for (const field of CALCULATION_RESULT_FIELDS) {
    if (!isFiniteNumber(value[field])) {
      return null
    }
  }

  const read = (field: CalculationField): number => value[field] as number
  return {
    decalInchRaw: read('decalInchRaw'),
    cuttingInchRaw: read('cuttingInchRaw'),
    decalInch: read('decalInch'),
    cuttingInch: read('cuttingInch'),
    linerGsm: read('linerGsm'),
    linerGsmWithPly: read('linerGsmWithPly'),
    paperWeight: read('paperWeight'),
    linerWeightPerLayer: read('linerWeightPerLayer'),
    linerWeight: read('linerWeight'),
    boxTotalWeight: read('boxTotalWeight'),
    paperValue: read('paperValue'),
    linerValuePerLayer: read('linerValuePerLayer'),
    linerValue: read('linerValue'),
    conversionValue: read('conversionValue'),
    boxTotalValue: read('boxTotalValue'),
    calculatedFinalValue: read('calculatedFinalValue'),
    effectiveRate: read('effectiveRate'),
    paperCount: read('paperCount'),
    linerCount: read('linerCount'),
    paperLayers: read('paperLayers'),
    linerLayers: read('linerLayers')
  }
}

function specFromRow(row: SnapshotModelRow): BoxModelSpec {
  // Invalid stored mode/ply values are passed through so calculatePreview
  // rejects them loudly instead of silently calculating with a fallback.
  const calculationMode = row.calculation_mode as CalculationMode
  return {
    modelName: row.model_name,
    lengthMm: row.length_mm,
    widthMm: row.width_mm,
    heightMm: row.height_mm,
    flapMm: row.flap_mm,
    topPaper: row.top_paper,
    flutePaper: row.flute_paper,
    bottomPaper: row.bottom_paper,
    ply: row.ply as Ply,
    ups: row.ups,
    paperRatePaise: row.paper_rate_paise,
    linerRatePaise: row.liner_rate_paise,
    boxRatePaise: row.box_rate_paise,
    conversionRate: row.conversion_rate,
    printing: row.printing,
    lamination: row.lamination,
    calculationMode,
    // Hidden manual inches are not part of an auto-mode specification.
    manualDecalInch: calculationMode === 'manual' ? row.manual_decal_inch : null,
    manualCuttingInch: calculationMode === 'manual' ? row.manual_cutting_inch : null,
    notes: row.notes,
    paperNotes: row.paper_notes,
    fluteType: row.flute_type === 'E' ? 'E' : 'N'
  }
}

/**
 * Captures the model exactly as it exists now and computes its authoritative
 * figures in Main. Throws BoxModelCalculationError when stored data is invalid.
 */
export function buildPurchaseOrderSnapshot(
  row: SnapshotModelRow,
  boxOrder: number
): PurchaseOrderSnapshot {
  const spec = specFromRow(row)
  const calculation = calculatePreview(spec, boxOrder)
  return {
    schemaVersion: PURCHASE_ORDER_SNAPSHOT_SCHEMA_VERSION,
    calculationVersion: CALCULATION_VERSION,
    company: { id: row.company_id, name: row.company_name },
    model: { id: row.id, name: row.model_name, spec },
    boxOrder,
    calculation
  }
}

/**
 * Recomputes quantity-dependent figures from the snapshot's own specification,
 * so editing the ordered quantity never picks up later Box Model edits.
 */
export function rebuildSnapshotForBoxOrder(
  snapshot: PurchaseOrderSnapshot,
  boxOrder: number
): PurchaseOrderSnapshot {
  const calculation = calculatePreview(snapshot.model.spec, boxOrder)
  return {
    ...snapshot,
    schemaVersion: PURCHASE_ORDER_SNAPSHOT_SCHEMA_VERSION,
    calculationVersion: CALCULATION_VERSION,
    boxOrder,
    calculation
  }
}

/**
 * Reads a stored snapshot defensively. Legacy rows or corrupt JSON yield null
 * rather than breaking the purchase order read path.
 */
export function parsePurchaseOrderSnapshot(json: string): PurchaseOrderSnapshot | null {
  let value: unknown
  try {
    value = JSON.parse(json)
  } catch {
    return null
  }

  if (!isRecord(value)) {
    return null
  }
  if (value['schemaVersion'] !== PURCHASE_ORDER_SNAPSHOT_SCHEMA_VERSION) {
    return null
  }
  const calculationVersion = value['calculationVersion']
  const boxOrder = value['boxOrder']
  const company = value['company']
  const model = value['model']
  if (
    !isPositiveSafeInteger(calculationVersion) ||
    !isPositiveSafeInteger(boxOrder) ||
    !isRecord(company) ||
    !isRecord(model)
  ) {
    return null
  }

  const companyId = company['id']
  const companyName = company['name']
  const modelId = model['id']
  const modelName = model['name']
  const spec = parseSpec(model['spec'])
  const calculation = parseCalculation(value['calculation'])
  if (
    !isPositiveSafeInteger(companyId) ||
    typeof companyName !== 'string' ||
    !isPositiveSafeInteger(modelId) ||
    typeof modelName !== 'string' ||
    spec === null ||
    calculation === null
  ) {
    return null
  }

  return {
    schemaVersion: PURCHASE_ORDER_SNAPSHOT_SCHEMA_VERSION,
    calculationVersion,
    company: { id: companyId, name: companyName },
    model: { id: modelId, name: modelName, spec },
    boxOrder,
    calculation
  }
}
