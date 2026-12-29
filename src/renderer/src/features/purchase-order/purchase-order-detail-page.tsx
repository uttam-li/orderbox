import { useEffect, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router'
import { getPurchaseOrderRequestError } from './purchase-order-api'
import {
  PurchaseOrderDetailView,
  type PurchaseOrderDetailState
} from './purchase-order-detail-view'
import { useDeletePurchaseOrder, usePurchaseOrder } from './purchase-order-queries'
import { noticeFromLocationState, parsePurchaseOrderIdParam } from './purchase-order-route'

/** Route container: loads one purchase order and performs the deletion workflow. */
function PurchaseOrderDetailPage() {
  const params = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const id = parsePurchaseOrderIdParam(params['purchaseOrderId'])
  const result = usePurchaseOrder(id ?? 0, id !== null)
  const deletePurchaseOrder = useDeletePurchaseOrder()
  const [notice] = useState<string | undefined>(() => noticeFromLocationState(location.state))

  useEffect(() => {
    if (location.state) {
      void navigate(location.pathname, { replace: true, state: null })
    }
  }, [location.pathname, location.state, navigate])

  let state: PurchaseOrderDetailState
  if (id === null) {
    state = {
      status: 'error',
      message: 'The purchase order address is not valid.',
      canRetry: false
    }
  } else if (result.isPending) {
    state = { status: 'loading' }
  } else if (result.isError) {
    const error = getPurchaseOrderRequestError(result.error)
    state = {
      status: 'error',
      message: error.message,
      canRetry: error.code !== 'NOT_FOUND'
    }
  } else {
    state = { status: 'ready', purchaseOrder: result.data }
  }

  return (
    <PurchaseOrderDetailView
      state={state}
      notice={notice}
      onBack={() => void navigate('/purchase-order')}
      onEdit={(purchaseOrderId) => void navigate(`/purchase-order/${purchaseOrderId}/edit`)}
      onRetry={() => void result.refetch()}
      onDelete={async (purchaseOrderId) => {
        await deletePurchaseOrder.mutateAsync(purchaseOrderId)
        void navigate('/purchase-order', {
          replace: true,
          state: { notice: 'Purchase order deleted.' }
        })
      }}
    />
  )
}

export { PurchaseOrderDetailPage }
