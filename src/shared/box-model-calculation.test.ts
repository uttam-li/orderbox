import { describe, expect, it } from 'vitest'
import {
  BoxModelCalculationError,
  CALCULATION_VERSION,
  calculatePreview,
  type BoxModelCalculationField,
  type BoxModelCalculationInput,
  type CalculationOverrides,
  type CalculationResult
} from './box-model-calculation'

/** Five-ply auto model also used as the worked example in docs/calculations.md. */
const AUTO_MODEL: BoxModelCalculationInput = {
  lengthMm: 305,
  widthMm: 205,
  heightMm: 150,
  flapMm: 45,
  topPaper: 180,
  flutePaper: 120,
  bottomPaper: 180,
  ply: 5,
  ups: 4,
  paperRatePaise: '5250',
  linerRatePaise: '4800',
  boxRatePaise: '13500',
  conversionRate: 2.5,
  printing: 3.25,
  lamination: 1.25,
  calculationMode: 'auto',
  manualDecalInch: null,
  manualCuttingInch: null
}

const MANUAL_FIELDS: Partial<BoxModelCalculationInput> = {
  lengthMm: 400,
  widthMm: 300,
  heightMm: 200,
  flapMm: 40,
  topPaper: 180,
  flutePaper: 140,
  bottomPaper: 180,
  ups: 2.5,
  calculationMode: 'manual',
  manualDecalInch: 96.5,
  manualCuttingInch: 82.25
}

const NUMERIC_RESULT_FIELDS: Array<keyof CalculationResult> = [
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
  'linerCount'
]

function model(overrides: Partial<BoxModelCalculationInput> = {}): BoxModelCalculationInput {
  return { ...AUTO_MODEL, ...overrides }
}

function manualModel(overrides: Partial<BoxModelCalculationInput> = {}): BoxModelCalculationInput {
  return model({ ...MANUAL_FIELDS, ...overrides })
}

function expectAtMostTwoDecimals(result: CalculationResult): void {
  for (const field of NUMERIC_RESULT_FIELDS) {
    expect(Number(result[field].toFixed(2)), field).toBe(result[field])
  }
}

function calculationError(run: () => unknown): BoxModelCalculationError {
  try {
    run()
  } catch (error) {
    if (error instanceof BoxModelCalculationError) {
      return error
    }
    throw error
  }
  throw new Error('Expected the calculation to reject its input.')
}

