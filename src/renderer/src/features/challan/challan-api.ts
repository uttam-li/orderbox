import type {
  ApiResult,
  ChallanDetail,
  ChallanError,
  ChallanListPage,
  ChallanListQuery,
  CreateChallanInput,
  UpdateChallanInput
} from '@shared/challan'

/** A failed challan call in the renderer, preserving Main's stable error data. */
export class ChallanRequestError extends Error {
  readonly code: ChallanError['code']
  readonly fieldErrors: ChallanError['fieldErrors']

  constructor(error: ChallanError) {
    super(error.message)
    this.name = 'ChallanRequestError'
    this.code = error.code
    this.fieldErrors = error.fieldErrors
  }
}

const TRANSPORT_ERROR: ChallanError = {
  code: 'INTERNAL',
  message: 'The desktop service did not respond. Restart the app and try again.'
}

async function call<T>(request: () => Promise<ApiResult<T>>): Promise<T> {
  let result: ApiResult<T>
  try {
    result = await request()
  } catch {
    throw new ChallanRequestError(TRANSPORT_ERROR)
  }
  if (!result.ok) {
    throw new ChallanRequestError(result.error)
  }
  return result.data
}

export function getChallanRequestError(error: unknown): ChallanRequestError {
  return error instanceof ChallanRequestError
    ? error
    : new ChallanRequestError({
        code: 'INTERNAL',
        message: 'The challan request could not be completed. Try again.'
      })
}

export const challanApi = {
  list(query: ChallanListQuery): Promise<ChallanListPage> {
    return call(() => window.api.challans.list(query))
  },
  get(id: number): Promise<ChallanDetail> {
    return call(() => window.api.challans.get(id))
  },
  create(input: CreateChallanInput): Promise<ChallanDetail> {
    return call(() => window.api.challans.create(input))
  },
  update(input: UpdateChallanInput): Promise<ChallanDetail> {
    return call(() => window.api.challans.update(input))
  },
  delete(id: number): Promise<{ id: number }> {
    return call(() => window.api.challans.delete(id))
  }
}
