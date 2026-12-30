import { expect, it } from 'vitest'
import { formatPaise, isCanonicalPaise, paiseToRupees, parseRupeesToPaise } from './money'

it.each([
  ['1250', '125000'],
  ['1250.5', '125050'],
  ['1250.50', '125050'],
  [' 0.01 ', '1'],
  ['00012.30', '1230'],
  ['9999999999999999', '999999999999999900']
])('parses %s rupees into canonical paise', (input, expected) => {
  expect(parseRupeesToPaise(input)).toBe(expected)
})

it.each(['', '0', '0.00', '-1', '12.345', '1e3', '12,500', '1 250', '1000000000000000000'])(
  'rejects invalid or out-of-range rupees: %s',
  (input) => {
    expect(parseRupeesToPaise(input)).toBeNull()
  }
)

it('keeps canonical paise checks strict', () => {
  expect(isCanonicalPaise('1')).toBe(true)
  expect(isCanonicalPaise('0100')).toBe(false)
  expect(isCanonicalPaise('0')).toBe(false)
  expect(isCanonicalPaise('1'.repeat(19))).toBe(false)
})

it('turns paise back into editable rupees without losing precision', () => {
  expect(paiseToRupees('125050')).toBe('1250.50')
  expect(paiseToRupees('5')).toBe('0.05')
  expect(paiseToRupees('100')).toBe('1.00')
})

it('formats Indian grouping with no decimals for whole rupees', () => {
  expect(formatPaise('1250050')).toBe('₹12,500.50')
  expect(formatPaise('12345678900')).toBe('₹12,34,56,789')
  expect(formatPaise('100')).toBe('₹1')
})
