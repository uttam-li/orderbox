import { describe, expect, it } from 'vitest'
import {
  DEFAULT_THEME_PREFERENCE,
  initialThemeArgument,
  readInitialThemeArgument
} from './settings'

describe('initial theme argument', () => {
  it.each(['light', 'dark', 'system'] as const)('round-trips %s', (theme) => {
    expect(readInitialThemeArgument(['app.exe', initialThemeArgument(theme)])).toBe(theme)
  })

  it('falls back to System when the argument is missing or invalid', () => {
    expect(readInitialThemeArgument(['app.exe'])).toBe(DEFAULT_THEME_PREFERENCE)
    expect(readInitialThemeArgument(['app.exe', '--initial-theme=sepia'])).toBe(
      DEFAULT_THEME_PREFERENCE
    )
  })
})
