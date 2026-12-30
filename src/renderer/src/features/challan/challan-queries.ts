import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type {
  ChallanDetail,
  ChallanListPage,
  ChallanListQuery,
  CreateChallanInput,
  UpdateChallanInput
} from '@shared/challan'
import { companyKeys } from '../company/company-queries'
import { challanApi } from './challan-api'

export const challanKeys = {
  all: ['challans'] as const,
  lists: () => [...challanKeys.all, 'list'] as const,
  list: (query: ChallanListQuery) => [...challanKeys.lists(), query] as const,
  details: () => [...challanKeys.all, 'detail'] as const,
  detail: (id: number) => [...challanKeys.details(), id] as const
}

export function useChallanList(query: ChallanListQuery) {
  return useQuery<ChallanListPage>({
    queryKey: challanKeys.list(query),
    queryFn: () => challanApi.list(query),
    placeholderData: (previous) => previous,
    retry: false
  })
}

export function useChallan(id: number, enabled = true) {
  return useQuery<ChallanDetail>({
    queryKey: challanKeys.detail(id),
    queryFn: () => challanApi.get(id),
    enabled: enabled && id > 0,
    retry: false
  })
}

/** Company capabilities depend on the challans that reference them. */
function invalidateCompanyCapabilities(queryClient: ReturnType<typeof useQueryClient>): void {
  void queryClient.invalidateQueries({ queryKey: companyKeys.details() })
}

export function useCreateChallan() {
  const queryClient = useQueryClient()
  return useMutation<ChallanDetail, Error, CreateChallanInput>({
    mutationFn: (input) => challanApi.create(input),
    onSuccess: (challan) => {
      queryClient.setQueryData(challanKeys.detail(challan.id), challan)
      void queryClient.invalidateQueries({ queryKey: challanKeys.lists() })
      invalidateCompanyCapabilities(queryClient)
    }
  })
}

export function useUpdateChallan() {
  const queryClient = useQueryClient()
  return useMutation<ChallanDetail, Error, UpdateChallanInput>({
    mutationFn: (input) => challanApi.update(input),
    onSuccess: (challan) => {
      queryClient.setQueryData(challanKeys.detail(challan.id), challan)
      void queryClient.invalidateQueries({ queryKey: challanKeys.lists() })
      invalidateCompanyCapabilities(queryClient)
    }
  })
}

export function useDeleteChallan() {
  const queryClient = useQueryClient()
  return useMutation<{ id: number }, Error, number>({
    mutationFn: (id) => challanApi.delete(id),
    onSuccess: ({ id }) => {
      queryClient.removeQueries({ queryKey: challanKeys.detail(id) })
      void queryClient.invalidateQueries({ queryKey: challanKeys.lists() })
      invalidateCompanyCapabilities(queryClient)
    }
  })
}
