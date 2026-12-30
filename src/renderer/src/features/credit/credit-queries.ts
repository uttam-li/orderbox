import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type {
  CreateCreditInput,
  CreditDetail,
  CreditListPage,
  CreditListQuery,
  UpdateCreditInput
} from '@shared/credit'
import { companyKeys } from '../company/company-queries'
import { creditApi } from './credit-api'

export const creditKeys = {
  all: ['credits'] as const,
  lists: () => [...creditKeys.all, 'list'] as const,
  list: (query: CreditListQuery) => [...creditKeys.lists(), query] as const,
  details: () => [...creditKeys.all, 'detail'] as const,
  detail: (id: number) => [...creditKeys.details(), id] as const
}

export function useCreditList(query: CreditListQuery) {
  return useQuery<CreditListPage>({
    queryKey: creditKeys.list(query),
    queryFn: () => creditApi.list(query),
    placeholderData: (previous) => previous,
    retry: false
  })
}

export function useCredit(id: number, enabled = true) {
  return useQuery<CreditDetail>({
    queryKey: creditKeys.detail(id),
    queryFn: () => creditApi.get(id),
    enabled: enabled && id > 0,
    retry: false
  })
}

/** Company capabilities and opening-balance locking depend on credits. */
function invalidateCompanyCapabilities(queryClient: ReturnType<typeof useQueryClient>): void {
  void queryClient.invalidateQueries({ queryKey: companyKeys.details() })
}

export function useCreateCredit() {
  const queryClient = useQueryClient()
  return useMutation<CreditDetail, Error, CreateCreditInput>({
    mutationFn: (input) => creditApi.create(input),
    onSuccess: (credit) => {
      queryClient.setQueryData(creditKeys.detail(credit.id), credit)
      void queryClient.invalidateQueries({ queryKey: creditKeys.lists() })
      invalidateCompanyCapabilities(queryClient)
    }
  })
}

export function useUpdateCredit() {
  const queryClient = useQueryClient()
  return useMutation<CreditDetail, Error, UpdateCreditInput>({
    mutationFn: (input) => creditApi.update(input),
    onSuccess: (credit) => {
      queryClient.setQueryData(creditKeys.detail(credit.id), credit)
      void queryClient.invalidateQueries({ queryKey: creditKeys.lists() })
      invalidateCompanyCapabilities(queryClient)
    }
  })
}

export function useDeleteCredit() {
  const queryClient = useQueryClient()
  return useMutation<{ id: number }, Error, number>({
    mutationFn: (id) => creditApi.delete(id),
    onSuccess: ({ id }) => {
      queryClient.removeQueries({ queryKey: creditKeys.detail(id) })
      void queryClient.invalidateQueries({ queryKey: creditKeys.lists() })
      invalidateCompanyCapabilities(queryClient)
    }
  })
}
