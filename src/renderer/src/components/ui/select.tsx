import type * as React from 'react'
import { ChevronDown } from 'lucide-react'
import { cn } from '@renderer/lib/utils'

function Select({ className, children, ...props }: React.ComponentProps<'select'>) {
  return (
    <div className="relative w-full">
      <select
        data-slot="select"
        className={cn(
          'h-10 w-full min-w-0 appearance-none rounded-md border border-border bg-card px-3 py-1 pr-9 text-sm text-foreground transition-[color,box-shadow,border-color] outline-none placeholder:text-muted-foreground hover:border-muted-foreground/50 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50',
          'focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/40',
          'aria-invalid:border-destructive aria-invalid:ring-destructive/20',
          className
        )}
        {...props}
      >
        {children}
      </select>
      <ChevronDown
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground"
      />
    </div>
  )
}

export { Select }
