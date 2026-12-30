import { Package } from 'lucide-react'
import { cn } from '@renderer/lib/utils'

/**
 * Temporary logo placeholder. The real Orderbox logo replaces the contents of
 * this component, which is why the header and sidebar only ever render the mark
 * through here.
 */
function BrandMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      data-slot="brand-mark"
      className={cn(
        'grid size-7 shrink-0 place-items-center rounded-md bg-foreground text-background',
        className
      )}
    >
      <Package className="size-4" strokeWidth={1.75} />
    </span>
  )
}

export { BrandMark }
