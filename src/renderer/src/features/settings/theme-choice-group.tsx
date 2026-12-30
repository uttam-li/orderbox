import { useId } from 'react'
import { Monitor, Moon, Sun, type LucideIcon } from 'lucide-react'
import type { ThemePreference } from '@shared/settings'
import { cn } from '@renderer/lib/utils'

type ThemeOption = {
  value: ThemePreference
  label: string
  description: string
  icon: LucideIcon
}

const THEME_OPTIONS: readonly ThemeOption[] = [
  {
    value: 'light',
    label: 'Light',
    description: 'Always use the light appearance.',
    icon: Sun
  },
  {
    value: 'dark',
    label: 'Dark',
    description: 'Always use the dark appearance.',
    icon: Moon
  },
  {
    value: 'system',
    label: 'System',
    description: 'Match your device appearance.',
    icon: Monitor
  }
]

export type ThemeChoiceGroupProps = {
  value: ThemePreference
  onChange: (theme: ThemePreference) => void
  disabled?: boolean
}

/**
 * Controlled, native radio group for the appearance preference. Native radios
 * keep arrow-key navigation and checked semantics without a form library;
 * explicit labelling keeps each option's accessible name short and stable.
 */
function ThemeChoiceGroup({ value, onChange, disabled = false }: ThemeChoiceGroupProps) {
  const groupName = useId()

  return (
    <fieldset
      data-slot="theme-choice-group"
      className="flex min-w-0 flex-col gap-1.5"
      disabled={disabled}
    >
      <legend className="text-[13px] font-medium text-body">Theme</legend>
      <div className="grid gap-2 sm:grid-cols-3">
        {THEME_OPTIONS.map((option) => {
          const selected = option.value === value
          const Icon = option.icon
          const labelId = `${groupName}-${option.value}-label`
          const descriptionId = `${groupName}-${option.value}-description`

          return (
            <label
              key={option.value}
              className={cn(
                'relative flex min-w-0 flex-col gap-3 rounded-md border p-3 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-foreground/25',
                disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer',
                selected
                  ? 'border-foreground/35 bg-secondary text-foreground'
                  : 'border-border bg-card text-body hover:bg-secondary/50 hover:text-foreground'
              )}
            >
              <input
                type="radio"
                name={groupName}
                value={option.value}
                checked={selected}
                aria-labelledby={labelId}
                aria-describedby={descriptionId}
                onChange={() => onChange(option.value)}
                className="sr-only"
              />
              <span className="flex items-center justify-between gap-3">
                <span
                  aria-hidden="true"
                  className={cn(
                    'grid size-8 shrink-0 place-items-center rounded-md border',
                    selected
                      ? 'border-foreground/20 bg-card text-foreground'
                      : 'border-border bg-background text-muted-foreground'
                  )}
                >
                  <Icon className="size-4" strokeWidth={1.75} />
                </span>
                <span
                  aria-hidden="true"
                  className={cn(
                    'grid size-4 shrink-0 place-items-center rounded-full border',
                    selected ? 'border-foreground' : 'border-muted-foreground'
                  )}
                >
                  {selected && <span className="size-2 rounded-full bg-foreground" />}
                </span>
              </span>
              <span className="flex min-w-0 flex-col gap-0.5">
                <span id={labelId} className="text-[13.5px] font-medium">
                  {option.label}
                </span>
                <span id={descriptionId} className="text-[12px] leading-snug text-muted-foreground">
                  {option.description}
                </span>
              </span>
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}

export { ThemeChoiceGroup }
