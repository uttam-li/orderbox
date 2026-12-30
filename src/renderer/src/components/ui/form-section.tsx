import type { ReactNode } from 'react'

export type FormSectionProps = {
  title: string
  description?: string | undefined
  children: ReactNode
}

/**
 * Bordered form section whose title sits on the border as a small uppercase
 * legend. Keeps related fields grouped and visually scannable.
 */
function FormSection({ title, description, children }: FormSectionProps) {
  return (
    <fieldset className="flex min-w-0 flex-col gap-4 rounded-md border border-border px-4 pt-3 pb-4">
      <legend className="px-1.5 text-[11px] font-semibold tracking-[0.08em] text-foreground uppercase">
        {title}
      </legend>
      {description && <p className="-mt-2 text-[12px] text-muted-foreground">{description}</p>}
      {children}
    </fieldset>
  )
}

export { FormSection }
