import type { ReactNode } from 'react'

export type FieldProps = {
  label: string
  htmlFor: string
  hint?: string | undefined
  error?: string | undefined
  required?: boolean | undefined
  children: ReactNode
}

/**
 * Labelled form field with hint and error slots. The error paragraph carries
 * the id that controls reference through `aria-describedby`.
 */
function Field({ label, htmlFor, hint, error, required = false, children }: FieldProps) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <div className="flex items-baseline gap-1">
        <label htmlFor={htmlFor} className="text-[13px] font-medium text-foreground">
          {label}
        </label>
        {required && (
          <span aria-hidden="true" className="text-destructive">
            *
          </span>
        )}
        {hint && <span className="ml-auto text-[12px] text-muted-foreground">{hint}</span>}
      </div>
      {children}
      {error && (
        <p id={`${htmlFor}-error`} className="text-[12.5px] text-destructive">
          {error}
        </p>
      )}
    </div>
  )
}

export { Field }
