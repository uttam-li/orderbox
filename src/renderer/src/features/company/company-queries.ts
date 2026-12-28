import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type {
  CompanyDetail,
  CompanyListPage,
  CompanyListQuery,
  CompanyOption,
  CreateCompanyInput,
  UpdateCompanyInput
} from '@shared/company'
import { companyApi } from './company-api'

export const companyKeys = {
  all: ['companies'] as const,
  lists: () => [...companyKeys.all, 'list'] as const,
  list: (query: CompanyListQuery) => [...companyKeys.lists(), query] as const,
  options: () => [...companyKeys.all, 'options'] as const,
  details: () => [...companyKeys.all, 'detail'] as const,
  detail: (id: number) => [...companyKeys.details(), id] as const
}

export function useCompanyList(query: CompanyListQuery) {
  return useQuery<CompanyListPage>({
    queryKey: companyKeys.list(query),
    queryFn: () => companyApi.list(query),
    placeholderData: (previous) => previous,
    retry: false
  })
}

export function useCompanyOptions(enabled = true) {
  return useQuery<CompanyOption[]>({
    queryKey: companyKeys.options(),
    queryFn: () => companyApi.options(),
    enabled,
    retry: false
  })
}

export function useCompany(id: number, enabled = true) {
  return useQuery<CompanyDetail>({
    queryKey: companyKeys.detail(id),
    queryFn: () => companyApi.get(id),
    enabled: enabled && id > 0,
    retry: false
  })
}

export function useCreateCompany() {
  const queryClient = useQueryClient()
  return useMutation<CompanyDetail, Error, CreateCompanyInput>({
    mutationFn: (input) => companyApi.create(input),
    onSuccess: (company) => {
      queryClient.setQueryData(companyKeys.detail(company.id), company)
      void queryClient.invalidateQueries({ queryKey: companyKeys.lists() })
      void queryClient.invalidateQueries({ queryKey: companyKeys.options() })
    }
  })
}

export function useUpdateCompany() {
  const queryClient = useQueryClient()
  return useMutation<CompanyDetail, Error, UpdateCompanyInput>({
    mutationFn: (input) => companyApi.update(input),
    onSuccess: (company) => {
      queryClient.setQueryData(companyKeys.detail(company.id), company)
      void queryClient.invalidateQueries({ queryKey: companyKeys.lists() })
      void queryClient.invalidateQueries({ queryKey: companyKeys.options() })
    }
  })
}

export function useDeleteCompany() {
  const queryClient = useQueryClient()
  return useMutation<{ id: number }, Error, number>({
    mutationFn: (id) => companyApi.delete(id),
    onSuccess: ({ id }) => {
      queryClient.removeQueries({ queryKey: companyKeys.detail(id) })
      void queryClient.invalidateQueries({ queryKey: companyKeys.lists() })
      void queryClient.invalidateQueries({ queryKey: companyKeys.options() })
    }
  })
}
