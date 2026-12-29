import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type {
  BoxModelDetail,
  BoxModelListPage,
  BoxModelListQuery,
  BoxModelOption,
  CreateBoxModelInput,
  UpdateBoxModelInput
} from '@shared/box-model'
import { companyKeys } from '../company/company-queries'
import { boxModelApi } from './box-model-api'

export const boxModelKeys = {
  all: ['box-models'] as const,
  lists: () => [...boxModelKeys.all, 'list'] as const,
  list: (query: BoxModelListQuery) => [...boxModelKeys.lists(), query] as const,
  options: () => [...boxModelKeys.all, 'options'] as const,
  details: () => [...boxModelKeys.all, 'detail'] as const,
  detail: (id: number) => [...boxModelKeys.details(), id] as const
}

export function useBoxModelList(query: BoxModelListQuery) {
  return useQuery<BoxModelListPage>({
    queryKey: boxModelKeys.list(query),
    queryFn: () => boxModelApi.list(query),
    placeholderData: (previous) => previous,
    retry: false
  })
}

export function useBoxModelOptions(enabled = true) {
  return useQuery<BoxModelOption[]>({
    queryKey: boxModelKeys.options(),
    queryFn: () => boxModelApi.options(),
    enabled,
    retry: false
  })
}

export function useBoxModel(id: number, enabled = true) {
  return useQuery<BoxModelDetail>({
    queryKey: boxModelKeys.detail(id),
    queryFn: () => boxModelApi.get(id),
    enabled: enabled && id > 0,
    retry: false
  })
}

export function useCreateBoxModel() {
  const queryClient = useQueryClient()
  return useMutation<BoxModelDetail, Error, CreateBoxModelInput>({
    mutationFn: (input) => boxModelApi.create(input),
    onSuccess: (model) => {
      queryClient.setQueryData(boxModelKeys.detail(model.id), model)
      void queryClient.invalidateQueries({ queryKey: boxModelKeys.lists() })
      void queryClient.invalidateQueries({ queryKey: boxModelKeys.options() })
      // A company with models can no longer be deleted.
      void queryClient.invalidateQueries({ queryKey: companyKeys.details() })
    }
  })
}

export function useUpdateBoxModel() {
  const queryClient = useQueryClient()
  return useMutation<BoxModelDetail, Error, UpdateBoxModelInput>({
    mutationFn: (input) => boxModelApi.update(input),
    onSuccess: (model) => {
      queryClient.setQueryData(boxModelKeys.detail(model.id), model)
      void queryClient.invalidateQueries({ queryKey: boxModelKeys.lists() })
      void queryClient.invalidateQueries({ queryKey: boxModelKeys.options() })
    }
  })
}

export function useDeleteBoxModel() {
  const queryClient = useQueryClient()
  return useMutation<{ id: number }, Error, number>({
    mutationFn: (id) => boxModelApi.delete(id),
    onSuccess: ({ id }) => {
      queryClient.removeQueries({ queryKey: boxModelKeys.detail(id) })
      void queryClient.invalidateQueries({ queryKey: boxModelKeys.lists() })
      void queryClient.invalidateQueries({ queryKey: boxModelKeys.options() })
      void queryClient.invalidateQueries({ queryKey: companyKeys.details() })
    }
  })
}
