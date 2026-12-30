import { useEffect, useState, type ReactNode } from 'react'
import { Menu, X } from 'lucide-react'
import { Button } from '@renderer/components/ui/button'
import { useMediaQuery } from '@renderer/hooks/use-media-query'
import { AppHeader } from './app-header'
import { AppSidebar, type SidebarItem } from './app-sidebar'

export type AppShellProps = {
  items: SidebarItem[]
  footerItems?: SidebarItem[]
  activeKey?: string | undefined
  onSelect: (key: string) => void
  children: ReactNode
}

/** Below Tailwind's md breakpoint the sidebar becomes a drawer. */
const COMPACT_QUERY = '(max-width: 767px)'

/**
 * Window chrome for the renderer: navigation on the left and the routed page
 * on the right. On desktop the sidebar owns the brand row and its collapse
 * control; navigation state stays with the caller (the router).
 *
 * On compact windows the sidebar leaves the flow and opens as a drawer from
 * the top header, so the page keeps its full width.
 */
function AppShell({ items, footerItems = [], activeKey, onSelect, children }: AppShellProps) {
  const [collapsed, setCollapsed] = useState(false)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const isCompact = useMediaQuery(COMPACT_QUERY)
  const showDrawer = isCompact && drawerOpen

  // Leaving compact mode renders the drawer out; clear its state so it does not
  // reappear open when the window is narrowed again.
  useEffect(() => {
    const media = window.matchMedia(COMPACT_QUERY)
    const onMediaChange = (event: MediaQueryListEvent): void => {
      if (!event.matches) {
        setDrawerOpen(false)
      }
    }
    media.addEventListener('change', onMediaChange)
    return () => media.removeEventListener('change', onMediaChange)
  }, [])

  useEffect(() => {
    if (!showDrawer) {
      return
    }
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        setDrawerOpen(false)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [showDrawer])

  const handleSelect = (key: string): void => {
    onSelect(key)
    setDrawerOpen(false)
  }

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-background text-foreground">
      {isCompact && (
        <AppHeader
          leading={
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="-ml-1 size-8 shrink-0 px-0 text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-foreground/25"
              aria-label={showDrawer ? 'Close sidebar' : 'Open sidebar'}
              aria-expanded={showDrawer}
              onClick={() => setDrawerOpen((open) => !open)}
            >
              {showDrawer ? <X /> : <Menu />}
            </Button>
          }
        />
      )}
      <div className="relative flex min-h-0 flex-1">
        {isCompact ? (
          showDrawer && (
            <>
              <div
                aria-hidden="true"
                className="fixed inset-0 z-40 animate-in bg-scrim/20 fade-in motion-reduce:animate-none"
                onClick={() => setDrawerOpen(false)}
              />
              <div className="fixed inset-y-0 left-0 z-50 animate-in duration-200 fade-in slide-in-from-left-4 motion-reduce:animate-none">
                <AppSidebar
                  items={items}
                  footerItems={footerItems}
                  activeKey={activeKey}
                  onSelect={handleSelect}
                  onCollapsedChange={() => setDrawerOpen(false)}
                />
              </div>
            </>
          )
        ) : (
          <AppSidebar
            items={items}
            footerItems={footerItems}
            activeKey={activeKey}
            onSelect={onSelect}
            collapsed={collapsed}
            onCollapsedChange={setCollapsed}
          />
        )}
        <main className="min-w-0 flex-1 overflow-auto">{children}</main>
      </div>
    </div>
  )
}

export { AppShell }
