import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn } from 'storybook/test'
import { Box, Building2, ClipboardList, IndianRupee, LayoutDashboard, Truck } from 'lucide-react'
import { AppShell } from '@renderer/components/layout/app-shell'
import type { SidebarItem } from '@renderer/components/layout/app-sidebar'
import { CompanyPage } from './company-page'

const sidebarItems: SidebarItem[] = [
  { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { key: 'company', label: 'Company', icon: Building2 },
  { key: 'box-model', label: 'Box Model', icon: Box },
  { key: 'purchase-order', label: 'Purchase Order', icon: ClipboardList },
  { key: 'challan', label: 'Challan', icon: Truck },
  { key: 'credit', label: 'Credit', icon: IndianRupee }
]

const meta = {
  component: CompanyPage,
  parameters: { layout: 'fullscreen' }
} satisfies Meta<typeof CompanyPage>

export default meta
type Story = StoryObj<typeof meta>

export const InAppShell: Story = {
  render: () => (
    <AppShell items={sidebarItems} activeKey="company" onSelect={fn()}>
      <CompanyPage />
    </AppShell>
  ),
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Collapse sidebar' }))
    await expect(canvas.getByRole('button', { name: 'Expand sidebar' })).toBeVisible()
  }
}

export const Default: Story = {
  decorators: [
    (Story) => (
      <div className="min-h-dvh bg-background">
        <Story />
      </div>
    )
  ]
}

export const Submitted: Story = {
  decorators: [
    (Story) => (
      <div className="min-h-dvh bg-background">
        <Story />
      </div>
    )
  ],
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByLabelText('Company name'), 'Northwind Packaging')
    await userEvent.type(canvas.getByLabelText('Amount'), '1250.50')
    await userEvent.click(canvas.getByRole('button', { name: 'Save company' }))

    await expect(await canvas.findByText('Company captured')).toBeVisible()
    await expect(canvas.getByText(/₹1250.50/)).toBeVisible()

    await userEvent.click(canvas.getByRole('button', { name: 'Edit details' }))
    await expect(canvas.getByLabelText('Company name')).toHaveValue('Northwind Packaging')
  }
}
