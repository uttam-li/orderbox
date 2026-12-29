import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn } from 'storybook/test'
import { Building2, LayoutDashboard, Settings } from 'lucide-react'
import { AppSidebar, type SidebarItem } from './app-sidebar'

const items: SidebarItem[] = [
  { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { key: 'company', label: 'Company', icon: Building2 }
]

const footerItems: SidebarItem[] = [{ key: 'settings', label: 'Settings', icon: Settings }]

const meta = {
  component: AppSidebar,
  args: {
    items,
    footerItems,
    activeKey: 'dashboard',
    onSelect: fn(),
    collapsed: false,
    onCollapsedChange: fn(),
    showBrand: true
  },
  decorators: [
    (Story) => (
      <div className="flex h-[560px] bg-background">
        <Story />
      </div>
    )
  ]
} satisfies Meta<typeof AppSidebar>

export default meta
type Story = StoryObj<typeof meta>

export const DashboardActive: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await expect(canvas.getByRole('button', { name: 'Dashboard' })).toHaveAttribute(
      'aria-current',
      'page'
    )
    await userEvent.click(canvas.getByRole('button', { name: 'Company' }))
    await expect(args.onSelect).toHaveBeenCalledWith('company')
  }
}

export const CompanyActive: Story = {
  args: { activeKey: 'company' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Company' })).toHaveAttribute(
      'aria-current',
      'page'
    )
    await expect(canvas.getByRole('button', { name: 'Dashboard' })).not.toHaveAttribute(
      'aria-current'
    )
  }
}

export const SettingsActive: Story = {
  args: { activeKey: 'settings' },
  play: async ({ args, canvas, userEvent }) => {
    const settingsButton = canvas.getByRole('button', { name: 'Settings' })
    await expect(settingsButton).toHaveAttribute('aria-current', 'page')
    await expect(canvas.getByRole('button', { name: 'Dashboard' })).not.toHaveAttribute(
      'aria-current'
    )
    await expect(canvas.getByRole('navigation', { name: 'Application' })).toContainElement(
      settingsButton
    )
    await userEvent.click(settingsButton)
    await expect(args.onSelect).toHaveBeenCalledWith('settings')
  }
}

export const Collapsed: Story = {
  args: { collapsed: true },
  play: async ({ args, canvas, userEvent }) => {
    await expect(canvas.getByRole('button', { name: 'Dashboard' })).toBeVisible()
    await expect(canvas.getByRole('button', { name: 'Settings' })).toBeVisible()
    await userEvent.click(canvas.getByRole('button', { name: 'Expand sidebar' }))
    await expect(args.onCollapsedChange).toHaveBeenCalledWith(false)
  }
}

export const NavOnly: Story = {
  args: { showBrand: false },
  play: async ({ canvas }) => {
    await expect(canvas.queryByText('Orderbox')).not.toBeInTheDocument()
    await expect(canvas.getByRole('button', { name: 'Dashboard' })).toBeVisible()
  }
}
