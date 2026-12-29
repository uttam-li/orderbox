import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect } from 'storybook/test'
import {
  Box,
  Building2,
  ClipboardList,
  IndianRupee,
  LayoutDashboard,
  Settings,
  Truck
} from 'lucide-react'
import { AppShell } from './app-shell'
import type { SidebarItem } from './app-sidebar'

const items: SidebarItem[] = [
  { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { key: 'company', label: 'Company', icon: Building2 },
  { key: 'box-model', label: 'Box Model', icon: Box },
  { key: 'purchase-order', label: 'Purchase Order', icon: ClipboardList },
  { key: 'challan', label: 'Challan', icon: Truck },
  { key: 'credit', label: 'Credit', icon: IndianRupee }
]

const footerItems: SidebarItem[] = [{ key: 'settings', label: 'Settings', icon: Settings }]

const pages = {
  dashboard: {
    title: 'Dashboard',
    description: 'Overview of your workspace.'
  },
  company: {
    title: 'Company',
    description: 'Companies you manufacture for, with their models, orders and credits.'
  },
  'box-model': {
    title: 'Box Model',
    description: 'Box specifications for your companies.'
  },
  'purchase-order': {
    title: 'Purchase Order',
    description: 'Purchase orders from companies for your box models.'
  },
  challan: {
    title: 'Challan',
    description: 'Delivery challans for boxes dispatched to companies.'
  },
  credit: {
    title: 'Credit',
    description: 'Payments received from companies, by bank or cash.'
  },
  settings: {
    title: 'Settings',
    description: 'Preferences for how Orderbox looks on this computer.'
  }
} as const

const meta = {
  parameters: { layout: 'fullscreen' }
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

/**
 * The full window as a user would see it: the sidebar carries the brand and
 * navigation on desktop, with page content on the right. The demo is alive so
 * the nav and the collapse toggle can be judged in context.
 */
function FullPageDemo() {
  const [activeKey, setActiveKey] = useState('dashboard')
  const page =
    (pages as Record<string, { title: string; description: string }>)[activeKey] ?? pages.dashboard

  return (
    <AppShell items={items} footerItems={footerItems} activeKey={activeKey} onSelect={setActiveKey}>
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-6 md:px-8 md:py-10">
        <div className="flex flex-col gap-1.5 border-b border-hairline-soft pb-6">
          <h1 className="text-xl font-semibold tracking-tight">{page.title}</h1>
          <p className="text-sm text-muted-foreground">{page.description}</p>
        </div>
        <div className="grid min-h-64 place-items-center rounded-lg border border-dashed border-border bg-card/40 text-sm text-muted-foreground">
          {page.title} content
        </div>
      </div>
    </AppShell>
  )
}

export const FullPage: Story = {
  render: () => <FullPageDemo />,
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByText('Orderbox')).toBeVisible()

    await userEvent.click(canvas.getByRole('button', { name: 'Company' }))
    await expect(canvas.getByRole('heading', { name: 'Company' })).toBeVisible()
    await userEvent.click(canvas.getByRole('button', { name: 'Settings' }))
    await expect(canvas.getByRole('heading', { name: 'Settings' })).toBeVisible()
    await expect(canvas.getByRole('button', { name: 'Settings' })).toHaveAttribute(
      'aria-current',
      'page'
    )
    await userEvent.click(canvas.getByRole('button', { name: 'Collapse sidebar' }))
    await expect(canvas.getByRole('button', { name: 'Expand sidebar' })).toBeVisible()

    // Leave the story with the brand visible.
    await userEvent.click(canvas.getByRole('button', { name: 'Expand sidebar' }))
    await expect(canvas.getByText('Orderbox')).toBeVisible()
  }
}
