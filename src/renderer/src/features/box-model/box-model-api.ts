import type {
  ApiResult,
  BoxModelDetail,
  BoxModelError,
  BoxModelListPage,
  BoxModelListQuery,
  BoxModelOption,
  CreateBoxModelInput,
  UpdateBoxModelInput
} from '@shared/box-model'

/** A failed box model call in the renderer, preserving Main's stable error data. */
export class BoxModelRequestError extends Error {
  readonly code: BoxModelError['code']
  readonly fieldErrors: BoxModelError['fieldErrors']

  constructor(error: BoxModelError) {
    super(error.message)
    this.name = 'BoxModelRequestError'
    this.code = error.code
    this.fieldErrors = error.fieldErrors
  }
}

const TRANSPORT_ERROR: BoxModelError = {
  code: 'INTERNAL',
  message: 'The desktop service did not respond. Restart the app and try again.'
}

async function call<T>(request: () => Promise<ApiResult<T>>): Promise<T> {
  let result: ApiResult<T>
  try {
    result = await request()
  } catch {
    throw new BoxModelRequestError(TRANSPORT_ERROR)
  }
  if (!result.ok) {
    throw new BoxModelRequestError(result.error)
  }
  return result.data
}

export function getBoxModelRequestError(error: unknown): BoxModelRequestError {
  return error instanceof BoxModelRequestError
    ? error
    : new BoxModelRequestError({
        code: 'INTERNAL',
        message: 'The box model request could not be completed. Try again.'
      })
}

export const boxModelApi = {
  list(query: BoxModelListQuery): Promise<BoxModelListPage> {
    return call(() => window.api.boxModels.list(query))
  },
  options(): Promise<BoxModelOption[]> {
    return call(() => window.api.boxModels.options())
  },
  get(id: number): Promise<BoxModelDetail> {
    return call(() => window.api.boxModels.get(id))
  },
  create(input: CreateBoxModelInput): Promise<BoxModelDetail> {
    return call(() => window.api.boxModels.create(input))
  },
  update(input: UpdateBoxModelInput): Promise<BoxModelDetail> {
    return call(() => window.api.boxModels.update(input))
  },
  delete(id: number): Promise<{ id: number }> {
    return call(() => window.api.boxModels.delete(id))
  }
}
