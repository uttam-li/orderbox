import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { AppSettings, UpdateSettingsInput } from '@shared/settings'
import { settingsApi } from './settings-api'
import { applyRendererColorScheme } from './theme-color-scheme'

export const settingsKeys = {
  all: ['settings'] as const,
  detail: () => [...settingsKeys.all, 'detail'] as const
}

export function useSettings() {
  return useQuery<AppSettings>({
    queryKey: settingsKeys.detail(),
    queryFn: () => settingsApi.get(),
    staleTime: Infinity,
    retry: false
  })
}

export function useUpdateSettings() {
  const queryClient = useQueryClient()
  return useMutation<AppSettings, Error, UpdateSettingsInput>({
    mutationFn: (input) => settingsApi.update(input),
    onSuccess: (settings) => {
      // Main has persisted the preference; apply it in the renderer and make
      // the saved result the new source of truth for the selector.
      applyRendererColorScheme(settings.theme)
      queryClient.setQueryData(settingsKeys.detail(), settings)
    }
  })
}
