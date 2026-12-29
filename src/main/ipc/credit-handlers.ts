import type { ApiResult } from '@shared/credit'
import { CreditModuleError } from '../modules/credit/credit-input'
import type { CreditModule } from '../modules/credit/credit-module'

type Logger = Pick<Console, 'error'>

function run<T>(operation: string, logger: Logger, execute: () => T): ApiResult<T> {
  try {
    return { ok: true, data: execute() }
  } catch (error) {
    if (error instanceof CreditModuleError) {
      return { ok: false, error: error.toApiError() }
    }
    logger.error(`[credit] ${operation} failed`, error)
    return {
      ok: false,
      error: {
        code: 'INTERNAL',
        message: 'The credit request could not be completed. Try again.'
      }
    }
  }
}

/**
 * The transport adapter for the credit module. It contains no business rules:
 * the module validates its input and this maps outcomes to serializable
 * results so Electron never has to serialize thrown errors.
 */
export function createCreditHandlers(credits: CreditModule, logger: Logger = console) {
  return {
    list(input: unknown) {
      return run('list', logger, () => credits.list(input))
    },
    get(input: unknown) {
      return run('get', logger, () => credits.get(input))
    },
    create(input: unknown) {
      return run('create', logger, () => credits.create(input))
    },
    update(input: unknown) {
      return run('update', logger, () => credits.update(input))
    },
    delete(input: unknown) {
      return run('delete', logger, () => credits.delete(input))
    }
  }
}