describe('calculatePreview arithmetic', () => {
  it('matches the worked auto-mode example with truncation and full-precision intermediates', () => {
    const result = calculatePreview(model(), 100)

    expect(result).toEqual({
      decalInchRaw: 9.44,
      cuttingInchRaw: 22.04,
      decalInch: 10,
      cuttingInch: 23,
      linerGsm: 348,
      linerGsmWithPly: 696,
      paperWeight: 26.7,
      linerWeightPerLayer: 51.63,
      linerWeight: 103.27,
      boxTotalWeight: 129.98,
      paperValue: 1.4,
      linerValuePerLayer: 2.47,
      linerValue: 4.95,
      conversionValue: 0.32,
      boxTotalValue: 6.68,
      calculatedFinalValue: 2.79,
      effectiveRate: 135,
      paperCount: 25,
      linerCount: 50,
      paperLayers: 1,
      linerLayers: 2
    })
    expectAtMostTwoDecimals(result)

    // Final cost is 2.7961...: truncated down to 2.79, not rounded to 2.80.
    expect(result.calculatedFinalValue).toBe(2.79)
    // 1.4022... + 4.9573... + 0.3249... = 6.6845..., not the sum of truncated parts.
    expect(result.boxTotalValue).toBe(6.68)
    // 26.7096... + 103.2774... = 129.9870..., not 26.70 + 103.27.
    expect(result.boxTotalWeight).toBe(129.98)
  })

  it('matches the worked manual-mode example including fractional sheet counts', () => {
    const result = calculatePreview(manualModel(), 7)

    expect(result).toEqual({
      decalInchRaw: 96.5,
      cuttingInchRaw: 82.25,
      decalInch: 96.5,
      cuttingInch: 82.25,
      linerGsm: 376,
      linerGsmWithPly: 752,
      paperWeight: 921.73,
      linerWeightPerLayer: 1925.39,
      linerWeight: 3850.78,
      boxTotalWeight: 4772.51,
      paperValue: 48.39,
      linerValuePerLayer: 92.41,
      linerValue: 184.83,
      conversionValue: 11.93,
      boxTotalValue: 245.15,
      calculatedFinalValue: 99.86,
      effectiveRate: 135,
      paperCount: 2.8,
      linerCount: 5.6,
      paperLayers: 1,
      linerLayers: 2
    })
    expectAtMostTwoDecimals(result)
  })

  it.each([
    {
      ply: 3,
      linerLayers: 1,
      linerGsmWithPly: 348,
      linerWeight: 51.63,
      boxTotalWeight: 78.34,
      linerValue: 2.47,
      conversionValue: 0.19,
      boxTotalValue: 4.07,
      calculatedFinalValue: 2.14,
      linerCount: 0.25
    },
    {
      ply: 5,
      linerLayers: 2,
      linerGsmWithPly: 696,
      linerWeight: 103.27,
      boxTotalWeight: 129.98,
      linerValue: 4.95,
      conversionValue: 0.32,
      boxTotalValue: 6.68,
      calculatedFinalValue: 2.79,
      linerCount: 0.5
    },
    {
      ply: 7,
      linerLayers: 3,
      linerGsmWithPly: 1044,
      linerWeight: 154.91,
      boxTotalWeight: 181.62,
      linerValue: 7.43,
      conversionValue: 0.45,
      boxTotalValue: 9.29,
      calculatedFinalValue: 3.44,
      linerCount: 0.75
    },
    {
      ply: 9,
      linerLayers: 4,
      linerGsmWithPly: 1392,
      linerWeight: 206.55,
      boxTotalWeight: 233.26,
      linerValue: 9.91,
      conversionValue: 0.58,
      boxTotalValue: 11.9,
      calculatedFinalValue: 4.1,
      linerCount: 1
    }
  ])(
    'handles $ply ply with paper layers and liner layers',
    ({
      ply,
      linerLayers,
      linerGsmWithPly,
      linerWeight,
      boxTotalWeight,
      linerValue,
      conversionValue,
      boxTotalValue,
      calculatedFinalValue,
      linerCount
    }) => {
      const result = calculatePreview(model({ ply: ply as 3 | 5 | 7 | 9 }))

      expect(result).toMatchObject({
        paperLayers: 1,
        linerLayers,
        linerGsm: 348,
        linerGsmWithPly,
        paperWeight: 26.7,
        linerWeightPerLayer: 51.63,
        linerWeight,
        boxTotalWeight,
        paperValue: 1.4,
        linerValuePerLayer: 2.47,
        linerValue,
        conversionValue,
        boxTotalValue,
        calculatedFinalValue,
        paperCount: 0.25,
        linerCount
      })
    }
  )

  it.each([
    { label: 'exact even inch', patch: { heightMm: 174, flapMm: 40 }, decalInch: 10 },
    { label: 'exact odd inch', patch: { heightMm: 87, flapMm: 20 }, decalInch: 6 },
    { label: 'just above an even inch', patch: { heightMm: 175, flapMm: 40 }, decalInch: 12 },
    { label: 'just below an even inch', patch: { heightMm: 173, flapMm: 40 }, decalInch: 10 }
  ])('rounds decal up to an even inch at $label', ({ patch, decalInch }) => {
    expect(calculatePreview(model(patch)).decalInch).toBe(decalInch)
  })

  it.each([
    { label: 'exact whole inch', patch: { lengthMm: 200, widthMm: 4 }, cuttingInch: 10 },
    { label: 'just above a whole inch', patch: { lengthMm: 201, widthMm: 4 }, cuttingInch: 11 },
    { label: 'just below a whole inch', patch: { lengthMm: 199, widthMm: 4 }, cuttingInch: 10 }
  ])('rounds cutting up to a whole inch at $label', ({ patch, cuttingInch }) => {
    expect(calculatePreview(model(patch)).cuttingInch).toBe(cuttingInch)
  })

  it('affects only sheet counts when boxOrder changes', () => {
    const oneBox = calculatePreview(model())
    const hundredBoxes = calculatePreview(model(), 100)

    expect(oneBox.paperCount).toBe(0.25)
    expect(oneBox.linerCount).toBe(0.5)
    expect(hundredBoxes.paperCount).toBe(25)
    expect(hundredBoxes.linerCount).toBe(50)
    expect({
      ...hundredBoxes,
      paperCount: oneBox.paperCount,
      linerCount: oneBox.linerCount
    }).toEqual(oneBox)
  })

  it('allows zero conversion, printing and lamination', () => {
    const result = calculatePreview(model({ conversionRate: 0, printing: 0, lamination: 0 }), 100)

    expect(result.conversionValue).toBe(0)
    expect(result.boxTotalValue).toBe(6.35)
    expect(result.calculatedFinalValue).toBe(1.58)
  })

  it('reads legacy paise text with leading zeros through shared money helpers', () => {
    const legacy = model({
      paperRatePaise: '005250',
      linerRatePaise: '004800',
      boxRatePaise: '0013500'
    })

    expect(calculatePreview(legacy, 100)).toEqual(calculatePreview(model(), 100))
    expect(calculatePreview(model({ paperRatePaise: '0' }), 100).paperValue).toBe(0)
  })
})

