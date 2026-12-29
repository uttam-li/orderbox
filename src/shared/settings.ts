import type { ApiError, ApiResult as ApiResultEnvelope } from './api'

export const THEME_PREFERENCES = ['light', 'dark', 'system'] as const

export type ThemePreference = (typeof THEME_PREFERENCES)[number]

export const DEFAULT_THEME_PREFERENCE: ThemePreference = 'system'

export type AppSettings = {
  theme: ThemePreference
}

export type UpdateSettingsInput = {
  theme: ThemePreference
}

export type SettingsField = 'theme'

export type SettingsErrorCode = 'INVALID_INPUT' | 'INTERNAL'

export type SettingsError = ApiError<SettingsErrorCode, SettingsField>

export type ApiResult<T> = ApiResultEnvelope<T, SettingsError>

export function isThemePreference(value: unknown): value is ThemePreference {
  return THEME_PREFERENCES.some((preference) => preference === value)
}

const INITIAL_THEME_ARGUMENT_PREFIX = '--initial-theme='

/**
 * Main passes the initial preference to the preload through Chromium's
 * additionalArguments so the renderer can set color-scheme before its first
 * paint without touching the native window chrome.
 */
export function initialThemeArgument(theme: ThemePreference): string {
  return `${INITIAL_THEME_ARGUMENT_PREFIX}${theme}`
}

export function readInitialThemeArgument(argv: readonly string[]): ThemePreference {
  const argument = argv.find((value) => value.startsWith(INITIAL_THEME_ARGUMENT_PREFIX))
  const candidate = argument?.slice(INITIAL_THEME_ARGUMENT_PREFIX.length)
  return isThemePreference(candidate) ? candidate : DEFAULT_THEME_PREFERENCE
}
