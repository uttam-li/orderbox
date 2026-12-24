import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, screen } from 'storybook/test'
import { Box, Building2, ClipboardList, IndianRupee, LayoutDashboard, Truck } from 'lucide-react'
import { AppShell } from '@renderer/components/layout/app-shell'
import type { SidebarItem } from '@renderer/components/layout/app-sidebar'
import { ChallanPage } from './challan-page'
import { SAMPLE_CHALLAN_COMPANIES } from './sample-companies'

const companies = SAMPLE_CHALLAN_COMPANIES

const sidebarItems: SidebarItem[] = [
  { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { key: 'company', label: 'Company', icon: Building2 },
  { key: 'box-model', label: 'Box Model', icon: Box },
  { key: 'purchase-order', label: 'Purchase Order', icon: ClipboardList },
  { key: 'challan', label: 'Challan', icon: Truck },
  { key: 'credit', label: 'Credit', icon: IndianRupee }
]

const meta = {
  component: ChallanPage,
  args: { companies },
  parameters: { layout: 'fullscreen' }
} satisfies Meta<typeof ChallanPage>

export default meta
type Story = StoryObj<typeof meta>

export const InAppShell: Story = {
  render: () => (
    <AppShell items={sidebarItems} activeKey="challan" onSelect={fn()}>
      <ChallanPage companies={companies} />
    </AppShell>
  ),
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByRole('button', { name: 'Challan' })).toHaveAttribute(
      'aria-current',
      'page'
    )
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
    await userEvent.type(canvas.getByLabelText('Challan Number'), '2045')
    await userEvent.click(canvas.getByText('Pick a date'))
    await userEvent.click(await screen.findByRole('button', { name: /15th/ }))
    await userEvent.selectOptions(canvas.getByLabelText('Company'), '1')
    await userEvent.type(canvas.getByLabelText('Notes'), 'Deliver to gate 2 before noon.')
    await userEvent.click(canvas.getByRole('button', { name: 'Save challan' }))

    await expect(await canvas.findByText('Challan captured')).toBeVisible()
    await expect(canvas.getByText('2045')).toBeVisible()
    await expect(canvas.getByText('Northwind Packaging')).toBeVisible()
    await expect(canvas.getByText('Deliver to gate 2 before noon.')).toBeVisible()

    await userEvent.click(canvas.getByRole('button', { name: 'Edit details' }))
    await expect(canvas.getByLabelText('Challan Number')).toHaveValue('2045')
    await expect(canvas.getByLabelText('Company')).toHaveValue('1')
    await expect(canvas.getByLabelText('Notes')).toHaveValue('Deliver to gate 2 before noon.')
  }
}
