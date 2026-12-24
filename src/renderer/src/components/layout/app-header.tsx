import type { ReactNode } from 'react'
import { BrandMark } from '@renderer/components/layout/brand-mark'
import { cn } from '@renderer/lib/utils'

export type AppHeaderProps = {
  /** Product name shown next to the logo. */
  name?: string
  /** Logo slot. Defaults to the temporary brand mark until the real logo lands. */
  logo?: ReactNode
  /** Slot before the logo, e.g. the sidebar trigger on compact windows. */
  leading?: ReactNode
  className?: string
}

/**
 * Application header: logo and product name, nothing else. It is deliberately
 * thin so the shell can decide whether it spans the window or the content area.
 */
function AppHeader({ name = 'Orderbox', logo, leading, className }: AppHeaderProps) {
  return (
    <header
      data-slot="app-header"
      className={cn(
        'flex h-14 w-full shrink-0 items-center gap-2.5 border-b border-hairline-soft bg-card px-4 text-foreground',
        className
      )}
    >
      {leading}
      {logo ?? <BrandMark />}
      <span className="min-w-0 truncate text-[13px] font-semibold tracking-[0.02em]">{name}</span>
    </header>
  )
}

export { AppHeader }
