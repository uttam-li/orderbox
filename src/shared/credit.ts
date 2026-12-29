import type { ApiError, ApiResult as ApiResultEnvelope } from './api'

export type CreditMode = 'bank' | 'cash'

export type CreditSummary = {
  id: number
  companyId: number
  companyName: string
  creditDate: string
  /** Canonical positive integer text of paise, never a floating-point number. */
  amountPaise: string
  mode: CreditMode
  referenceNumber: string | null
  createdAt: string
}

export type CreditDetail = CreditSummary & {
  notes: string | null
}

export type CreateCreditInput = {
  companyId: number
  creditDate: string
  amountPaise: string
  mode: CreditMode
  referenceNumber: string | null
  notes: string | null
}

export type UpdateCreditInput = CreateCreditInput & {
  id: number
}

export type CreditListQuery = {
  companyId?: number
  search?: string
  limit?: number
  offset?: number
}

export type CreditListPage = {
  items: CreditSummary[]
  total: number
  limit: number
  offset: number
}

/** Form-facing names so Main field errors map directly onto form inputs. */
export type CreditField =
  'companyId' | 'creditDate' | 'amount' | 'mode' | 'referenceNumber' | 'notes'

export const CREDIT_REFERENCE_MAX_LENGTH = 120
export const CREDIT_NOTES_MAX_LENGTH = 2000

/** Shared validation copy so renderer and Main report the same field errors. */
export const CREDIT_FIELD_MESSAGES = {
  companyId: 'Select a company.',
  creditDate: 'Enter a real date in YYYY-MM-DD format.',
  amountRequired: 'Amount is required.',
  amount: 'Enter an amount greater than zero with up to two decimal places.',
  mode: 'Choose Bank or Cash.',
  referenceNumber: `Keep the reference number under ${CREDIT_REFERENCE_MAX_LENGTH} characters.`,
  notes: `Keep notes under ${CREDIT_NOTES_MAX_LENGTH} characters.`
} as const

export type CreditErrorCode = 'INVALID_INPUT' | 'NOT_FOUND' | 'COMPANY_NOT_FOUND' | 'INTERNAL'

export type CreditError = ApiError<CreditErrorCode, CreditField>

export type ApiResult<T> = ApiResultEnvelope<T, CreditError>
