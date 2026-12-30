import type { ApiError, ApiResult as ApiResultEnvelope } from './api'
import type { BoxModelCalculationInput, Ply } from './box-model-calculation'

export type BoxModelFluteType = 'N' | 'E'

/**
 * Everything needed to calculate and identify a Box Model, independent of
 * whether it has been persisted. Reusing the calculation input keeps the form,
 * preview, Main validation and stored DTO aligned.
 */
export type BoxModelSpec = BoxModelCalculationInput & {
  modelName: string
  fluteType: BoxModelFluteType
  notes: string | null
  paperNotes: string | null
}

export type CreateBoxModelInput = BoxModelSpec & {
  companyId: number
}

export type UpdateBoxModelInput = BoxModelSpec & {
  id: number
}

export type BoxModelCapabilities = {
  canDelete: boolean
}

export type BoxModelDetail = BoxModelSpec & {
  id: number
  companyId: number
  companyName: string
  createdAt: string
  updatedAt: string
  capabilities: BoxModelCapabilities
}

export type BoxModelOption = {
  id: number
  companyId: number
  modelName: string
}

export type BoxModelSummary = {
  id: number
  companyId: number
  companyName: string
  modelName: string
  lengthMm: number
  widthMm: number
  heightMm: number
  flapMm: number
  ply: Ply
  fluteType: BoxModelFluteType
  ups: number
  boxRatePaise: string
  updatedAt: string
}

export type BoxModelListQuery = {
  companyId?: number
  search?: string
  limit?: number
  offset?: number
}

export type BoxModelListPage = {
  items: BoxModelSummary[]
  total: number
  limit: number
  offset: number
}

/** Form-facing names so Main field errors map directly onto form inputs. */
export type BoxModelField =
  | 'companyId'
  | 'modelName'
  | 'lengthMm'
  | 'widthMm'
  | 'heightMm'
  | 'flapMm'
  | 'topPaper'
  | 'flutePaper'
  | 'bottomPaper'
  | 'ply'
  | 'fluteType'
  | 'ups'
  | 'paperRate'
  | 'linerRate'
  | 'boxRate'
  | 'conversionRate'
  | 'printing'
  | 'lamination'
  | 'calculationMode'
  | 'manualDecalInch'
  | 'manualCuttingInch'
  | 'notes'
  | 'paperNotes'

export type BoxModelErrorCode =
  'INVALID_INPUT' | 'NOT_FOUND' | 'COMPANY_NOT_FOUND' | 'NAME_TAKEN' | 'MODEL_IN_USE' | 'INTERNAL'

export type BoxModelError = ApiError<BoxModelErrorCode, BoxModelField>

export type ApiResult<T> = ApiResultEnvelope<T, BoxModelError>
