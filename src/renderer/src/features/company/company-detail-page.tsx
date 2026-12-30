import { useEffect, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router'
import { getCompanyRequestError } from './company-api'
import { CompanyDetailView, type CompanyDetailState } from './company-detail-view'
import { useCompany, useDeleteCompany } from './company-queries'
import { noticeFromLocationState, parseCompanyIdParam } from './company-route'

/** Route container: loads one company and performs the deletion workflow. */
function CompanyDetailPage() {
  const params = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const id = parseCompanyIdParam(params['companyId'])
  const result = useCompany(id ?? 0, id !== null)
  const deleteCompany = useDeleteCompany()
  const [notice] = useState<string | undefined>(() => noticeFromLocationState(location.state))

  useEffect(() => {
    if (location.state) {
      void navigate(location.pathname, { replace: true, state: null })
    }
  }, [location.pathname, location.state, navigate])

  let state: CompanyDetailState
  if (id === null) {
    state = { status: 'error', message: 'The company address is not valid.', canRetry: false }
  } else if (result.isPending) {
    state = { status: 'loading' }
  } else if (result.isError) {
    const error = getCompanyRequestError(result.error)
    state = {
      status: 'error',
      message: error.message,
      canRetry: error.code !== 'NOT_FOUND'
    }
  } else {
    state = { status: 'ready', company: result.data }
  }

  return (
    <CompanyDetailView
      state={state}
      notice={notice}
      onBack={() => void navigate('/company')}
      onEdit={(companyId) => void navigate(`/company/${companyId}/edit`)}
      onRetry={() => void result.refetch()}
      onDelete={async (companyId) => {
        await deleteCompany.mutateAsync(companyId)
        void navigate('/company', { replace: true, state: { notice: 'Company deleted.' } })
      }}
    />
  )
}

export { CompanyDetailPage }
