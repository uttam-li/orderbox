import { Outlet, useLocation, useNavigate } from 'react-router'
import { Box, Building2, ClipboardList, IndianRupee, LayoutDashboard, Truck } from 'lucide-react'
import type { SidebarItem } from './app-sidebar'
import { AppShell } from './app-shell'

type NavItem = SidebarItem & { to: string }

const NAV_ITEMS: NavItem[] = [
  { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, to: '/dashboard' },
  { key: 'company', label: 'Company', icon: Building2, to: '/company' },
  { key: 'box-model', label: 'Box Model', icon: Box, to: '/box-model' },
  { key: 'purchase-order', label: 'Purchase Order', icon: ClipboardList, to: '/purchase-order' },
  { key: 'challan', label: 'Challan', icon: Truck, to: '/challan' },
  { key: 'credit', label: 'Credit', icon: IndianRupee, to: '/credit' }
]

/** Layout route: owns navigation wiring; the shell owns its own chrome state. */
function ShellLayout() {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const activeKey = NAV_ITEMS.find((item) => pathname.startsWith(item.to))?.key ?? 'dashboard'

  const handleSelect = (key: string): void => {
    const target = NAV_ITEMS.find((item) => item.key === key)
    if (target) {
      void navigate(target.to)
    }
  }

  return (
    <AppShell items={NAV_ITEMS} activeKey={activeKey} onSelect={handleSelect}>
      <Outlet />
    </AppShell>
  )
}

export { ShellLayout }
