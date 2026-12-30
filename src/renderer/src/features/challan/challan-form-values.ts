import {
  CHALLAN_FIELD_MESSAGES,
  CHALLAN_NOTES_MAX_LENGTH,
  type ChallanDetail,
  type ChallanField,
  type CreateChallanInput
} from '@shared/challan'
import { isCalendarDate } from '@shared/date'

export type ChallanFormValues = {
  challanNumber: string
  challanDate: string
  companyId: string
  notes: string
}

export const EMPTY_CHALLAN_FORM_VALUES: ChallanFormValues = {
  challanNumber: '',
  challanDate: '',
  companyId: '',
  notes: ''
}

function parsePositiveSafeInteger(value: string): number | null {
  const trimmed = value.trim()
  if (!/^\d+$/.test(trimmed)) {
    return null
  }
  const parsed = Number(trimmed)
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null
}

function parsePositiveId(value: string): number | null {
  const trimmed = value.trim()
  if (!/^[1-9]\d*$/.test(trimmed)) {
    return null
  }
  const parsed = Number(trimmed)
  return Number.isSafeInteger(parsed) ? parsed : null
}

export function validateChallanNumber(value: string): true | string {
  return parsePositiveSafeInteger(value) !== null || CHALLAN_FIELD_MESSAGES.challanNumber
}

export function validateChallanDate(value: string): true | string {
  return isCalendarDate(value.trim()) || CHALLAN_FIELD_MESSAGES.challanDate
}

export function validateChallanNotes(value: string): true | string {
  return value.trim().length <= CHALLAN_NOTES_MAX_LENGTH || CHALLAN_FIELD_MESSAGES.notes
}

export function challanToFormValues(detail: ChallanDetail): ChallanFormValues {
  return {
    challanNumber: String(detail.challanNumber),
    challanDate: detail.challanDate,
    companyId: String(detail.companyId),
    notes: detail.notes ?? ''
  }
}

export type ChallanInputEdit =
  | { ok: true; value: CreateChallanInput }
  | { ok: false; fieldErrors: Partial<Record<ChallanField, string>> }

/**
 * Turns trimmed form text into the typed IPC input. It applies the same field
 * rules and messages as Main so client and server agree before the round trip.
 */
export function formValuesToChallanInput(values: ChallanFormValues): ChallanInputEdit {
  const fieldErrors: Partial<Record<ChallanField, string>> = {}

  const challanNumber = parsePositiveSafeInteger(values.challanNumber)
  if (challanNumber === null) {
    fieldErrors.challanNumber = CHALLAN_FIELD_MESSAGES.challanNumber
  }

  const challanDate = values.challanDate.trim()
  if (!isCalendarDate(challanDate)) {
    fieldErrors.challanDate = CHALLAN_FIELD_MESSAGES.challanDate
  }

  const companyId = parsePositiveId(values.companyId)
  if (companyId === null) {
    fieldErrors.companyId = CHALLAN_FIELD_MESSAGES.companyId
  }

  const notes = values.notes.trim()
  if (notes.length > CHALLAN_NOTES_MAX_LENGTH) {
    fieldErrors.notes = CHALLAN_FIELD_MESSAGES.notes
  }

  if (
    challanNumber === null ||
    !isCalendarDate(challanDate) ||
    companyId === null ||
    notes.length > CHALLAN_NOTES_MAX_LENGTH
  ) {
    return { ok: false, fieldErrors }
  }

  return {
    ok: true,
    value: {
      challanNumber,
      challanDate,
      companyId,
      notes: notes === '' ? null : notes
    }
  }
}
