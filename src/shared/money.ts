/**
 * Money crossing the application boundary is always a canonical integer text
 * of paise. These helpers convert between that form and the rupee text a
 * person types; they never pass through a floating-point number.
 */

const RUPEES_PATTERN = /^(\d+)(?:\.(\d{1,2}))?$/

/** Canonical paise: a positive whole number, no leading zeros, at most 18 digits. */
export function isCanonicalPaise(value: string): boolean {
  return /^[1-9]\d{0,17}$/.test(value)
}

/**
 * Converts typed rupees such as `1250.50` to canonical paise. Returns null for
 * zero, malformed input, or amounts beyond the 18-digit paise contract.
 */
export function parseRupeesToPaise(value: string): string | null {
  const match = RUPEES_PATTERN.exec(value.trim())
  if (!match) {
    return null
  }

  const whole = match[1]!.replace(/^0+(?=\d)/, '')
  const fraction = (match[2] ?? '').padEnd(2, '0')
  const paise = `${whole}${fraction}`.replace(/^0+(?=\d)/, '')

  if (paise === '0' || !isCanonicalPaise(paise)) {
    return null
  }
  return paise
}

/** Canonical paise to ungrouped rupee text for editing: `125050` → `1250.50`. */
export function paiseToRupees(paise: string): string {
  const digits = paise.replace(/^0+(?=\d)/, '')
  if (!/^\d+$/.test(digits)) {
    return ''
  }

  const padded = digits.padStart(3, '0')
  return `${padded.slice(0, -2)}.${padded.slice(-2)}`
}

function groupIndian(digits: string): string {
  if (digits.length <= 3) {
    return digits
  }

  const lastThree = digits.slice(-3)
  const leading = digits.slice(0, -3)
  const groups: string[] = []
  for (let end = leading.length; end > 0; end -= 2) {
    groups.unshift(leading.slice(Math.max(0, end - 2), end))
  }
  return `${groups.join(',')},${lastThree}`
}

/** Display text with the rupee sign and Indian digit grouping, e.g. `₹12,500.50`. */
export function formatPaise(paise: string): string {
  const read = paiseToRupees(paise)
  if (!read) {
    return paise
  }
  const [whole, fraction] = read.split('.')
  const grouped = groupIndian(whole ?? '')
  return fraction === '00' ? `₹${grouped}` : `₹${grouped}.${fraction}`
}
