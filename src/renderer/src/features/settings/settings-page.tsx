import { useState } from 'react'
import type { ThemePreference } from '@shared/settings'
import { getSettingsRequestError } from './settings-api'
import { SettingsView, type SettingsViewState } from './settings-view'
import { useSettings, useUpdateSettings } from './settings-queries'

/** Route container: loads settings and persists each appearance choice. */
function SettingsPage() {
  const settingsQuery = useSettings()
  const updateSettings = useUpdateSettings()
  const [saveError, setSaveError] = useState<string | null>(null)

  let state: SettingsViewState
  if (settingsQuery.isPending) {
    state = { status: 'loading' }
  } else if (settingsQuery.isError) {
    state = {
      status: 'error',
      message: getSettingsRequestError(settingsQuery.error).message
    }
  } else {
    state = { status: 'ready', settings: settingsQuery.data }
  }

  const changeTheme = (theme: ThemePreference): void => {
    if (settingsQuery.data?.theme === theme || updateSettings.isPending) {
      return
    }
    setSaveError(null)
    updateSettings.mutate(
      { theme },
      {
        onError: (error) => setSaveError(getSettingsRequestError(error).message)
      }
    )
  }

  return (
    <SettingsView
      state={state}
      isSaving={updateSettings.isPending}
      saveError={saveError}
      onThemeChange={changeTheme}
      onRetry={() => void settingsQuery.refetch()}
    />
  )
}

export { SettingsPage }
