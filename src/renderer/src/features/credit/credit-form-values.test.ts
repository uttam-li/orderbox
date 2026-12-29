import { describe, expect, it } from 'vitest'
import { CREDIT_FIELD_MESSAGES, type CreditDetail } from '@shared/credit'
import {
  EMPTY_CREDIT_FORM_VALUES,
  creditToFormValues,
  formValuesToCreditInput,
  validateCreditAmount,
  validateCreditDate,
  validateCreditMode,
  validateCreditNotes,
  validateCreditReferenceNumber,
  type CreditFormValues
} from './credit-form-values'

const VALID_VALUES: CreditFormValues = {
  companyId: ' 1 ',
  creditDate: ' 2026-12-15 ',
  amount: ' 12500.50 ',
  mode: 'cash',
  referenceNumber: '  CASH-204  ',
  notes: '  Received at office.  '
}

function values(patch: Partial<CreditFormValues> = {}): CreditFormValues {
  return { ...VALID_VALUES, ...patch }
}

describe('credit form validators', () => {
  it('accepts only real calendar dates', () => {
    expect(validateCreditDate('2026-12-15')).toBe(true)
    expect(validateCreditDate(' 2026-12-15 ')).toBe(true)
    expect(validateCreditDate('2024-02-29')).toBe(true)
    for (const invalid of ['', '2026-02-29', '2026-02-30', '15-12-2026']) {
      expect(validateCreditDate(invalid)).toBe(CREDIT_FIELD_MESSAGES.creditDate)
    }
  })

  it('requires a positive amount with at most two decimals', () => {
    for (const valid of ['1250', '1250.5', '1250.50', '0.01', ' 10 ']) {
      expect(validateCreditAmount(valid)).toBe(true)
    }
    for (const blank of ['', '   ']) {
      expect(validateCreditAmount(blank)).toBe(CREDIT_FIELD_MESSAGES.amountRequired)
    }
    for (const invalid of ['0', '0.00', '-1', '12.345', '1e3', '12,500', '1000000000000000000']) {
      expect(validateCreditAmount(invalid)).toBe(CREDIT_FIELD_MESSAGES.amount)
    }
  })

  it('accepts only the two payment modes', () => {
    expect(validateCreditMode('bank')).toBe(true)
    expect(validateCreditMode('cash')).toBe(true)
    expect(validateCreditMode('cheque')).toBe(CREDIT_FIELD_MESSAGES.mode)
  })

  it('keeps optional text within the Main length limits', () => {
    expect(validateCreditReferenceNumber('')).toBe(true)
    expect(validateCreditReferenceNumber('x'.repeat(120))).toBe(true)
    expect(validateCreditReferenceNumber('x'.repeat(121))).toBe(
      CREDIT_FIELD_MESSAGES.referenceNumber
    )

    expect(validateCreditNotes('')).toBe(true)
    expect(validateCreditNotes('x'.repeat(2000))).toBe(true)
    expect(validateCreditNotes('x'.repeat(2001))).toBe(CREDIT_FIELD_MESSAGES.notes)
  })
})

describe('formValuesToCreditInput', () => {
  it('maps trimmed form strings into typed input with paise text', () => {
    expect(formValuesToCreditInput(VALID_VALUES)).toEqual({
      ok: true,
      value: {
        companyId: 1,
        creditDate: '2026-12-15',
        amountPaise: '1250050',
        mode: 'cash',
        referenceNumber: 'CASH-204',
        notes: 'Received at office.'
      }
    })
  })

  it('sends blank optional text as null and converts the smallest rupee amount exactly', () => {
    expect(
      formValuesToCreditInput(values({ amount: '0.01', referenceNumber: '   ', notes: '  ' }))
    ).toEqual({
      ok: true,
      value: {
        companyId: 1,
        creditDate: '2026-12-15',
        amountPaise: '1',
        mode: 'cash',
        referenceNumber: null,
        notes: null
      }
    })
  })

  it('collects Main-matching field errors for empty input', () => {
    expect(formValuesToCreditInput(EMPTY_CREDIT_FORM_VALUES)).toEqual({
      ok: false,
      fieldErrors: {
        companyId: CREDIT_FIELD_MESSAGES.companyId,
        creditDate: CREDIT_FIELD_MESSAGES.creditDate,
        amount: CREDIT_FIELD_MESSAGES.amountRequired
      }
    })
  })

  it('rejects invalid values with the same messages as Main', () => {
    expect(
      formValuesToCreditInput(
        values({
          companyId: '0',
          creditDate: '2026-02-30',
          amount: '0',
          referenceNumber: 'x'.repeat(121),
          notes: 'x'.repeat(2001)
        })
      )
    ).toEqual({
      ok: false,
      fieldErrors: {
        companyId: CREDIT_FIELD_MESSAGES.companyId,
        creditDate: CREDIT_FIELD_MESSAGES.creditDate,
        amount: CREDIT_FIELD_MESSAGES.amount,
        referenceNumber: CREDIT_FIELD_MESSAGES.referenceNumber,
        notes: CREDIT_FIELD_MESSAGES.notes
      }
    })
  })

  it('rejects amounts beyond the 18-digit paise contract', () => {
    expect(formValuesToCreditInput(values({ amount: '1000000000000000000' }))).toEqual({
      ok: false,
      fieldErrors: { amount: CREDIT_FIELD_MESSAGES.amount }
    })
  })
})

describe('creditToFormValues', () => {
  it('round-trips a stored credit through editable rupee text', () => {
    const detail: CreditDetail = {
      id: 7,
      companyId: 2,
      companyName: 'Acme Packers',
      creditDate: '2026-12-15',
      amountPaise: '1250050',
      mode: 'cash',
      referenceNumber: 'CASH-204',
      notes: 'Received at office.',
      createdAt: '2026-12-15 10:00:00'
    }

    expect(creditToFormValues(detail)).toEqual({
      companyId: '2',
      creditDate: '2026-12-15',
      amount: '12500.50',
      mode: 'cash',
      referenceNumber: 'CASH-204',
      notes: 'Received at office.'
    })
    expect(formValuesToCreditInput(creditToFormValues(detail))).toEqual({
      ok: true,
      value: {
        companyId: 2,
        creditDate: '2026-12-15',
        amountPaise: '1250050',
        mode: 'cash',
        referenceNumber: 'CASH-204',
        notes: 'Received at office.'
      }
    })
  })

  it('maps null optional values to empty form fields', () => {
    const detail: CreditDetail = {
      id: 8,
      companyId: 1,
      companyName: 'Northwind Packaging',
      creditDate: '2026-12-16',
      amountPaise: '250000',
      mode: 'bank',
      referenceNumber: null,
      notes: null,
      createdAt: '2026-12-16 10:00:00'
    }

    expect(creditToFormValues(detail)).toEqual({
      companyId: '1',
      creditDate: '2026-12-16',
      amount: '2500.00',
      mode: 'bank',
      referenceNumber: '',
      notes: ''
    })
  })
})
