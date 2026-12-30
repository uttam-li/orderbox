import type { ApiResult } from '@shared/box-model'
import { BoxModelModuleError } from '../modules/box-model/box-model-input'
import type { BoxModelModule } from '../modules/box-model/box-model-module'

type Logger = Pick<Console, 'error'>

function run<T>(operation: string, logger: Logger, execute: () => T): ApiResult<T> {
  try {
    return { ok: true, data: execute() }
  } catch (error) {
    if (error instanceof BoxModelModuleError) {
      return { ok: false, error: error.toApiError() }
    }
    logger.error(`[box-model] ${operation} failed`, error)
    return {
      ok: false,
      error: {
        code: 'INTERNAL',
        message: 'The box model request could not be completed. Try again.'
      }
    }
  }
}

/**
 * The transport adapter for the box model module. It contains no business
 * rules: the module validates its input and this maps outcomes to serializable
 * results so Electron never has to serialize thrown errors.
 */
export function createBoxModelHandlers(boxModels: BoxModelModule, logger: Logger = console) {
  return {
    list(input: unknown) {
      return run('list', logger, () => boxModels.list(input))
    },
    options() {
      return run('options', logger, () => boxModels.options())
    },
    get(input: unknown) {
      return run('get', logger, () => boxModels.get(input))
    },
    create(input: unknown) {
      return run('create', logger, () => boxModels.create(input))
    },
    update(input: unknown) {
      return run('update', logger, () => boxModels.update(input))
    },
    delete(input: unknown) {
      return run('delete', logger, () => boxModels.delete(input))
    }
  }
}
