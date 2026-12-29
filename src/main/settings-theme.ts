import type { ThemePreference } from '@shared/settings'

/**
 * The app's own theme controls the renderer only. Native window chrome (title
 * bar and menu bar) keeps Electron's default appearance regardless of the
 * selected theme. Keep these values in sync with --background in globals.css;
 * BrowserWindow needs a concrete colour before the renderer has painted.
 */
export const WINDOW_BACKGROUND_COLORS = {
  light: '#eeefe9',
  dark: '#171812'
} as const

export function resolveColorScheme(
  theme: ThemePreference,
  systemPrefersDark: boolean
): 'light' | 'dark' {
  if (theme === 'system') {
    return systemPrefersDark ? 'dark' : 'light'
  }
  return theme
}

export function windowBackgroundColor(theme: ThemePreference, systemPrefersDark: boolean): string {
  return resolveColorScheme(theme, systemPrefersDark) === 'dark'
    ? WINDOW_BACKGROUND_COLORS.dark
    : WINDOW_BACKGROUND_COLORS.light
}
