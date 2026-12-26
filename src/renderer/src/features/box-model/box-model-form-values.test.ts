import { describe, expect, it } from 'vitest'
import {
  EMPTY_BOX_MODEL_FORM_VALUES,
  boxModelCalculationInput,
  calculateBoxModelPreview,
  type BoxModelFormValues
} from './box-model-form-values'

/** Form values matching the worked auto example in docs/calculations.md. */
const AUTO_VALUES: BoxModelFormValues = {
  ...EMPTY_BOX_MODEL_FORM_VALUES,
  companyId: '1',
  modelName: 'Worked example',
  lengthMm: '305',
  widthMm: '205',
  heightMm: '150',
  flapMm: '45',
  topPaper: '180',
  flutePaper: '120',
  bottomPaper: '180',
  ply: '5',
  fluteType: 'N',
  ups: '4',
  paperRate: '52.50',
  linerRate: '48',
  boxRate: '135',
  conversionRate: '2.50',
  printing: '3.25',
  lamination: '1.25'
}

function values(patch: Partial<BoxModelFormValues> = {}): BoxModelFormValues {
  return { ...AUTO_VALUES, ...patch }
}

const MANUAL_PATCH: Partial<BoxModelFormValues> = {
  lengthMm: '400',
  widthMm: '300',
  heightMm: '200',
  flapMm: '40',
  topPaper: '180',
  flutePaper: '140',
  bottomPaper: '180',
  ups: '2.5',
  calculationMode: 'manual',
  manualDecalInch: '96.5',
  manualCuttingInch: '82.25'
}

const REQUIRED_CALCULATION_FIELDS: Array<keyof BoxModelFormValues> = [
  'lengthMm',
  'widthMm',
  'heightMm',
  'flapMm',
  'topPaper',
  'flutePaper',
  'bottomPaper',
  'ply',
  'ups',
  'paperRate',
  'linerRate',
  'boxRate'
]

describe('boxModelCalculationInput', () => {
  it('maps trimmed form strings and paise text into the typed calculation input', () => {
    const input = boxModelCalculationInput(
      values({
        lengthMm: ' 305 ',
        ply: '5 ',
        paperRate: ' 52.50 ',
        manualDecalInch: '50'
      })
    )

    expect(input).toEqual({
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
    })
  })

  it('treats blank optional rupee amounts as zero', () => {
    const input = boxModelCalculationInput(
      values({ conversionRate: '', printing: '', lamination: '' })
    )

    expect(input).toMatchObject({ conversionRate: 0, printing: 0, lamination: 0 })
  })

  it('returns null until every required calculation field is valid', () => {
    expect(boxModelCalculationInput(values())).not.toBeNull()
    for (const field of REQUIRED_CALCULATION_FIELDS) {
      expect(boxModelCalculationInput(values({ [field]: '' })), field).toBeNull()
    }
  })

  it('requires both manual inches in manual mode', () => {
    expect(boxModelCalculationInput(values({ ...MANUAL_PATCH, manualDecalInch: '' }))).toBeNull()
    expect(boxModelCalculationInput(values({ ...MANUAL_PATCH, manualCuttingInch: '' }))).toBeNull()
    expect(boxModelCalculationInput(values(MANUAL_PATCH))).toMatchObject({
      calculationMode: 'manual',
      manualDecalInch: 96.5,
      manualCuttingInch: 82.25
    })
  })

  it.each<[string, Partial<BoxModelFormValues>]>([
    ['zero length', { lengthMm: '0' }],
    ['fractional length', { lengthMm: '305.5' }],
    ['zero GSM', { topPaper: '0' }],
    ['zero UPS', { ups: '0' }],
    ['unsupported ply', { ply: '4' }],
    ['zero paper rate', { paperRate: '0' }],
    ['over-precise paper rate', { paperRate: '52.555' }],
    ['malformed liner rate', { linerRate: 'abc' }],
    ['negative conversion rate', { conversionRate: '-1' }],
    ['malformed printing', { printing: '1.234' }]
  ])('rejects %s', (_label, patch) => {
    expect(boxModelCalculationInput(values(patch))).toBeNull()
  })
})

describe('calculateBoxModelPreview', () => {
  it('produces the documented auto example and sheet counts for a box order', () => {
    expect(calculateBoxModelPreview(values(), 100)).toMatchObject({
      decalInch: 10,
      cuttingInch: 23,
      linerGsm: 348,
      boxTotalWeight: 129.98,
      boxTotalValue: 6.68,
      calculatedFinalValue: 2.79,
      effectiveRate: 135,
      paperCount: 25,
      linerCount: 50
    })
  })

  it('produces the documented manual example with fractional sheet counts', () => {
    expect(calculateBoxModelPreview(values(MANUAL_PATCH), 7)).toMatchObject({
      decalInchRaw: 96.5,
      cuttingInchRaw: 82.25,
      decalInch: 96.5,
      cuttingInch: 82.25,
      calculatedFinalValue: 99.86,
      paperCount: 2.8,
      linerCount: 5.6
    })
  })

  it('uses zero optional costs when those fields are blank', () => {
    expect(
      calculateBoxModelPreview(values({ conversionRate: '', printing: '', lamination: '' }), 100)
    ).toMatchObject({
      conversionValue: 0,
      boxTotalValue: 6.35,
      calculatedFinalValue: 1.58
    })
  })

  it('returns null instead of throwing for incomplete input', () => {
    expect(calculateBoxModelPreview(EMPTY_BOX_MODEL_FORM_VALUES)).toBeNull()
    expect(calculateBoxModelPreview(values({ ups: '0' }))).toBeNull()
  })
})
