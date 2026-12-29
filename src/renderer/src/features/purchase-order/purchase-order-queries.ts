import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type {
  CreatePurchaseOrderInput,
  PurchaseOrderDetail,
  PurchaseOrderListPage,
  PurchaseOrderListQuery,
  UpdatePurchaseOrderInput
} from '@shared/purchase-order'
import { boxModelKeys } from '../box-model/box-model-queries'
import { companyKeys } from '../company/company-queries'
import { purchaseOrderApi } from './purchase-order-api'

export const purchaseOrderKeys = {
  all: ['purchase-orders'] as const,
  lists: () => [...purchaseOrderKeys.all, 'list'] as const,
  list: (query: PurchaseOrderListQuery) => [...purchaseOrderKeys.lists(), query] as const,
  details: () => [...purchaseOrderKeys.all, 'detail'] as const,
  detail: (id: number) => [...purchaseOrderKeys.details(), id] as const
}

export function usePurchaseOrderList(query: PurchaseOrderListQuery) {
  return useQuery<PurchaseOrderListPage>({
    queryKey: purchaseOrderKeys.list(query),
    queryFn: () => purchaseOrderApi.list(query),
    placeholderData: (previous) => previous,
    retry: false
  })
}

export function usePurchaseOrder(id: number, enabled = true) {
  return useQuery<PurchaseOrderDetail>({
    queryKey: purchaseOrderKeys.detail(id),
    queryFn: () => purchaseOrderApi.get(id),
    enabled: enabled && id > 0,
    retry: false
  })
}

/** Company and Box Model capabilities depend on the purchase orders that reference them. */
function invalidateUsageCapabilities(queryClient: ReturnType<typeof useQueryClient>): void {
  void queryClient.invalidateQueries({ queryKey: companyKeys.details() })
  void queryClient.invalidateQueries({ queryKey: boxModelKeys.details() })
}

export function useCreatePurchaseOrder() {
  const queryClient = useQueryClient()
  return useMutation<PurchaseOrderDetail, Error, CreatePurchaseOrderInput>({
    mutationFn: (input) => purchaseOrderApi.create(input),
    onSuccess: (purchaseOrder) => {
      queryClient.setQueryData(purchaseOrderKeys.detail(purchaseOrder.id), purchaseOrder)
      void queryClient.invalidateQueries({ queryKey: purchaseOrderKeys.lists() })
      invalidateUsageCapabilities(queryClient)
    }
  })
}

export function useUpdatePurchaseOrder() {
  const queryClient = useQueryClient()
  return useMutation<PurchaseOrderDetail, Error, UpdatePurchaseOrderInput>({
    mutationFn: (input) => purchaseOrderApi.update(input),
    onSuccess: (purchaseOrder) => {
      queryClient.setQueryData(purchaseOrderKeys.detail(purchaseOrder.id), purchaseOrder)
      void queryClient.invalidateQueries({ queryKey: purchaseOrderKeys.lists() })
      invalidateUsageCapabilities(queryClient)
    }
  })
}

export function useDeletePurchaseOrder() {
  const queryClient = useQueryClient()
  return useMutation<{ id: number }, Error, number>({
    mutationFn: (id) => purchaseOrderApi.delete(id),
    onSuccess: ({ id }) => {
      queryClient.removeQueries({ queryKey: purchaseOrderKeys.detail(id) })
      void queryClient.invalidateQueries({ queryKey: purchaseOrderKeys.lists() })
      invalidateUsageCapabilities(queryClient)
    }
  })
}
