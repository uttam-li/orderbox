import { describe, expect, it } from 'vitest'
import type { PurchaseOrderDetail } from '@shared/purchase-order'
import {
  EMPTY_PURCHASE_ORDER_FORM_VALUES,
  formValuesToPurchaseOrderInput,
  purchaseOrderToFormValues,
  validateBoxOrder,
  validatePurchaseOrderDate,
  validatePurchaseOrderNumber,
  type PurchaseOrderFormValues
} from './purchase-order-form-values'

const VALID_VALUES: PurchaseOrderFormValues = {
  poNumber: ' 1042 ',
  poDate: ' 2026-12-15 ',
  companyId: '1',
  modelId: '11',
  boxOrder: ' 1200 '
}

function values(patch: Partial<PurchaseOrderFormValues> = {}): PurchaseOrderFormValues {
  return { ...VALID_VALUES, ...patch }
}

describe('purchase order form validators', () => {
  it('accepts positive whole numbers within the safe integer range', () => {
    expect(validatePurchaseOrderNumber('1')).toBe(true)
    expect(validatePurchaseOrderNumber(' 1042 ')).toBe(true)
    expect(validateBoxOrder('1200')).toBe(true)
  })

  it('rejects blank, zero, fractional, text and unsafe numbers with the Main message', () => {
    for (const invalid of ['', '   ', '0', '-1', '1.5', 'abc', '999999999999999999999']) {
      expect(validatePurchaseOrderNumber(invalid)).toBe(
        'Purchase order number must be a whole number greater than zero.'
      )
      expect(validateBoxOrder(invalid)).toBe('Box order must be a whole number greater than zero.')
    }
  })

  it('accepts only real calendar dates', () => {
    expect(validatePurchaseOrderDate('2026-12-15')).toBe(true)
    expect(validatePurchaseOrderDate(' 2026-12-15 ')).toBe(true)
    expect(validatePurchaseOrderDate('2024-02-29')).toBe(true)
    for (const invalid of ['', '2026-02-29', '2026-02-30', '15-12-2026']) {
      expect(validatePurchaseOrderDate(invalid)).toBe('Enter a real date in YYYY-MM-DD format.')
    }
  })
})

describe('formValuesToPurchaseOrderInput', () => {
  it('maps trimmed form strings into the typed IPC input', () => {
    expect(formValuesToPurchaseOrderInput(VALID_VALUES)).toEqual({
      ok: true,
      value: {
        poNumber: 1042,
        poDate: '2026-12-15',
        companyId: 1,
        modelId: 11,
        boxOrder: 1200
      }
    })
  })

  it('collects Main-matching field errors for empty input', () => {
    expect(formValuesToPurchaseOrderInput(EMPTY_PURCHASE_ORDER_FORM_VALUES)).toEqual({
      ok: false,
      fieldErrors: {
        poNumber: 'Purchase order number must be a whole number greater than zero.',
        poDate: 'Enter a real date in YYYY-MM-DD format.',
        companyId: 'Select a company.',
        modelId: 'Select a box model.',
        boxOrder: 'Box order must be a whole number greater than zero.'
      }
    })
  })

  it('collects field errors for malformed input', () => {
    expect(
      formValuesToPurchaseOrderInput(
        values({
          poNumber: '0',
          poDate: '2026-02-30',
          companyId: '0',
          modelId: '1.5',
          boxOrder: '12.5'
        })
      )
    ).toEqual({
      ok: false,
      fieldErrors: {
        poNumber: 'Purchase order number must be a whole number greater than zero.',
        poDate: 'Enter a real date in YYYY-MM-DD format.',
        companyId: 'Select a company.',
        modelId: 'Select a box model.',
        boxOrder: 'Box order must be a whole number greater than zero.'
      }
    })
  })

  it('rejects non-canonical company or model ids', () => {
    expect(formValuesToPurchaseOrderInput(values({ companyId: '01' }))).toMatchObject({
      ok: false,
      fieldErrors: { companyId: 'Select a company.' }
    })
    expect(formValuesToPurchaseOrderInput(values({ modelId: '0' }))).toMatchObject({
      ok: false,
      fieldErrors: { modelId: 'Select a box model.' }
    })
  })
})

describe('purchaseOrderToFormValues', () => {
  it('round-trips a stored detail into editable strings', () => {
    const detail: PurchaseOrderDetail = {
      id: 7,
      poNumber: 1042,
      poDate: '2026-12-15',
      companyId: 1,
      companyName: 'Northwind Packaging',
      modelId: 11,
      modelName: 'Carton 400 × 300 × 200',
      boxOrder: 1200,
      pdfPath: null,
      snapshot: null,
      createdAt: '2026-12-15 10:00:00'
    }

    const formValues = purchaseOrderToFormValues(detail)
    expect(formValues).toEqual({
      poNumber: '1042',
      poDate: '2026-12-15',
      companyId: '1',
      modelId: '11',
      boxOrder: '1200'
    })
    expect(formValuesToPurchaseOrderInput(formValues)).toEqual({
      ok: true,
      value: {
        poNumber: 1042,
        poDate: '2026-12-15',
        companyId: 1,
        modelId: 11,
        boxOrder: 1200
      }
    })
  })
})
