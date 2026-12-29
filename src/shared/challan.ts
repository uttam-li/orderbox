import type { ApiError, ApiResult as ApiResultEnvelope } from './api'

export type ChallanSummary = {
  id: number
  challanNumber: number
  challanDate: string
  companyId: number
  companyName: string
  createdAt: string
}

export type ChallanDetail = ChallanSummary & {
  notes: string | null
  pdfPath: string | null
}

export type CreateChallanInput = {
  challanNumber: number
  challanDate: string
  companyId: number
  notes: string | null
}

export type UpdateChallanInput = CreateChallanInput & {
  id: number
}

export type ChallanListQuery = {
  companyId?: number
  search?: string
  limit?: number
  offset?: number
}

export type ChallanListPage = {
  items: ChallanSummary[]
  total: number
  limit: number
  offset: number
}

/** Form-facing names so Main field errors map directly onto form inputs. */
export type ChallanField = 'challanNumber' | 'challanDate' | 'companyId' | 'notes'

export const CHALLAN_NOTES_MAX_LENGTH = 2000

/** Shared validation copy so renderer and Main report the same field errors. */
export const CHALLAN_FIELD_MESSAGES = {
  challanNumber: 'Challan number must be a whole number greater than zero.',
  challanDate: 'Enter a real date in YYYY-MM-DD format.',
  companyId: 'Select a company.',
  notes: `Keep notes under ${CHALLAN_NOTES_MAX_LENGTH} characters.`
} as const

export type ChallanErrorCode =
  'INVALID_INPUT' | 'NOT_FOUND' | 'COMPANY_NOT_FOUND' | 'CHALLAN_NUMBER_TAKEN' | 'INTERNAL'

export type ChallanError = ApiError<ChallanErrorCode, ChallanField>

export type ApiResult<T> = ApiResultEnvelope<T, ChallanError>
