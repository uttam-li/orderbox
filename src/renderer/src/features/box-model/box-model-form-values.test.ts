import { describe, expect, it } from 'vitest'
import type { BoxModelDetail } from '@shared/box-model'
import {
  EMPTY_BOX_MODEL_FORM_VALUES,
  boxModelCalculationInput,
  boxModelToFormValues,
  calculateBoxModelPreview,
  formValuesToBoxModelSpec,
  parseBoxModelCompanyId,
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
    ['malformed printing', { printing: '3,25' }],
    ['negative lamination', { lamination: '-0.5' }]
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

describe('formValuesToBoxModelSpec', () => {
  it('maps trimmed form text into the IPC specification', () => {
    const result = formValuesToBoxModelSpec(
      values({
        modelName: '  Worked example  ',
        paperRate: ' 52.50 ',
        notes: '  Keep dry  ',
        paperNotes: '   '
      })
    )

    expect(result).toEqual({
      ok: true,
      value: {
        modelName: 'Worked example',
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
        manualCuttingInch: null,
        notes: 'Keep dry',
        paperNotes: null,
        fluteType: 'N'
      }
    })
  })

  it('accepts non-negative decimals with more than two decimal places for optional costs', () => {
    const result = formValuesToBoxModelSpec(
      values({ conversionRate: '1.234', printing: '2.3456', lamination: '0' })
    )
    expect(result).toMatchObject({
      ok: true,
      value: { conversionRate: 1.234, printing: 2.3456, lamination: 0 }
    })
  })

  it('collects field errors instead of returning a spec', () => {
    const result = formValuesToBoxModelSpec(
      values({
        modelName: '',
        lengthMm: '305.5',
        topPaper: '0',
        ply: '4',
        paperRate: '0',
        conversionRate: '-1',
        calculationMode: 'manual',
        manualDecalInch: '',
        manualCuttingInch: '82.25',
        notes: 'x'.repeat(2001)
      })
    )

    expect(result).toMatchObject({ ok: false })
    if (result.ok) throw new Error('expected invalid specification')
    expect(result.fieldErrors).toMatchObject({
      modelName: 'Model name is required.',
      lengthMm: 'Enter a whole number greater than zero',
      topPaper: 'Enter a number greater than zero',
      ply: 'Select the ply count.',
      paperRate: 'Amount must be greater than zero and within the allowed limit',
      conversionRate: 'Enter zero or a positive number',
      manualDecalInch: 'This field is required',
      notes: 'Keep notes under 2000 characters.'
    })
  })

  it('requires manual inches only in manual mode', () => {
    const automatic = formValuesToBoxModelSpec(
      values({ calculationMode: 'auto', manualDecalInch: '', manualCuttingInch: '' })
    )
    expect(automatic).toMatchObject({
      ok: true,
      value: { manualDecalInch: null, manualCuttingInch: null }
    })

    const manual = formValuesToBoxModelSpec(
      values({ ...MANUAL_PATCH, manualDecalInch: '', manualCuttingInch: '82.25' })
    )
    expect(manual).toMatchObject({
      ok: false,
      fieldErrors: { manualDecalInch: 'This field is required' }
    })
  })
})

describe('boxModelToFormValues', () => {
  it('converts a stored detail into editable strings, including null notes', () => {
    const detail: BoxModelDetail = {
      id: 7,
      companyId: 2,
      companyName: 'Acme Packers',
      modelName: 'Manual shipper',
      lengthMm: 400,
      widthMm: 300,
      heightMm: 200,
      flapMm: 40,
      topPaper: 180,
      flutePaper: 140,
      bottomPaper: 180,
      ply: 5,
      ups: 2.5,
      paperRatePaise: '5250',
      linerRatePaise: '4800',
      boxRatePaise: '13500',
      conversionRate: 2.5,
      printing: 3.25,
      lamination: 1.25,
      calculationMode: 'manual',
      manualDecalInch: 96.5,
      manualCuttingInch: 82.25,
      notes: null,
      paperNotes: 'Kraft liner',
      fluteType: 'E',
      createdAt: '2026-04-01 09:00:00',
      updatedAt: '2026-04-02 10:15:00',
      capabilities: { canDelete: true }
    }

    expect(boxModelToFormValues(detail)).toEqual({
      companyId: '2',
      modelName: 'Manual shipper',
      lengthMm: '400',
      widthMm: '300',
      heightMm: '200',
      flapMm: '40',
      topPaper: '180',
      flutePaper: '140',
      bottomPaper: '180',
      ply: '5',
      fluteType: 'E',
      ups: '2.5',
      paperRate: '52.50',
      linerRate: '48.00',
      boxRate: '135.00',
      conversionRate: '2.5',
      printing: '3.25',
      lamination: '1.25',
      calculationMode: 'manual',
      manualDecalInch: '96.5',
      manualCuttingInch: '82.25',
      notes: '',
      paperNotes: 'Kraft liner'
    })
  })
})

describe('parseBoxModelCompanyId', () => {
  it('accepts only positive safe integer ids', () => {
    expect(parseBoxModelCompanyId('1')).toBe(1)
    expect(parseBoxModelCompanyId(' 42 ')).toBe(42)
    expect(parseBoxModelCompanyId('')).toBeNull()
    expect(parseBoxModelCompanyId('0')).toBeNull()
    expect(parseBoxModelCompanyId('-1')).toBeNull()
    expect(parseBoxModelCompanyId('1.5')).toBeNull()
    expect(parseBoxModelCompanyId('abc')).toBeNull()
    expect(parseBoxModelCompanyId('999999999999999999999')).toBeNull()
  })
})
