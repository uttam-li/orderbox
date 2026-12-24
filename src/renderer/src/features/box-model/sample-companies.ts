import type { BoxModelCompanyOption } from './box-model-form'

/**
 * Temporary company options for the Box Model form while the company API does
 * not exist yet. Replace with the company list query when it lands, then
 * delete this file; the form and page stay unchanged.
 */
export const SAMPLE_COMPANIES: BoxModelCompanyOption[] = [
  { id: '1', label: 'Northwind Packaging' },
  { id: '2', label: 'Acme Packers' }
]
