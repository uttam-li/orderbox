import type { ThemePreference } from '@shared/settings'

type ColorSchemeTarget = {
  style: { colorScheme: string }
}

/**
 * Drives the renderer's light-dark() tokens without touching Electron's
 * nativeTheme, so the native title bar and menu bar keep their default
 * appearance. "system" falls back to the CSS light dark declaration.
 */
export function applyRendererColorScheme(
  theme: ThemePreference,
  target: ColorSchemeTarget = document.documentElement
): void {
  target.style.colorScheme = theme === 'system' ? 'light dark' : theme
}
