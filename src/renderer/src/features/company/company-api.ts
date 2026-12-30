import type {
  ApiResult,
  CompanyDetail,
  CompanyError,
  CompanyListPage,
  CompanyListQuery,
  CompanyOption,
  CreateCompanyInput,
  UpdateCompanyInput
} from '@shared/company'

/** A failed company call in the renderer, preserving Main's stable error data. */
export class CompanyRequestError extends Error {
  readonly code: CompanyError['code']
  readonly fieldErrors: CompanyError['fieldErrors']

  constructor(error: CompanyError) {
    super(error.message)
    this.name = 'CompanyRequestError'
    this.code = error.code
    this.fieldErrors = error.fieldErrors
  }
}

const TRANSPORT_ERROR: CompanyError = {
  code: 'INTERNAL',
  message: 'The desktop service did not respond. Restart the app and try again.'
}

async function call<T>(request: () => Promise<ApiResult<T>>): Promise<T> {
  let result: ApiResult<T>
  try {
    result = await request()
  } catch {
    throw new CompanyRequestError(TRANSPORT_ERROR)
  }
  if (!result.ok) {
    throw new CompanyRequestError(result.error)
  }
  return result.data
}

export function getCompanyRequestError(error: unknown): CompanyRequestError {
  return error instanceof CompanyRequestError
    ? error
    : new CompanyRequestError({
        code: 'INTERNAL',
        message: 'The company request could not be completed. Try again.'
      })
}

export const companyApi = {
  list(query: CompanyListQuery): Promise<CompanyListPage> {
    return call(() => window.api.companies.list(query))
  },
  options(): Promise<CompanyOption[]> {
    return call(() => window.api.companies.options())
  },
  get(id: number): Promise<CompanyDetail> {
    return call(() => window.api.companies.get(id))
  },
  create(input: CreateCompanyInput): Promise<CompanyDetail> {
    return call(() => window.api.companies.create(input))
  },
  update(input: UpdateCompanyInput): Promise<CompanyDetail> {
    return call(() => window.api.companies.update(input))
  },
  delete(id: number): Promise<{ id: number }> {
    return call(() => window.api.companies.delete(id))
  }
}
