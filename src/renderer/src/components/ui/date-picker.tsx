import { useState } from 'react'
import { CalendarDays } from 'lucide-react'
import { formatDateLabel, parseIsoDate, toIsoDate } from '@renderer/lib/date'
import { cn } from '@renderer/lib/utils'
import { Button } from './button'
import { Calendar } from './calendar'
import { Popover, PopoverContent, PopoverTrigger } from './popover'

export type DatePickerProps = {
  id?: string
  /** Selected date as an ISO `yyyy-mm-dd` string. */
  value?: string
  onChange?: (value: string) => void
  placeholder?: string
  disabled?: boolean
  invalid?: boolean
  className?: string
  'aria-describedby'?: string | undefined
}

/**
 * Single-date field: an input-shaped trigger that opens a calendar popover.
 * It speaks ISO date strings, matching how business dates cross the IPC
 * boundary, and leaves formatting to `lib/date`.
 */
function DatePicker({
  id,
  value,
  onChange,
  placeholder = 'Pick a date',
  disabled,
  invalid,
  className,
  'aria-describedby': ariaDescribedBy
}: DatePickerProps) {
  const [open, setOpen] = useState(false)
  const selected = parseIsoDate(value)

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          disabled={disabled}
          aria-invalid={invalid || undefined}
          aria-describedby={ariaDescribedBy}
          className={cn(
            'h-9 w-full justify-start gap-2 px-3 text-sm font-normal',
            !selected && 'text-muted-foreground',
            invalid && 'border-destructive',
            className
          )}
        >
          <CalendarDays aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
          <span className="truncate">{selected ? formatDateLabel(selected) : placeholder}</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto p-0">
        <Calendar
          mode="single"
          selected={selected}
          {...(selected ? { defaultMonth: selected } : {})}
          onSelect={(date) => {
            if (date) {
              onChange?.(toIsoDate(date))
              setOpen(false)
            }
          }}
        />
      </PopoverContent>
    </Popover>
  )
}

export { DatePicker }
