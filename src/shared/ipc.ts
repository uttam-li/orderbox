import type { ApiResult } from './api'
import type {
  BoxModelDetail,
  BoxModelError,
  BoxModelListPage,
  BoxModelListQuery,
  BoxModelOption,
  CreateBoxModelInput,
  UpdateBoxModelInput
} from './box-model'
import type {
  ChallanDetail,
  ChallanError,
  ChallanListPage,
  ChallanListQuery,
  CreateChallanInput,
  UpdateChallanInput
} from './challan'
import type {
  CompanyDetail,
  CompanyError,
  CompanyListPage,
  CompanyListQuery,
  CompanyOption,
  CreateCompanyInput,
  UpdateCompanyInput
} from './company'
import type {
  CreateCreditInput,
  CreditDetail,
  CreditError,
  CreditListPage,
  CreditListQuery,
  UpdateCreditInput
} from './credit'
import type {
  CreatePurchaseOrderInput,
  PurchaseOrderDetail,
  PurchaseOrderError,
  PurchaseOrderListPage,
  PurchaseOrderListQuery,
  UpdatePurchaseOrderInput
} from './purchase-order'
import type { AppSettings, SettingsError, ThemePreference, UpdateSettingsInput } from './settings'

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
    options: 'box-models:options',
    get: 'box-models:get',
    create: 'box-models:create',
    update: 'box-models:update',
    delete: 'box-models:delete'
  },
  purchaseOrders: {
    list: 'purchase-orders:list',
    get: 'purchase-orders:get',
    create: 'purchase-orders:create',
    update: 'purchase-orders:update',
    delete: 'purchase-orders:delete'
  },
  challans: {
    list: 'challans:list',
    get: 'challans:get',
    create: 'challans:create',
    update: 'challans:update',
    delete: 'challans:delete'
  },
  credits: {
    list: 'credits:list',
    get: 'credits:get',
    create: 'credits:create',
    update: 'credits:update',
    delete: 'credits:delete'
  },
  settings: {
    get: 'settings:get',
    update: 'settings:update'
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
  options: () => Promise<ApiResult<BoxModelOption[], BoxModelError>>
  get: (id: number) => Promise<ApiResult<BoxModelDetail, BoxModelError>>
  create: (input: CreateBoxModelInput) => Promise<ApiResult<BoxModelDetail, BoxModelError>>
  update: (input: UpdateBoxModelInput) => Promise<ApiResult<BoxModelDetail, BoxModelError>>
  delete: (id: number) => Promise<ApiResult<{ id: number }, BoxModelError>>
}

export type PurchaseOrdersApi = {
  list: (
    query: PurchaseOrderListQuery
  ) => Promise<ApiResult<PurchaseOrderListPage, PurchaseOrderError>>
  get: (id: number) => Promise<ApiResult<PurchaseOrderDetail, PurchaseOrderError>>
  create: (
    input: CreatePurchaseOrderInput
  ) => Promise<ApiResult<PurchaseOrderDetail, PurchaseOrderError>>
  update: (
    input: UpdatePurchaseOrderInput
  ) => Promise<ApiResult<PurchaseOrderDetail, PurchaseOrderError>>
  delete: (id: number) => Promise<ApiResult<{ id: number }, PurchaseOrderError>>
}

export type ChallansApi = {
  list: (query: ChallanListQuery) => Promise<ApiResult<ChallanListPage, ChallanError>>
  get: (id: number) => Promise<ApiResult<ChallanDetail, ChallanError>>
  create: (input: CreateChallanInput) => Promise<ApiResult<ChallanDetail, ChallanError>>
  update: (input: UpdateChallanInput) => Promise<ApiResult<ChallanDetail, ChallanError>>
  delete: (id: number) => Promise<ApiResult<{ id: number }, ChallanError>>
}

export type CreditsApi = {
  list: (query: CreditListQuery) => Promise<ApiResult<CreditListPage, CreditError>>
  get: (id: number) => Promise<ApiResult<CreditDetail, CreditError>>
  create: (input: CreateCreditInput) => Promise<ApiResult<CreditDetail, CreditError>>
  update: (input: UpdateCreditInput) => Promise<ApiResult<CreditDetail, CreditError>>
  delete: (id: number) => Promise<ApiResult<{ id: number }, CreditError>>
}

export type SettingsApi = {
  /** Resolved before the renderer loads; avoids a flash without changing native chrome. */
  initialTheme: ThemePreference
  get: () => Promise<ApiResult<AppSettings, SettingsError>>
  update: (input: UpdateSettingsInput) => Promise<ApiResult<AppSettings, SettingsError>>
}

export type Api = {
  companies: CompaniesApi
  boxModels: BoxModelsApi
  purchaseOrders: PurchaseOrdersApi
  challans: ChallansApi
  credits: CreditsApi
  settings: SettingsApi
}

// A list result is also part of the public contract; re-exporting keeps the
// renderer from reaching into Main to name it.
export type { CompanySummary } from './company'
