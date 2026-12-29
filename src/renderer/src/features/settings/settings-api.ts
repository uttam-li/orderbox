import type { ApiResult, AppSettings, SettingsError, UpdateSettingsInput } from '@shared/settings'

/** A failed settings call in the renderer, preserving Main's stable error data. */
export class SettingsRequestError extends Error {
  readonly code: SettingsError['code']
  readonly fieldErrors: SettingsError['fieldErrors']

  constructor(error: SettingsError) {
    super(error.message)
    this.name = 'SettingsRequestError'
    this.code = error.code
    this.fieldErrors = error.fieldErrors
  }
}

const TRANSPORT_ERROR: SettingsError = {
  code: 'INTERNAL',
  message: 'The desktop service did not respond. Restart the app and try again.'
}

async function call<T>(request: () => Promise<ApiResult<T>>): Promise<T> {
  let result: ApiResult<T>
  try {
    result = await request()
  } catch {
    throw new SettingsRequestError(TRANSPORT_ERROR)
  }
  if (!result.ok) {
    throw new SettingsRequestError(result.error)
  }
  return result.data
}

export function getSettingsRequestError(error: unknown): SettingsRequestError {
  return error instanceof SettingsRequestError
    ? error
    : new SettingsRequestError({
        code: 'INTERNAL',
        message: 'The settings request could not be completed. Try again.'
      })
}

export const settingsApi = {
  get(): Promise<AppSettings> {
    return call(() => window.api.settings.get())
  },
  update(input: UpdateSettingsInput): Promise<AppSettings> {
    return call(() => window.api.settings.update(input))
  }
}
