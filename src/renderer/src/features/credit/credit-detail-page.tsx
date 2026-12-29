import { useEffect, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router'
import { getCreditRequestError } from './credit-api'
import { CreditDetailView, type CreditDetailState } from './credit-detail-view'
import { useCredit, useDeleteCredit } from './credit-queries'
import { noticeFromLocationState, parseCreditIdParam } from './credit-route'

/** Route container: loads one credit and performs the deletion workflow. */
function CreditDetailPage() {
  const params = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const id = parseCreditIdParam(params['creditId'])
  const result = useCredit(id ?? 0, id !== null)
  const deleteCredit = useDeleteCredit()
  const [notice] = useState<string | undefined>(() => noticeFromLocationState(location.state))

  useEffect(() => {
    if (location.state) {
      void navigate(location.pathname, { replace: true, state: null })
    }
  }, [location.pathname, location.state, navigate])

  let state: CreditDetailState
  if (id === null) {
    state = {
      status: 'error',
      message: 'The credit address is not valid.',
      canRetry: false
    }
  } else if (result.isPending) {
    state = { status: 'loading' }
  } else if (result.isError) {
    const error = getCreditRequestError(result.error)
    state = {
      status: 'error',
      message: error.message,
      canRetry: error.code !== 'NOT_FOUND'
    }
  } else {
    state = { status: 'ready', credit: result.data }
  }

  return (
    <CreditDetailView
      state={state}
      notice={notice}
      onBack={() => void navigate('/credit')}
      onEdit={(creditId) => void navigate(`/credit/${creditId}/edit`)}
      onRetry={() => void result.refetch()}
      onDelete={async (creditId) => {
        await deleteCredit.mutateAsync(creditId)
        void navigate('/credit', {
          replace: true,
          state: { notice: 'Credit deleted.' }
        })
      }}
    />
  )
}

export { CreditDetailPage }
