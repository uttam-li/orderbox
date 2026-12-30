import type * as React from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { DayPicker } from 'react-day-picker'
import { cn } from '@renderer/lib/utils'

const calendarClassNames: React.ComponentProps<typeof DayPicker>['classNames'] = {
  months: 'relative flex flex-col gap-4',
  month: 'relative flex w-full flex-col gap-3',
  month_caption: 'flex h-8 items-center justify-center',
  caption_label: 'text-[13px] font-semibold text-foreground',
  button_previous:
    'absolute top-0 left-0 z-10 inline-flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors outline-none hover:bg-secondary hover:text-foreground focus-visible:ring-2 focus-visible:ring-foreground/25 aria-disabled:pointer-events-none aria-disabled:opacity-40',
  button_next:
    'absolute top-0 right-0 z-10 inline-flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors outline-none hover:bg-secondary hover:text-foreground focus-visible:ring-2 focus-visible:ring-foreground/25 aria-disabled:pointer-events-none aria-disabled:opacity-40',
  month_grid: 'w-full border-collapse',
  weekdays: 'flex',
  weekday: 'w-8 pb-1 text-[11px] font-medium text-muted-foreground',
  week: 'flex w-full',
  day: 'size-8 p-0 text-center',
  day_button:
    'size-8 rounded-md text-[13px] font-medium text-body transition-colors outline-none hover:bg-secondary hover:text-foreground focus-visible:ring-2 focus-visible:ring-foreground/25',
  selected:
    '[&>button]:bg-foreground [&>button]:text-background [&>button:hover]:bg-foreground [&>button:hover]:text-background',
  today: '[&>button]:font-semibold [&>button]:text-foreground',
  outside: 'opacity-40',
  disabled: 'opacity-40',
  hidden: 'invisible',
  chevron: 'size-4'
}

/**
 * Calendar primitive on top of react-day-picker, styled with the app's tokens.
 * Use it directly for month views or through DatePicker for a single date.
 */
function Calendar({
  className,
  classNames,
  showOutsideDays = true,
  ...props
}: React.ComponentProps<typeof DayPicker>) {
  return (
    <DayPicker
      navLayout="around"
      showOutsideDays={showOutsideDays}
      className={cn('select-none p-3', className)}
      classNames={{ ...calendarClassNames, ...(classNames ?? {}) }}
      components={{
        Chevron: ({ orientation }) => {
          const Icon = orientation === 'left' ? ChevronLeft : ChevronRight
          return <Icon aria-hidden="true" className="size-4" />
        }
      }}
      {...props}
    />
  )
}

export { Calendar }
