import { useEffect, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router'
import { getBoxModelRequestError } from './box-model-api'
import { BoxModelDetailView, type BoxModelDetailState } from './box-model-detail-view'
import { useBoxModel, useDeleteBoxModel } from './box-model-queries'
import { noticeFromLocationState, parseBoxModelIdParam } from './box-model-route'

/** Route container: loads one box model and performs the deletion workflow. */
function BoxModelDetailPage() {
  const params = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const id = parseBoxModelIdParam(params['boxModelId'])
  const result = useBoxModel(id ?? 0, id !== null)
  const deleteBoxModel = useDeleteBoxModel()
  const [notice] = useState<string | undefined>(() => noticeFromLocationState(location.state))

  useEffect(() => {
    if (location.state) {
      void navigate(location.pathname, { replace: true, state: null })
    }
  }, [location.pathname, location.state, navigate])

  let state: BoxModelDetailState
  if (id === null) {
    state = { status: 'error', message: 'The box model address is not valid.', canRetry: false }
  } else if (result.isPending) {
    state = { status: 'loading' }
  } else if (result.isError) {
    const error = getBoxModelRequestError(result.error)
    state = {
      status: 'error',
      message: error.message,
      canRetry: error.code !== 'NOT_FOUND'
    }
  } else {
    state = { status: 'ready', model: result.data }
  }

  return (
    <BoxModelDetailView
      state={state}
      notice={notice}
      onBack={() => void navigate('/box-model')}
      onEdit={(modelId) => void navigate(`/box-model/${modelId}/edit`)}
      onRetry={() => void result.refetch()}
      onDelete={async (modelId) => {
        await deleteBoxModel.mutateAsync(modelId)
        void navigate('/box-model', { replace: true, state: { notice: 'Box model deleted.' } })
      }}
    />
  )
}

export { BoxModelDetailPage }
