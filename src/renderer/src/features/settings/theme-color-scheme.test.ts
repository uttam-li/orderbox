import { describe, expect, it } from 'vitest'
import { applyRendererColorScheme } from './theme-color-scheme'

function fakeTarget() {
  return { style: { colorScheme: '' } }
}

describe('renderer color scheme', () => {
  it.each([
    ['light', 'light'],
    ['dark', 'dark'],
    ['system', 'light dark']
  ] as const)('maps %s to the CSS color-scheme %s', (theme, expected) => {
    const target = fakeTarget()

    applyRendererColorScheme(theme, target)

    expect(target.style.colorScheme).toBe(expected)
  })
})
