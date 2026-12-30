import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import type { PurchaseOrderListQuery } from '@shared/purchase-order'
import { useCompanyOptions } from '../company/company-queries'
import { getPurchaseOrderRequestError } from './purchase-order-api'
import { PurchaseOrderListView, type PurchaseOrderListState } from './purchase-order-list-view'
import { usePurchaseOrderList } from './purchase-order-queries'
import { noticeFromLocationState } from './purchase-order-route'

const PAGE_SIZE = 25

/** Route container: owns paging/filter state, server data and navigation. */
function PurchaseOrderListPage() {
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
  const query: PurchaseOrderListQuery = {
    limit: PAGE_SIZE,
    offset,
    ...(search === '' ? {} : { search }),
    ...(companyId === null ? {} : { companyId })
  }
  const result = usePurchaseOrderList(query)

  let state: PurchaseOrderListState
  if (result.isPending) {
    state = { status: 'loading' }
  } else if (result.isError) {
    state = { status: 'error', message: getPurchaseOrderRequestError(result.error).message }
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
    <PurchaseOrderListView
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
      onAdd={() => void navigate('/purchase-order/new')}
      onOpen={(id) => void navigate(`/purchase-order/${id}`)}
      onPrevious={() => setOffset((current) => Math.max(0, current - PAGE_SIZE))}
      onNext={() => setOffset((current) => current + PAGE_SIZE)}
    />
  )
}

export { PurchaseOrderListPage }
