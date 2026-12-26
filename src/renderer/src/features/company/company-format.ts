import type { OpeningBalanceDto } from '@shared/company'
import { formatPaise } from '@shared/money'
import { formatDateLabel, parseIsoDate } from '@renderer/lib/date'

/** One-line opening balance summary used by company lists. */
export function openingBalanceLabel(opening: OpeningBalanceDto | null): string {
  if (!opening) {
    return 'No opening balance'
  }
  const direction = opening.direction === 'owed' ? 'Owed' : 'Advance'
  const date = parseIsoDate(opening.openingDate ?? undefined)
  return `${formatPaise(opening.amountPaise)} · ${direction}${date ? ` · ${formatDateLabel(date)}` : ''}`
}
