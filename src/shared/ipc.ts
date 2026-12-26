import type {
  ApiResult,
  CompanyDetail,
  CompanyListPage,
  CompanyListQuery,
  CompanySummary,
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
    get: 'companies:get',
    create: 'companies:create',
    update: 'companies:update',
    delete: 'companies:delete'
  }
} as const

export type CompaniesApi = {
  list: (query: CompanyListQuery) => Promise<ApiResult<CompanyListPage>>
  get: (id: number) => Promise<ApiResult<CompanyDetail>>
  create: (input: CreateCompanyInput) => Promise<ApiResult<CompanyDetail>>
  update: (input: UpdateCompanyInput) => Promise<ApiResult<CompanyDetail>>
  delete: (id: number) => Promise<ApiResult<{ id: number }>>
}

export type Api = {
  companies: CompaniesApi
}

// A list result is also part of the public contract; re-exporting keeps the
// renderer from reaching into Main to name it.
export type { CompanySummary }
