import { describe, expect, it } from 'vitest'
import {
  resolveColorScheme,
  WINDOW_BACKGROUND_COLORS,
  windowBackgroundColor
} from './settings-theme'

describe('renderer theme resolution', () => {
  it('resolves explicit preferences regardless of the system appearance', () => {
    expect(resolveColorScheme('light', false)).toBe('light')
    expect(resolveColorScheme('light', true)).toBe('light')
    expect(resolveColorScheme('dark', false)).toBe('dark')
    expect(resolveColorScheme('dark', true)).toBe('dark')
  })

  it('resolves System from the operating system appearance', () => {
    expect(resolveColorScheme('system', false)).toBe('light')
    expect(resolveColorScheme('system', true)).toBe('dark')
  })

  it('picks a window backing colour that matches the resolved canvas', () => {
    expect(windowBackgroundColor('light', true)).toBe(WINDOW_BACKGROUND_COLORS.light)
    expect(windowBackgroundColor('dark', false)).toBe(WINDOW_BACKGROUND_COLORS.dark)
    expect(windowBackgroundColor('system', false)).toBe(WINDOW_BACKGROUND_COLORS.light)
    expect(windowBackgroundColor('system', true)).toBe(WINDOW_BACKGROUND_COLORS.dark)
    expect(WINDOW_BACKGROUND_COLORS).toEqual({ light: '#eeefe9', dark: '#171812' })
  })
})
