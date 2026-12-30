import type { UseFormRegisterReturn } from 'react-hook-form'
import { cn } from '@renderer/lib/utils'

export type RadioCardOption = {
  value: string
  label: string
  description?: string
}

export type RadioCardGroupProps = {
  legend: string
  options: RadioCardOption[]
  selectedValue: string
  inputProps: UseFormRegisterReturn
  layout?: 'cards' | 'segments'
  size?: 'default' | 'compact'
  required?: boolean
  disabled?: boolean
}

/**
 * Radio group rendered as option cards (`cards`, with descriptions) or compact
 * equal segments (`segments`).
 *
 * The label is `relative` on purpose: the native radio is `sr-only`
 * (absolutely positioned), so without a positioning context on the label it
 * anchors to a distant ancestor and focusing it on click makes the browser
 * scroll the page to that ancestor. Keep `relative` here.
 */
function RadioCardGroup({
  legend,
  options,
  selectedValue,
  inputProps,
  layout = 'cards',
  size = 'default',
  required = false,
  disabled = false
}: RadioCardGroupProps) {
  return (
    <fieldset className="flex min-w-0 flex-col gap-1.5">
      <legend className="text-[13px] font-medium text-body">
        {legend}
        {required && (
          <span aria-hidden="true" className="ml-1 text-destructive">
            *
          </span>
        )}
      </legend>
      <div
        className={cn(layout === 'cards' ? 'grid gap-2 sm:grid-cols-2' : 'grid gap-2')}
        style={
          layout === 'segments'
            ? { gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }
            : undefined
        }
      >
        {options.map((option) => {
          const isSelected = selectedValue === option.value
          return (
            <label
              key={option.value}
              className={cn(
                'relative flex transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-foreground/25',
                disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer',
                layout === 'segments'
                  ? cn(
                      'items-center justify-center rounded-md border text-[13px] font-medium',
                      size === 'compact' ? 'h-8' : 'h-10'
                    )
                  : 'flex-col gap-0.5 rounded-md border px-3 py-2',
                isSelected
                  ? 'border-foreground/30 bg-secondary text-foreground'
                  : 'border-border bg-card text-body hover:bg-secondary/50 hover:text-foreground'
              )}
            >
              {layout === 'cards' ? (
                <>
                  <span className="flex items-center gap-2 text-[13px] font-medium">
                    <span
                      aria-hidden="true"
                      className={cn(
                        'grid size-3.5 shrink-0 place-items-center rounded-full border',
                        isSelected ? 'border-foreground' : 'border-muted-foreground'
                      )}
                    >
                      {isSelected && <span className="size-1.5 rounded-full bg-foreground" />}
                    </span>
                    {option.label}
                  </span>
                  {option.description && (
                    <span className="pl-[22px] text-[12px] text-muted-foreground">
                      {option.description}
                    </span>
                  )}
                </>
              ) : (
                option.label
              )}
              <input
                type="radio"
                value={option.value}
                className="sr-only"
                {...inputProps}
                disabled={disabled || inputProps.disabled === true}
              />
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}

export { RadioCardGroup }
