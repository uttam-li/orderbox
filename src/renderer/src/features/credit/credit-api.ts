import type {
  ApiResult,
  CreateCreditInput,
  CreditDetail,
  CreditError,
  CreditListPage,
  CreditListQuery,
  UpdateCreditInput
} from '@shared/credit'

/** A failed credit call in the renderer, preserving Main's stable error data. */
export class CreditRequestError extends Error {
  readonly code: CreditError['code']
  readonly fieldErrors: CreditError['fieldErrors']

  constructor(error: CreditError) {
    super(error.message)
    this.name = 'CreditRequestError'
    this.code = error.code
    this.fieldErrors = error.fieldErrors
  }
}

const TRANSPORT_ERROR: CreditError = {
  code: 'INTERNAL',
  message: 'The desktop service did not respond. Restart the app and try again.'
}

async function call<T>(request: () => Promise<ApiResult<T>>): Promise<T> {
  let result: ApiResult<T>
  try {
    result = await request()
  } catch {
    throw new CreditRequestError(TRANSPORT_ERROR)
  }
  if (!result.ok) {
    throw new CreditRequestError(result.error)
  }
  return result.data
}

export function getCreditRequestError(error: unknown): CreditRequestError {
  return error instanceof CreditRequestError
    ? error
    : new CreditRequestError({
        code: 'INTERNAL',
        message: 'The credit request could not be completed. Try again.'
      })
}

export const creditApi = {
  list(query: CreditListQuery): Promise<CreditListPage> {
    return call(() => window.api.credits.list(query))
  },
  get(id: number): Promise<CreditDetail> {
    return call(() => window.api.credits.get(id))
  },
  create(input: CreateCreditInput): Promise<CreditDetail> {
    return call(() => window.api.credits.create(input))
  },
  update(input: UpdateCreditInput): Promise<CreditDetail> {
    return call(() => window.api.credits.update(input))
  },
  delete(id: number): Promise<{ id: number }> {
    return call(() => window.api.credits.delete(id))
  }
}
