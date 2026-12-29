import type { CreditMode } from '@shared/credit'
import { formatDateLabel, parseIsoDate } from '@renderer/lib/date'

export const CREDIT_MODE_LABELS: Record<CreditMode, string> = {
  bank: 'Bank',
  cash: 'Cash'
}

export function formatCreditDate(value: string): string {
  const date = parseIsoDate(value)
  return date ? formatDateLabel(date) : value
}
