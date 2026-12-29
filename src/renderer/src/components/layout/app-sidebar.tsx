import { useId } from 'react'
import type { LucideIcon } from 'lucide-react'
import { PanelLeftClose, PanelLeftOpen } from 'lucide-react'
import { BrandMark } from '@renderer/components/layout/brand-mark'
import { Button } from '@renderer/components/ui/button'
import { cn } from '@renderer/lib/utils'

export type SidebarItem = {
  /** Stable identity of the destination, also used to resolve the active item. */
  key: string
  label: string
  icon: LucideIcon
}

export type AppSidebarProps = {
  items: SidebarItem[]
  /** Utility destinations pinned below the scrollable primary navigation. */
  footerItems?: SidebarItem[]
  activeKey?: string | undefined
  onSelect?: (key: string) => void
  collapsed?: boolean
  onCollapsedChange?: (collapsed: boolean) => void
  /** Renders the Orderbox brand row. Turn it off when a page header already carries the brand. */
  showBrand?: boolean
  className?: string
}

type SidebarNavItemProps = {
  item: SidebarItem
  active: boolean
  collapsed: boolean
  onSelect: ((key: string) => void) | undefined
}

function SidebarNavItem({ item, active, collapsed, onSelect }: SidebarNavItemProps) {
  const Icon = item.icon

  return (
    <button
      type="button"
      title={collapsed ? item.label : undefined}
      aria-current={active ? 'page' : undefined}
      onClick={() => onSelect?.(item.key)}
      className={cn(
        'group flex h-9 shrink-0 items-center gap-3 rounded-md text-[13.5px] font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-foreground/25',
        collapsed ? 'w-9 justify-center' : 'w-full px-2.5',
        active
          ? 'bg-secondary text-foreground'
          : 'text-body hover:bg-secondary/70 hover:text-foreground'
      )}
    >
      <Icon
        aria-hidden="true"
        className={cn(
          'size-4 shrink-0 transition-colors',
          active ? 'text-foreground' : 'text-muted-foreground group-hover:text-foreground'
        )}
      />
      {collapsed ? (
        <span className="sr-only">{item.label}</span>
      ) : (
        <span className="truncate">{item.label}</span>
      )}
    </button>
  )
}

/**
 * Presentational application sidebar. It knows nothing about routing: the
 * shell passes the items, the active key and the selection handler, so the
 * same component serves Storybook, tests and the real renderer.
 *
 * Primary destinations scroll in the middle; footer destinations stay pinned
 * to the bottom edge in expanded, collapsed and compact-drawer layouts.
 */
function AppSidebar({
  items,
  footerItems = [],
  activeKey,
  onSelect,
  collapsed = false,
  onCollapsedChange,
  showBrand = true,
  className
}: AppSidebarProps) {
  const navId = useId()

  return (
    <aside
      data-slot="app-sidebar"
      data-collapsed={collapsed}
      className={cn(
        'flex h-full shrink-0 flex-col overflow-hidden border-r border-border bg-card text-foreground transition-[width] duration-200 ease-out motion-reduce:transition-none',
        collapsed ? 'w-16' : 'w-64',
        className
      )}
    >
      <div
        className={cn(
          'flex h-14 shrink-0 items-center border-b border-hairline-soft',
          collapsed ? 'justify-center px-2' : showBrand ? 'gap-2.5 px-3' : 'justify-end px-3'
        )}
      >
        {!collapsed && showBrand && (
          <>
            <BrandMark />
            <span className="min-w-0 flex-1 truncate text-[13px] font-semibold tracking-[0.02em]">
              Orderbox
            </span>
          </>
        )}
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-8 shrink-0 px-0 text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-foreground/25"
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          onClick={() => onCollapsedChange?.(!collapsed)}
        >
          {collapsed ? <PanelLeftOpen /> : <PanelLeftClose />}
        </Button>
      </div>

      <nav
        id={navId}
        aria-label="Primary"
        className={cn(
          'flex min-w-0 flex-1 flex-col gap-1 overflow-x-hidden overflow-y-auto py-3',
          collapsed ? 'px-3.5' : 'px-3'
        )}
      >
        {items.map((item) => (
          <SidebarNavItem
            key={item.key}
            item={item}
            active={item.key === activeKey}
            collapsed={collapsed}
            onSelect={onSelect}
          />
        ))}
      </nav>

      {footerItems.length > 0 && (
        <nav
          aria-label="Application"
          data-slot="app-sidebar-footer"
          className={cn(
            'flex shrink-0 flex-col gap-1 border-t border-hairline-soft py-3',
            collapsed ? 'px-3.5' : 'px-3'
          )}
        >
          {footerItems.map((item) => (
            <SidebarNavItem
              key={item.key}
              item={item}
              active={item.key === activeKey}
              collapsed={collapsed}
              onSelect={onSelect}
            />
          ))}
        </nav>
      )}
    </aside>
  )
}

export { AppSidebar }
