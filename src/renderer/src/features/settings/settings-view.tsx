import { RefreshCw } from 'lucide-react'
import type { AppSettings, ThemePreference } from '@shared/settings'
import { Button } from '@renderer/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@renderer/components/ui/card'
import { cn } from '@renderer/lib/utils'
import { ThemeChoiceGroup } from './theme-choice-group'

export type SettingsViewState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; settings: AppSettings }

export type SettingsViewProps = {
  state: SettingsViewState
  isSaving?: boolean
  saveError?: string | null
  onThemeChange: (theme: ThemePreference) => void
  onRetry: () => void
  className?: string
}

function AppearanceCardHeader() {
  return (
    <CardHeader className="border-b border-hairline-soft py-5">
      <CardTitle className="text-base">Appearance</CardTitle>
      <p className="text-[13px] text-muted-foreground">
        Choose how Orderbox looks on this computer.
      </p>
    </CardHeader>
  )
}

function LoadingCard() {
  return (
    <Card className="gap-0 py-0" aria-busy="true">
      <AppearanceCardHeader />
      <CardContent className="flex flex-col gap-2 py-5">
        <span role="status" className="sr-only">
          Loading settings…
        </span>
        <div
          aria-hidden="true"
          className="h-4 w-14 animate-pulse rounded bg-secondary motion-reduce:animate-none"
        />
        <div aria-hidden="true" className="grid gap-2 sm:grid-cols-3">
          {[0, 1, 2].map((slot) => (
            <div
              key={slot}
              className="h-[104px] animate-pulse rounded-md bg-secondary/60 motion-reduce:animate-none"
            />
          ))}
        </div>
      </CardContent>
    </Card>
  )
}

function LoadErrorCard({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <Card className="gap-0 py-0">
      <AppearanceCardHeader />
      <CardContent className="flex flex-col items-start gap-3 py-5">
        <p role="alert" className="text-sm text-body">
          {message}
        </p>
        <Button type="button" variant="outline" size="sm" onClick={onRetry}>
          <RefreshCw aria-hidden="true" />
          Try again
        </Button>
      </CardContent>
    </Card>
  )
}

function ReadyCard({
  settings,
  isSaving,
  saveError,
  onThemeChange
}: {
  settings: AppSettings
  isSaving: boolean
  saveError: string | null
  onThemeChange: (theme: ThemePreference) => void
}) {
  return (
    <Card className="gap-0 py-0">
      <AppearanceCardHeader />
      <CardContent className="flex flex-col gap-4 py-5">
        <ThemeChoiceGroup value={settings.theme} onChange={onThemeChange} disabled={isSaving} />
        {saveError ? (
          <p role="alert" className="text-[13px] text-destructive">
            {saveError}
          </p>
        ) : (
          <p role="status" aria-live="polite" className="text-[12.5px] text-muted-foreground">
            {isSaving ? 'Saving…' : 'Changes apply immediately.'}
          </p>
        )}
      </CardContent>
    </Card>
  )
}

/** Presentational settings page; the route container owns queries and saving. */
function SettingsView({
  state,
  isSaving = false,
  saveError = null,
  onThemeChange,
  onRetry,
  className
}: SettingsViewProps) {
  return (
    <div
      className={cn(
        'mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-5 md:px-8 md:py-8',
        className
      )}
    >
      <header className="flex flex-col gap-1">
        <h1 className="text-xl font-semibold tracking-tight">Settings</h1>
        <p className="text-sm text-muted-foreground">
          Preferences for how Orderbox looks on this computer.
        </p>
      </header>

      {state.status === 'loading' && <LoadingCard />}
      {state.status === 'error' && <LoadErrorCard message={state.message} onRetry={onRetry} />}
      {state.status === 'ready' && (
        <ReadyCard
          settings={state.settings}
          isSaving={isSaving}
          saveError={saveError}
          onThemeChange={onThemeChange}
        />
      )}
    </div>
  )
}

export { SettingsView }
