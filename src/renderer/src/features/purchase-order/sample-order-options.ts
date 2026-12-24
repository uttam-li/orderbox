import type { PurchaseOrderCompanyOption, PurchaseOrderModelOption } from './purchase-order-form'

/**
 * Temporary company and box model options for the Purchase Order form while
 * the company and model APIs do not exist yet. Replace with queries when they
 * land, then delete this file; the form and page stay unchanged.
 */
export const SAMPLE_PURCHASE_ORDER_COMPANIES: PurchaseOrderCompanyOption[] = [
  { id: '1', label: 'Northwind Packaging' },
  { id: '2', label: 'Acme Packers' }
]

export const SAMPLE_PURCHASE_ORDER_MODELS: PurchaseOrderModelOption[] = [
  { id: '1', companyId: '1', label: 'Carton 400 × 300 × 200' },
  { id: '2', companyId: '1', label: 'Shipper 500 × 400 × 300' },
  { id: '3', companyId: '2', label: 'Promo carton 250 × 200 × 150' }
]
