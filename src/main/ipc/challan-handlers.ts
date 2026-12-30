import type { ApiResult } from '@shared/challan'
import { ChallanModuleError } from '../modules/challan/challan-input'
import type { ChallanModule } from '../modules/challan/challan-module'

type Logger = Pick<Console, 'error'>

function run<T>(operation: string, logger: Logger, execute: () => T): ApiResult<T> {
  try {
    return { ok: true, data: execute() }
  } catch (error) {
    if (error instanceof ChallanModuleError) {
      return { ok: false, error: error.toApiError() }
    }
    logger.error(`[challan] ${operation} failed`, error)
    return {
      ok: false,
      error: {
        code: 'INTERNAL',
        message: 'The challan request could not be completed. Try again.'
      }
    }
  }
}

/**
 * The transport adapter for the challan module. It contains no business
 * rules: the module validates its input and this maps outcomes to serializable
 * results so Electron never has to serialize thrown errors.
 */
export function createChallanHandlers(challans: ChallanModule, logger: Logger = console) {
  return {
    list(input: unknown) {
      return run('list', logger, () => challans.list(input))
    },
    get(input: unknown) {
      return run('get', logger, () => challans.get(input))
    },
    create(input: unknown) {
      return run('create', logger, () => challans.create(input))
    },
    update(input: unknown) {
      return run('update', logger, () => challans.update(input))
    },
    delete(input: unknown) {
      return run('delete', logger, () => challans.delete(input))
    }
  }
}
