import type {
  ApiResult,
  CreatePurchaseOrderInput,
  PurchaseOrderDetail,
  PurchaseOrderError,
  PurchaseOrderListPage,
  PurchaseOrderListQuery,
  UpdatePurchaseOrderInput
} from '@shared/purchase-order'

/** A failed purchase order call in the renderer, preserving Main's stable error data. */
export class PurchaseOrderRequestError extends Error {
  readonly code: PurchaseOrderError['code']
  readonly fieldErrors: PurchaseOrderError['fieldErrors']

  constructor(error: PurchaseOrderError) {
    super(error.message)
    this.name = 'PurchaseOrderRequestError'
    this.code = error.code
    this.fieldErrors = error.fieldErrors
  }
}

const TRANSPORT_ERROR: PurchaseOrderError = {
  code: 'INTERNAL',
  message: 'The desktop service did not respond. Restart the app and try again.'
}

async function call<T>(request: () => Promise<ApiResult<T>>): Promise<T> {
  let result: ApiResult<T>
  try {
    result = await request()
  } catch {
    throw new PurchaseOrderRequestError(TRANSPORT_ERROR)
  }
  if (!result.ok) {
    throw new PurchaseOrderRequestError(result.error)
  }
  return result.data
}

export function getPurchaseOrderRequestError(error: unknown): PurchaseOrderRequestError {
  return error instanceof PurchaseOrderRequestError
    ? error
    : new PurchaseOrderRequestError({
        code: 'INTERNAL',
        message: 'The purchase order request could not be completed. Try again.'
      })
}

export const purchaseOrderApi = {
  list(query: PurchaseOrderListQuery): Promise<PurchaseOrderListPage> {
    return call(() => window.api.purchaseOrders.list(query))
  },
  get(id: number): Promise<PurchaseOrderDetail> {
    return call(() => window.api.purchaseOrders.get(id))
  },
  create(input: CreatePurchaseOrderInput): Promise<PurchaseOrderDetail> {
    return call(() => window.api.purchaseOrders.create(input))
  },
  update(input: UpdatePurchaseOrderInput): Promise<PurchaseOrderDetail> {
    return call(() => window.api.purchaseOrders.update(input))
  },
  delete(id: number): Promise<{ id: number }> {
    return call(() => window.api.purchaseOrders.delete(id))
  }
}
