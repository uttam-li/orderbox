import { useLayoutEffect, type ReactNode } from 'react'

/**
 * Storybook has no Electron Main to drive nativeTheme, so the toolbar sets the
 * root color-scheme directly. The app's light-dark() tokens then resolve for
 * the whole preview without any component-level dark: overrides.
 */
function ColorSchemeFrame({ scheme, children }: { scheme: 'light' | 'dark'; children: ReactNode }) {
  useLayoutEffect(() => {
    const root = document.documentElement
    const previous = root.style.colorScheme
    root.style.colorScheme = scheme
    return () => {
      root.style.colorScheme = previous
    }
  }, [scheme])

  return <>{children}</>
}

export { ColorSchemeFrame }
