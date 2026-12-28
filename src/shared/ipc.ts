import type { ApiResult } from './api'
import type {
  BoxModelDetail,
  BoxModelError,
  BoxModelListPage,
  BoxModelListQuery,
  CreateBoxModelInput,
  UpdateBoxModelInput
} from './box-model'
import type {
  CompanyDetail,
  CompanyError,
  CompanyListPage,
  CompanyListQuery,
  CompanyOption,
  CreateCompanyInput,
  UpdateCompanyInput
} from './company'

/**
 * Every IPC channel name lives here so Main, Preload and Renderer cannot
 * drift. Feature APIs add their channels and types here as they land.
 */
export const IPC = {
  companies: {
    list: 'companies:list',
    options: 'companies:options',
    get: 'companies:get',
    create: 'companies:create',
    update: 'companies:update',
    delete: 'companies:delete'
  },
  boxModels: {
    list: 'box-models:list',
    get: 'box-models:get',
    create: 'box-models:create',
    update: 'box-models:update',
    delete: 'box-models:delete'
  }
} as const

export type CompaniesApi = {
  list: (query: CompanyListQuery) => Promise<ApiResult<CompanyListPage, CompanyError>>
  options: () => Promise<ApiResult<CompanyOption[], CompanyError>>
  get: (id: number) => Promise<ApiResult<CompanyDetail, CompanyError>>
  create: (input: CreateCompanyInput) => Promise<ApiResult<CompanyDetail, CompanyError>>
  update: (input: UpdateCompanyInput) => Promise<ApiResult<CompanyDetail, CompanyError>>
  delete: (id: number) => Promise<ApiResult<{ id: number }, CompanyError>>
}

export type BoxModelsApi = {
  list: (query: BoxModelListQuery) => Promise<ApiResult<BoxModelListPage, BoxModelError>>
  get: (id: number) => Promise<ApiResult<BoxModelDetail, BoxModelError>>
  create: (input: CreateBoxModelInput) => Promise<ApiResult<BoxModelDetail, BoxModelError>>
  update: (input: UpdateBoxModelInput) => Promise<ApiResult<BoxModelDetail, BoxModelError>>
  delete: (id: number) => Promise<ApiResult<{ id: number }, BoxModelError>>
}

export type Api = {
  companies: CompaniesApi
  boxModels: BoxModelsApi
}

// A list result is also part of the public contract; re-exporting keeps the
// renderer from reaching into Main to name it.
export type { CompanySummary } from './company'
