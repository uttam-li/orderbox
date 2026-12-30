import {
  CREDIT_FIELD_MESSAGES,
  CREDIT_NOTES_MAX_LENGTH,
  CREDIT_REFERENCE_MAX_LENGTH,
  type CreateCreditInput,
  type CreditDetail,
  type CreditField,
  type CreditMode
} from '@shared/credit'
import { isCalendarDate } from '@shared/date'
import { paiseToRupees, parseRupeesToPaise } from '@shared/money'

export type CreditFormValues = {
  companyId: string
  creditDate: string
  amount: string
  mode: CreditMode
  referenceNumber: string
  notes: string
}

export const EMPTY_CREDIT_FORM_VALUES: CreditFormValues = {
  companyId: '',
  creditDate: '',
  amount: '',
  mode: 'bank',
  referenceNumber: '',
  notes: ''
}

function parsePositiveId(value: string): number | null {
  const trimmed = value.trim()
  if (!/^[1-9]\d*$/.test(trimmed)) {
    return null
  }
  const parsed = Number(trimmed)
  return Number.isSafeInteger(parsed) ? parsed : null
}

function isCreditMode(value: string): value is CreditMode {
  return value === 'bank' || value === 'cash'
}

function creditAmountError(value: string): string | null {
  if (value.trim() === '') {
    return CREDIT_FIELD_MESSAGES.amountRequired
  }
  return parseRupeesToPaise(value) === null ? CREDIT_FIELD_MESSAGES.amount : null
}

export function validateCreditDate(value: string): true | string {
  return isCalendarDate(value.trim()) || CREDIT_FIELD_MESSAGES.creditDate
}

export function validateCreditAmount(value: string): true | string {
  return creditAmountError(value) ?? true
}

export function validateCreditMode(value: string): true | string {
  return isCreditMode(value) || CREDIT_FIELD_MESSAGES.mode
}

export function validateCreditReferenceNumber(value: string): true | string {
  return value.trim().length <= CREDIT_REFERENCE_MAX_LENGTH || CREDIT_FIELD_MESSAGES.referenceNumber
}

export function validateCreditNotes(value: string): true | string {
  return value.trim().length <= CREDIT_NOTES_MAX_LENGTH || CREDIT_FIELD_MESSAGES.notes
}

export function creditToFormValues(detail: CreditDetail): CreditFormValues {
  return {
    companyId: String(detail.companyId),
    creditDate: detail.creditDate,
    amount: paiseToRupees(detail.amountPaise),
    mode: detail.mode,
    referenceNumber: detail.referenceNumber ?? '',
    notes: detail.notes ?? ''
  }
}

export type CreditInputEdit =
  | { ok: true; value: CreateCreditInput }
  | { ok: false; fieldErrors: Partial<Record<CreditField, string>> }

/**
 * Turns trimmed form text into the typed IPC input. Rupees become canonical
 * paise text without ever passing through a floating-point number, and the
 * field rules match Main so client and server agree before the round trip.
 */
export function formValuesToCreditInput(values: CreditFormValues): CreditInputEdit {
  const fieldErrors: Partial<Record<CreditField, string>> = {}

  const companyId = parsePositiveId(values.companyId)
  if (companyId === null) {
    fieldErrors.companyId = CREDIT_FIELD_MESSAGES.companyId
  }

  const creditDate = values.creditDate.trim()
  if (!isCalendarDate(creditDate)) {
    fieldErrors.creditDate = CREDIT_FIELD_MESSAGES.creditDate
  }

  const amountError = creditAmountError(values.amount)
  const amountPaise = amountError === null ? parseRupeesToPaise(values.amount) : null
  if (amountError !== null) {
    fieldErrors.amount = amountError
  } else if (amountPaise === null) {
    fieldErrors.amount = CREDIT_FIELD_MESSAGES.amount
  }

  const mode = values.mode as string
  if (!isCreditMode(mode)) {
    fieldErrors.mode = CREDIT_FIELD_MESSAGES.mode
  }

  const referenceNumber = values.referenceNumber.trim()
  if (referenceNumber.length > CREDIT_REFERENCE_MAX_LENGTH) {
    fieldErrors.referenceNumber = CREDIT_FIELD_MESSAGES.referenceNumber
  }

  const notes = values.notes.trim()
  if (notes.length > CREDIT_NOTES_MAX_LENGTH) {
    fieldErrors.notes = CREDIT_FIELD_MESSAGES.notes
  }

  if (
    companyId === null ||
    !isCalendarDate(creditDate) ||
    amountPaise === null ||
    !isCreditMode(mode) ||
    referenceNumber.length > CREDIT_REFERENCE_MAX_LENGTH ||
    notes.length > CREDIT_NOTES_MAX_LENGTH
  ) {
    return { ok: false, fieldErrors }
  }

  return {
    ok: true,
    value: {
      companyId,
      creditDate,
      amountPaise,
      mode,
      referenceNumber: referenceNumber === '' ? null : referenceNumber,
      notes: notes === '' ? null : notes
    }
  }
}
