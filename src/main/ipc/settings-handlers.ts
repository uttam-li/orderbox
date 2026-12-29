import type { ApiResult } from '@shared/settings'
import type { SettingsModule } from '../modules/settings/settings-module'
import { SettingsModuleError } from '../modules/settings/settings-input'

type Logger = Pick<Console, 'error'>

function run<T>(operation: string, logger: Logger, execute: () => T): ApiResult<T> {
  try {
    return { ok: true, data: execute() }
  } catch (error) {
    if (error instanceof SettingsModuleError) {
      return { ok: false, error: error.toApiError() }
    }
    logger.error(`[settings] ${operation} failed`, error)
    return {
      ok: false,
      error: {
        code: 'INTERNAL',
        message: 'The settings request could not be completed. Try again.'
      }
    }
  }
}

/**
 * Transport adapter for settings. Main persists the preference and returns it;
 * the renderer applies the saved appearance only after this succeeds, so a
 * failed write never changes the visible theme.
 */
export function createSettingsHandlers(settings: SettingsModule, logger: Logger = console) {
  return {
    get() {
      return run('get', logger, () => settings.get())
    },
    update(input: unknown) {
      return run('update', logger, () => settings.update(input))
    }
  }
}
