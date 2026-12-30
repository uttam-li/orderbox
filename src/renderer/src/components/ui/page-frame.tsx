import type { ReactNode } from 'react'
import { cn } from '@renderer/lib/utils'

export type PageFrameWidth = 'form' | 'record'

const WIDTHS: Record<PageFrameWidth, string> = {
  form: 'max-w-2xl',
  record: 'max-w-3xl'
}

export type PageFrameProps = {
  /** Content measure: forms are narrower than record pages. */
  width?: PageFrameWidth
  children: ReactNode
  className?: string | undefined
}

/**
 * Shared gutters and content measure for form and record routes, so every page
 * starts on the same left edge and keeps the same vertical rhythm.
 */
function PageFrame({ width = 'form', children, className }: PageFrameProps) {
  return (
    <div
      data-slot="page-frame"
      className={cn(
        'mx-auto flex w-full flex-col gap-6 px-4 pt-5 pb-10 md:px-8 md:pt-8',
        WIDTHS[width],
        className
      )}
    >
      {children}
    </div>
  )
}

export { PageFrame }
