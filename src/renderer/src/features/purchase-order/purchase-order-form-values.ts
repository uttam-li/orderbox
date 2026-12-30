import {
  PURCHASE_ORDER_FIELD_MESSAGES,
  type CreatePurchaseOrderInput,
  type PurchaseOrderDetail,
  type PurchaseOrderField
} from '@shared/purchase-order'
import { isCalendarDate } from '@shared/date'

export type PurchaseOrderFormValues = {
  poNumber: string
  poDate: string
  companyId: string
  modelId: string
  boxOrder: string
}

export const EMPTY_PURCHASE_ORDER_FORM_VALUES: PurchaseOrderFormValues = {
  poNumber: '',
  poDate: '',
  companyId: '',
  modelId: '',
  boxOrder: ''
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

export function validatePurchaseOrderNumber(value: string): true | string {
  return parsePositiveSafeInteger(value) !== null || PURCHASE_ORDER_FIELD_MESSAGES.poNumber
}

export function validateBoxOrder(value: string): true | string {
  return parsePositiveSafeInteger(value) !== null || PURCHASE_ORDER_FIELD_MESSAGES.boxOrder
}

export function validatePurchaseOrderDate(value: string): true | string {
  return isCalendarDate(value.trim()) || PURCHASE_ORDER_FIELD_MESSAGES.poDate
}

export function purchaseOrderToFormValues(detail: PurchaseOrderDetail): PurchaseOrderFormValues {
  return {
    poNumber: String(detail.poNumber),
    poDate: detail.poDate,
    companyId: String(detail.companyId),
    modelId: String(detail.modelId),
    boxOrder: String(detail.boxOrder)
  }
}

export type PurchaseOrderInputEdit =
  | { ok: true; value: CreatePurchaseOrderInput }
  | { ok: false; fieldErrors: Partial<Record<PurchaseOrderField, string>> }

/**
 * Turns trimmed form text into the typed IPC input. It applies the same field
 * rules and messages as Main so client and server agree before the round trip.
 */
export function formValuesToPurchaseOrderInput(
  values: PurchaseOrderFormValues
): PurchaseOrderInputEdit {
  const fieldErrors: Partial<Record<PurchaseOrderField, string>> = {}

  const poNumber = parsePositiveSafeInteger(values.poNumber)
  if (poNumber === null) {
    fieldErrors.poNumber = PURCHASE_ORDER_FIELD_MESSAGES.poNumber
  }

  const poDate = values.poDate.trim()
  if (!isCalendarDate(poDate)) {
    fieldErrors.poDate = PURCHASE_ORDER_FIELD_MESSAGES.poDate
  }

  const companyId = parsePositiveId(values.companyId)
  if (companyId === null) {
    fieldErrors.companyId = PURCHASE_ORDER_FIELD_MESSAGES.companyId
  }

  const modelId = parsePositiveId(values.modelId)
  if (modelId === null) {
    fieldErrors.modelId = PURCHASE_ORDER_FIELD_MESSAGES.modelId
  }

  const boxOrder = parsePositiveSafeInteger(values.boxOrder)
  if (boxOrder === null) {
    fieldErrors.boxOrder = PURCHASE_ORDER_FIELD_MESSAGES.boxOrder
  }

  if (
    poNumber === null ||
    !isCalendarDate(poDate) ||
    companyId === null ||
    modelId === null ||
    boxOrder === null
  ) {
    return { ok: false, fieldErrors }
  }

  return {
    ok: true,
    value: {
      poNumber,
      poDate,
      companyId,
      modelId,
      boxOrder
    }
  }
}
