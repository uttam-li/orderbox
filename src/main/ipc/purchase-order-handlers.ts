import type { ApiResult } from '@shared/purchase-order'
import { PurchaseOrderModuleError } from '../modules/purchase-order/purchase-order-input'
import type { PurchaseOrderModule } from '../modules/purchase-order/purchase-order-module'

type Logger = Pick<Console, 'error'>

function run<T>(operation: string, logger: Logger, execute: () => T): ApiResult<T> {
  try {
    return { ok: true, data: execute() }
  } catch (error) {
    if (error instanceof PurchaseOrderModuleError) {
      return { ok: false, error: error.toApiError() }
    }
    logger.error(`[purchase-order] ${operation} failed`, error)
    return {
      ok: false,
      error: {
        code: 'INTERNAL',
        message: 'The purchase order request could not be completed. Try again.'
      }
    }
  }
}

/**
 * The transport adapter for the purchase order module. It contains no business
 * rules: the module validates its input and this maps outcomes to serializable
 * results so Electron never has to serialize thrown errors.
 */
export function createPurchaseOrderHandlers(
  purchaseOrders: PurchaseOrderModule,
  logger: Logger = console
) {
  return {
    list(input: unknown) {
      return run('list', logger, () => purchaseOrders.list(input))
    },
    get(input: unknown) {
      return run('get', logger, () => purchaseOrders.get(input))
    },
    create(input: unknown) {
      return run('create', logger, () => purchaseOrders.create(input))
    },
    update(input: unknown) {
      return run('update', logger, () => purchaseOrders.update(input))
    },
    delete(input: unknown) {
      return run('delete', logger, () => purchaseOrders.delete(input))
    }
  }
}
