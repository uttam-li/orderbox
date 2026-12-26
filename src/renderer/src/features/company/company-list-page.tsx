import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import type { CompanyListQuery } from '@shared/company'
import { getCompanyRequestError } from './company-api'
import { CompanyListView, type CompanyListState } from './company-list-view'
import { useCompanyList } from './company-queries'

const PAGE_SIZE = 25

function noticeFromState(state: unknown): string | undefined {
  if (typeof state !== 'object' || state === null || !('notice' in state)) {
    return undefined
  }
  return typeof state.notice === 'string' ? state.notice : undefined
}

/** Route container: owns paging/search state, server data and navigation. */
function CompanyListPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const [notice] = useState<string | undefined>(() => noticeFromState(location.state))
  const [search, setSearch] = useState('')
  const [offset, setOffset] = useState(0)

  useEffect(() => {
    if (location.state) {
      void navigate(location.pathname, { replace: true, state: null })
    }
  }, [location.pathname, location.state, navigate])

  const query: CompanyListQuery = {
    limit: PAGE_SIZE,
    offset,
    ...(search === '' ? {} : { search })
  }
  const result = useCompanyList(query)

  let state: CompanyListState
  if (result.isPending) {
    state = { status: 'loading' }
  } else if (result.isError) {
    state = { status: 'error', message: getCompanyRequestError(result.error).message }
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
    <CompanyListView
      state={state}
      initialSearch={search}
      notice={notice}
      isFetching={result.isFetching}
      onSearch={(nextSearch) => {
        setSearch(nextSearch)
        setOffset(0)
      }}
      onRetry={() => void result.refetch()}
      onAdd={() => void navigate('/company/new')}
      onOpen={(id) => void navigate(`/company/${id}`)}
      onPrevious={() => setOffset((current) => Math.max(0, current - PAGE_SIZE))}
      onNext={() => setOffset((current) => current + PAGE_SIZE)}
    />
  )
}

export { CompanyListPage }
