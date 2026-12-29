import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import type { CreditListQuery } from '@shared/credit'
import { useCompanyOptions } from '../company/company-queries'
import { getCreditRequestError } from './credit-api'
import { CreditListView, type CreditListState } from './credit-list-view'
import { useCreditList } from './credit-queries'
import { noticeFromLocationState } from './credit-route'

const PAGE_SIZE = 25

/** Route container: owns paging/filter state, server data and navigation. */
function CreditListPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const [notice] = useState<string | undefined>(() => noticeFromLocationState(location.state))
  const [search, setSearch] = useState('')
  const [companyId, setCompanyId] = useState<number | null>(null)
  const [offset, setOffset] = useState(0)

  useEffect(() => {
    if (location.state) {
      void navigate(location.pathname, { replace: true, state: null })
    }
  }, [location.pathname, location.state, navigate])

  const companiesQuery = useCompanyOptions()
  const query: CreditListQuery = {
    limit: PAGE_SIZE,
    offset,
    ...(search === '' ? {} : { search }),
    ...(companyId === null ? {} : { companyId })
  }
  const result = useCreditList(query)

  let state: CreditListState
  if (result.isPending) {
    state = { status: 'loading' }
  } else if (result.isError) {
    state = { status: 'error', message: getCreditRequestError(result.error).message }
  } else {
    state = {
      status: 'ready',
      items: result.data.items,
      total: result.data.total,
      limit: result.data.limit,
      offset: result.data.offset
    }
  }

  return (
    <CreditListView
      state={state}
      companies={companiesQuery.data ?? []}
      initialSearch={search}
      companyId={companyId}
      notice={notice}
      isFetching={result.isFetching}
      onSearch={(nextSearch) => {
        setSearch(nextSearch)
        setOffset(0)
      }}
      onCompanyChange={(nextCompanyId) => {
        setCompanyId(nextCompanyId)
        setOffset(0)
      }}
      onRetry={() => void result.refetch()}
      onAdd={() => void navigate('/credit/new')}
      onOpen={(id) => void navigate(`/credit/${id}`)}
      onPrevious={() => setOffset((current) => Math.max(0, current - PAGE_SIZE))}
      onNext={() => setOffset((current) => current + PAGE_SIZE)}
    />
  )
}

export { CreditListPage }
