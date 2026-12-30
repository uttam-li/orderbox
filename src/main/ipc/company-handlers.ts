import type { ApiResult } from '@shared/company'
import type { CompanyModule } from '../modules/company/company-module'
import { CompanyModuleError } from '../modules/company/company-input'

type Logger = Pick<Console, 'error'>

function run<T>(operation: string, logger: Logger, execute: () => T): ApiResult<T> {
  try {
    return { ok: true, data: execute() }
  } catch (error) {
    if (error instanceof CompanyModuleError) {
      return { ok: false, error: error.toApiError() }
    }
    logger.error(`[company] ${operation} failed`, error)
    return {
      ok: false,
      error: {
        code: 'INTERNAL',
        message: 'The company request could not be completed. Try again.'
      }
    }
  }
}

/**
 * The transport adapter for the company module. It contains no business rules:
 * it lets the module validate its input and maps outcomes to serializable
 * results so Electron never has to serialize thrown errors.
 */
export function createCompanyHandlers(companies: CompanyModule, logger: Logger = console) {
  return {
    list(input: unknown) {
      return run('list', logger, () => companies.list(input))
    },
    options() {
      return run('options', logger, () => companies.options())
    },
    get(input: unknown) {
      return run('get', logger, () => companies.get(input))
    },
    create(input: unknown) {
      return run('create', logger, () => companies.create(input))
    },
    update(input: unknown) {
      return run('update', logger, () => companies.update(input))
    },
    delete(input: unknown) {
      return run('delete', logger, () => companies.delete(input))
    }
  }
}
