import { describe, expect, it } from 'vitest'
import type { ChallanDetail } from '@shared/challan'
import {
  EMPTY_CHALLAN_FORM_VALUES,
  challanToFormValues,
  formValuesToChallanInput,
  validateChallanDate,
  validateChallanNotes,
  validateChallanNumber,
  type ChallanFormValues
} from './challan-form-values'

const VALID_VALUES: ChallanFormValues = {
  challanNumber: ' 2045 ',
  challanDate: ' 2026-12-15 ',
  companyId: '1',
  notes: '  Deliver to gate 2 before noon.  '
}

function values(patch: Partial<ChallanFormValues> = {}): ChallanFormValues {
  return { ...VALID_VALUES, ...patch }
}

describe('challan form validators', () => {
  it('accepts positive whole numbers within the safe integer range', () => {
    expect(validateChallanNumber('1')).toBe(true)
    expect(validateChallanNumber(' 2045 ')).toBe(true)
  })

  it('rejects blank, zero, fractional, text and unsafe numbers with the Main message', () => {
    for (const invalid of ['', '   ', '0', '-1', '1.5', 'abc', '999999999999999999999']) {
      expect(validateChallanNumber(invalid)).toBe(
        'Challan number must be a whole number greater than zero.'
      )
    }
  })

  it('accepts only real calendar dates', () => {
    expect(validateChallanDate('2026-12-15')).toBe(true)
    expect(validateChallanDate(' 2026-12-15 ')).toBe(true)
    expect(validateChallanDate('2024-02-29')).toBe(true)
    for (const invalid of ['', '2026-02-29', '2026-02-30', '15-12-2026']) {
      expect(validateChallanDate(invalid)).toBe('Enter a real date in YYYY-MM-DD format.')
    }
  })

  it('keeps notes within the Main length limit', () => {
    expect(validateChallanNotes('')).toBe(true)
    expect(validateChallanNotes('x'.repeat(2000))).toBe(true)
    expect(validateChallanNotes('x'.repeat(2001))).toBe('Keep notes under 2000 characters.')
  })
})

describe('formValuesToChallanInput', () => {
  it('maps trimmed form strings into the typed IPC input', () => {
    expect(formValuesToChallanInput(VALID_VALUES)).toEqual({
      ok: true,
      value: {
        challanNumber: 2045,
        challanDate: '2026-12-15',
        companyId: 1,
        notes: 'Deliver to gate 2 before noon.'
      }
    })
  })

  it('sends blank or whitespace notes as null', () => {
    expect(formValuesToChallanInput(values({ notes: '   ' }))).toEqual({
      ok: true,
      value: {
        challanNumber: 2045,
        challanDate: '2026-12-15',
        companyId: 1,
        notes: null
      }
    })
  })

  it('collects Main-matching field errors for empty input', () => {
    expect(formValuesToChallanInput(EMPTY_CHALLAN_FORM_VALUES)).toEqual({
      ok: false,
      fieldErrors: {
        challanNumber: 'Challan number must be a whole number greater than zero.',
        challanDate: 'Enter a real date in YYYY-MM-DD format.',
        companyId: 'Select a company.'
      }
    })
  })

  it('rejects over-long notes with the Main message', () => {
    expect(formValuesToChallanInput(values({ notes: 'x'.repeat(2001) }))).toEqual({
      ok: false,
      fieldErrors: { notes: 'Keep notes under 2000 characters.' }
    })
  })
})

describe('challanToFormValues', () => {
  it('round-trips a stored challan through the form values', () => {
    const detail: ChallanDetail = {
      id: 7,
      challanNumber: 2045,
      challanDate: '2026-12-15',
      companyId: 2,
      companyName: 'Acme Packers',
      notes: 'Deliver to gate 2 before noon.',
      pdfPath: null,
      createdAt: '2026-12-15 10:00:00'
    }

    expect(challanToFormValues(detail)).toEqual({
      challanNumber: '2045',
      challanDate: '2026-12-15',
      companyId: '2',
      notes: 'Deliver to gate 2 before noon.'
    })
    expect(formValuesToChallanInput(challanToFormValues(detail))).toEqual({
      ok: true,
      value: {
        challanNumber: 2045,
        challanDate: '2026-12-15',
        companyId: 2,
        notes: 'Deliver to gate 2 before noon.'
      }
    })
  })

  it('maps a null notes value to an empty form field', () => {
    expect(challanToFormValues({ ...DETAIL_WITHOUT_NOTES }).notes).toBe('')
  })
})

const DETAIL_WITHOUT_NOTES: ChallanDetail = {
  id: 8,
  challanNumber: 2046,
  challanDate: '2026-12-16',
  companyId: 1,
  companyName: 'Northwind Packaging',
  notes: null,
  pdfPath: null,
  createdAt: '2026-12-16 10:00:00'
}
