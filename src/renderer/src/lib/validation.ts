/**
 * Small predicates for form validation. Each takes the raw input string and
 * answers one question; forms compose them into field-specific messages.
 */

export function isBlank(value: string): boolean {
  return value.trim() === ''
}

/** Money as typed by a person: digits with up to two decimal places. */
export function isMoneyAmount(value: string): boolean {
  return /^\d+(\.\d{1,2})?$/.test(value.trim())
}

/** Any non-negative decimal number, e.g. `12`, `12.5`, `0.75`. */
export function isDecimal(value: string): boolean {
  return /^\d+(\.\d+)?$/.test(value.trim())
}

export function isPositiveDecimal(value: string): boolean {
  return isDecimal(value) && Number(value.trim()) > 0
}

export function isPositiveInteger(value: string): boolean {
  const trimmed = value.trim()
  return /^\d+$/.test(trimmed) && Number(trimmed) > 0
}
