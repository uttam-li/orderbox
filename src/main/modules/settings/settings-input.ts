import { isThemePreference } from '@shared/settings'
import type {
  SettingsError,
  SettingsErrorCode,
  SettingsField,
  UpdateSettingsInput
} from '@shared/settings'

/** A rule the settings module rejected; IPC adapters turn this into a result. */
export class SettingsModuleError extends Error {
  readonly code: SettingsErrorCode
  readonly fieldErrors: Partial<Record<SettingsField, string>> | undefined

  constructor(
    code: SettingsErrorCode,
    message: string,
    fieldErrors?: Partial<Record<SettingsField, string>>
  ) {
    super(message)
    this.name = 'SettingsModuleError'
    this.code = code
    this.fieldErrors = fieldErrors
  }

  toApiError(): SettingsError {
    return {
      code: this.code,
      message: this.message,
      ...(this.fieldErrors ? { fieldErrors: this.fieldErrors } : {})
    }
  }
}

type UnknownRecord = Record<string, unknown>

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/**
 * Accepts only the fields this build knows how to persist. Renderer input is
 * untrusted, so unknown keys are rejected instead of being silently ignored.
 */
export function parseUpdateSettingsInput(input: unknown): UpdateSettingsInput {
  if (!isRecord(input)) {
    throw new SettingsModuleError('INVALID_INPUT', 'The settings request is missing.')
  }
  if (Object.keys(input).some((key) => key !== 'theme')) {
    throw new SettingsModuleError(
      'INVALID_INPUT',
      'The settings request contains unexpected fields.'
    )
  }

  const theme = input['theme']
  if (!isThemePreference(theme)) {
    throw new SettingsModuleError('INVALID_INPUT', 'Check the highlighted fields.', {
      theme: 'Choose Light, Dark or System.'
    })
  }

  return { theme }
}
