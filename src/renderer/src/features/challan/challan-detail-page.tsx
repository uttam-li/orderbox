import { useEffect, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router'
import { getChallanRequestError } from './challan-api'
import { ChallanDetailView, type ChallanDetailState } from './challan-detail-view'
import { useChallan, useDeleteChallan } from './challan-queries'
import { noticeFromLocationState, parseChallanIdParam } from './challan-route'

/** Route container: loads one challan and performs the deletion workflow. */
function ChallanDetailPage() {
  const params = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const id = parseChallanIdParam(params['challanId'])
  const result = useChallan(id ?? 0, id !== null)
  const deleteChallan = useDeleteChallan()
  const [notice] = useState<string | undefined>(() => noticeFromLocationState(location.state))

  useEffect(() => {
    if (location.state) {
      void navigate(location.pathname, { replace: true, state: null })
    }
  }, [location.pathname, location.state, navigate])

  let state: ChallanDetailState
  if (id === null) {
    state = {
      status: 'error',
      message: 'The challan address is not valid.',
      canRetry: false
    }
  } else if (result.isPending) {
    state = { status: 'loading' }
  } else if (result.isError) {
    const error = getChallanRequestError(result.error)
    state = {
      status: 'error',
      message: error.message,
      canRetry: error.code !== 'NOT_FOUND'
    }
  } else {
    state = { status: 'ready', challan: result.data }
  }

  return (
    <ChallanDetailView
      state={state}
      notice={notice}
      onBack={() => void navigate('/challan')}
      onEdit={(challanId) => void navigate(`/challan/${challanId}/edit`)}
      onRetry={() => void result.refetch()}
      onDelete={async (challanId) => {
        await deleteChallan.mutateAsync(challanId)
        void navigate('/challan', {
          replace: true,
          state: { notice: 'Challan deleted.' }
        })
      }}
    />
  )
}

export { ChallanDetailPage }
