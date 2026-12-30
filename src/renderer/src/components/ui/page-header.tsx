import type { ReactNode } from 'react'
import { ArrowLeft } from 'lucide-react'
import { cn } from '@renderer/lib/utils'
import { Button } from './button'

export type PageHeaderBack = {
  /** Accessible name for the back control, e.g. "Back to companies". */
  label: string
  onClick: () => void
}

export type PageHeaderProps = {
  /** Page title. Leave undefined while `loading` shows the title placeholder. */
  title?: ReactNode
  loading?: boolean
  /** Optional one-line context; omit it when the form already says the same thing. */
  description?: ReactNode
  /** Page-level actions aligned with the title row. */
  actions?: ReactNode
  back: PageHeaderBack
  className?: string | undefined
}

/**
 * Page identity for form and record routes: a bordered back control beside the
 * page title, optional context line, and a hairline rule that separates the
 * header from the page body.
 */
function PageHeader({
  title,
  loading = false,
  description,
  actions,
  back,
  className
}: PageHeaderProps) {
  return (
    <header data-slot="page-header" className={cn('flex flex-col', className)}>
      <div className="flex items-start gap-3">
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label={back.label}
          onClick={back.onClick}
          className="size-9 shrink-0 px-0 active:bg-secondary/80"
        >
          <ArrowLeft aria-hidden="true" />
        </Button>

        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <div className="flex min-h-9 flex-wrap items-center justify-between gap-x-4 gap-y-2">
            {loading ? (
              <div
                aria-hidden="true"
                className="h-8 w-56 max-w-full animate-pulse rounded-md bg-secondary/70 motion-reduce:animate-none"
              />
            ) : (
              title !== undefined &&
              title !== null && (
                <h1 className="min-w-0 text-2xl leading-8 font-semibold tracking-[-0.02em] break-words text-foreground">
                  {title}
                </h1>
              )
            )}
            {actions && <div className="ml-auto flex shrink-0 items-center gap-2">{actions}</div>}
          </div>
          {description && <p className="max-w-[60ch] text-sm leading-5 text-body">{description}</p>}
        </div>
      </div>

      <div aria-hidden="true" className="mt-5 h-px w-full bg-hairline-soft" />
    </header>
  )
}

export { PageHeader }