describe('calculatePreview manual precedence', () => {
  it('ignores stored manual inches in auto mode', () => {
    const withStoredManual = model({ manualDecalInch: 50, manualCuttingInch: 40 })

    expect(calculatePreview(withStoredManual, 100)).toEqual(calculatePreview(model(), 100))
  })

  it('applies an override even in auto mode, as the legacy calculator did', () => {
    const result = calculatePreview(model(), 100, { manualDecalInch: 30 })

    expect(result.decalInchRaw).toBe(30)
    expect(result.decalInch).toBe(30)
    expect(result.cuttingInchRaw).toBe(22.04)
    expect(result.cuttingInch).toBe(23)
  })

  it('lets an override win over the stored manual value and leaves the other side stored', () => {
    const result = calculatePreview(manualModel(), 7, { manualDecalInch: 50 })
    const storedEquivalent = calculatePreview(manualModel({ manualDecalInch: 50 }), 7)

    expect(result).toEqual(storedEquivalent)
    expect(result.decalInchRaw).toBe(50)
    expect(result.decalInch).toBe(50)
    expect(result.cuttingInchRaw).toBe(82.25)
    expect(result.cuttingInch).toBe(82.25)
  })

  it('supports a manual preview from overrides alone when stored inches are null', () => {
    const preview = calculatePreview(
      manualModel({ manualDecalInch: null, manualCuttingInch: null }),
      7,
      { manualDecalInch: 96.5, manualCuttingInch: 82.25 }
    )

    expect(preview).toEqual(calculatePreview(manualModel(), 7))
  })

  it('requires stored manual inches in manual mode when no override is supplied', () => {
    expect(
      calculationError(() => calculatePreview(manualModel({ manualDecalInch: null }), 7)).field
    ).toBe('manualDecalInch')
    expect(
      calculationError(() => calculatePreview(manualModel({ manualCuttingInch: null }), 7)).field
    ).toBe('manualCuttingInch')
  })
})

describe('calculatePreview validation', () => {
  const invalidModels: Array<[BoxModelCalculationField, Partial<BoxModelCalculationInput>]> = [
    ['lengthMm', { lengthMm: 0 }],
    ['widthMm', { widthMm: -1 }],
    ['heightMm', { heightMm: Number.NaN }],
    ['flapMm', { flapMm: Number.POSITIVE_INFINITY }],
    ['topPaper', { topPaper: 0 }],
    ['flutePaper', { flutePaper: -5 }],
    ['bottomPaper', { bottomPaper: Number.NaN }],
    ['ups', { ups: 0 }],
    ['conversionRate', { conversionRate: -0.01 }],
    ['printing', { printing: Number.NaN }],
    ['lamination', { lamination: Number.POSITIVE_INFINITY }],
    ['paperRatePaise', { paperRatePaise: '12.5' }],
    ['linerRatePaise', { linerRatePaise: '-4800' }],
    ['boxRatePaise', { boxRatePaise: '' }],
    ['ply', { ply: 4 as unknown as BoxModelCalculationInput['ply'] }],
    [
      'calculationMode',
      { calculationMode: 'other' as unknown as BoxModelCalculationInput['calculationMode'] }
    ],
    ['manualDecalInch', { calculationMode: 'manual', manualDecalInch: 0 }]
  ]

  it.each(invalidModels)('rejects invalid %s with a typed error', (field, patch) => {
    const error = calculationError(() => calculatePreview(model(patch)))

    expect(error).toBeInstanceOf(BoxModelCalculationError)
    expect(error.field).toBe(field)
  })

  it.each([0, -5, 1.5, Number.NaN, Number.POSITIVE_INFINITY])('rejects boxOrder %s', (boxOrder) => {
    expect(calculationError(() => calculatePreview(model(), boxOrder)).field).toBe('boxOrder')
  })

  const invalidOverrides: Array<[BoxModelCalculationField, CalculationOverrides]> = [
    ['manualDecalInch', { manualDecalInch: Number.NaN }],
    ['manualDecalInch', { manualDecalInch: 0 }],
    ['manualCuttingInch', { manualCuttingInch: -1 }],
    ['manualCuttingInch', { manualCuttingInch: Number.POSITIVE_INFINITY }]
  ]

  it.each(invalidOverrides)('rejects an invalid %s override', (field, overrides) => {
    const error = calculationError(() => calculatePreview(manualModel(), 1, overrides))

    expect(error.field).toBe(field)
  })

  it('treats an explicitly undefined override as absent', () => {
    const overrides = { manualDecalInch: undefined } as unknown as CalculationOverrides

    expect(calculatePreview(manualModel(), 7, overrides)).toEqual(
      calculatePreview(manualModel(), 7)
    )
  })

  it('exposes a calculation version for stored snapshots', () => {
    expect(CALCULATION_VERSION).toBe(1)
  })
})
