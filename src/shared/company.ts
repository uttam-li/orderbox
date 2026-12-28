import type { ApiError, ApiResult as ApiResultEnvelope } from './api'

export type OpeningBalanceDirection = 'owed' | 'advance'

export type OpeningBalanceDto = {
  amountPaise: string
  direction: OpeningBalanceDirection
  openingDate: string | null
}

export type CompanySummary = {
  id: number
  name: string
  openingBalance: OpeningBalanceDto | null
  createdAt: string
  updatedAt: string
}

export type CompanyCapabilities = {
  canEditOpeningBalance: boolean
  canDelete: boolean
}

export type CompanyDetail = CompanySummary & {
  capabilities: CompanyCapabilities
}

export type CompanyListQuery = {
  search?: string
  limit?: number
  offset?: number
}

export type CompanyListPage = {
  items: CompanySummary[]
  total: number
  limit: number
  offset: number
}

export type CreateCompanyInput = {
  name: string
  openingBalance: OpeningBalanceDto | null
}

export type UpdateCompanyInput = {
  id: number
  name: string
  openingBalance: OpeningBalanceDto | null
}

export type CompanyField = 'name' | 'openingBalance' | 'openingDate' | 'direction'

export type CompanyErrorCode =
  | 'INVALID_INPUT'
  | 'NOT_FOUND'
  | 'NAME_TAKEN'
  | 'COMPANY_IN_USE'
  | 'OPENING_BALANCE_LOCKED'
  | 'INTERNAL'

export type CompanyOption = {
  id: number
  name: string
}

export type CompanyError = ApiError<CompanyErrorCode, CompanyField>

export type ApiResult<T> = ApiResultEnvelope<T, CompanyError>
