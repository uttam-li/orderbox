import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, screen } from 'storybook/test'
import { Box, Building2, ClipboardList, IndianRupee, LayoutDashboard, Truck } from 'lucide-react'
import { AppShell } from '@renderer/components/layout/app-shell'
import type { SidebarItem } from '@renderer/components/layout/app-sidebar'
import { CreditPage } from './credit-page'
import { SAMPLE_CREDIT_COMPANIES } from './sample-companies'

const companies = SAMPLE_CREDIT_COMPANIES

const sidebarItems: SidebarItem[] = [
  { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { key: 'company', label: 'Company', icon: Building2 },
  { key: 'box-model', label: 'Box Model', icon: Box },
  { key: 'purchase-order', label: 'Purchase Order', icon: ClipboardList },
  { key: 'challan', label: 'Challan', icon: Truck },
  { key: 'credit', label: 'Credit', icon: IndianRupee }
]

const meta = {
  component: CreditPage,
  args: { companies },
  parameters: { layout: 'fullscreen' }
} satisfies Meta<typeof CreditPage>

export default meta
type Story = StoryObj<typeof meta>

export const InAppShell: Story = {
  render: () => (
    <AppShell items={sidebarItems} activeKey="credit" onSelect={fn()}>
      <CreditPage companies={companies} />
    </AppShell>
  ),
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByRole('button', { name: 'Credit' })).toHaveAttribute(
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
    await userEvent.selectOptions(canvas.getByLabelText('Company'), '1')
    await userEvent.click(canvas.getByText('Pick a date'))
    await userEvent.click(await screen.findByRole('button', { name: /15th/ }))
    await userEvent.type(canvas.getByLabelText('Amount'), '12500.50')
    await userEvent.click(canvas.getByText('Cash'))
    await userEvent.type(canvas.getByLabelText('Reference Number'), 'CASH-204')
    await userEvent.type(canvas.getByLabelText('Notes'), 'Received at office.')
    await userEvent.click(canvas.getByRole('button', { name: 'Save credit' }))

    await expect(await canvas.findByText('Credit captured')).toBeVisible()
    await expect(canvas.getByText('Northwind Packaging')).toBeVisible()
    await expect(canvas.getByText('₹12500.50')).toBeVisible()
    await expect(canvas.getByText('Cash')).toBeVisible()
    await expect(canvas.getByText('CASH-204')).toBeVisible()
    await expect(canvas.getByText('Received at office.')).toBeVisible()

    await userEvent.click(canvas.getByRole('button', { name: 'Edit details' }))
    await expect(canvas.getByLabelText('Company')).toHaveValue('1')
    await expect(canvas.getByLabelText('Credit Date')).toHaveTextContent('2026')
    await expect(canvas.getByLabelText('Amount')).toHaveValue('12500.50')
    await expect(canvas.getByRole('radio', { name: 'Cash' })).toBeChecked()
    await expect(canvas.getByLabelText('Reference Number')).toHaveValue('CASH-204')
    await expect(canvas.getByLabelText('Notes')).toHaveValue('Received at office.')
  }
}

export const SubmittedWithoutOptionalDetails: Story = {
  decorators: [
    (Story) => (
      <div className="min-h-dvh bg-background">
        <Story />
      </div>
    )
  ],
  play: async ({ canvas, userEvent }) => {
    await userEvent.selectOptions(canvas.getByLabelText('Company'), '2')
    await userEvent.click(canvas.getByText('Pick a date'))
    await userEvent.click(await screen.findByRole('button', { name: /15th/ }))
    await userEvent.type(canvas.getByLabelText('Amount'), '2500')
    await userEvent.click(canvas.getByRole('button', { name: 'Save credit' }))

    await expect(await canvas.findByText('Credit captured')).toBeVisible()
    await expect(canvas.getByText('Acme Packers')).toBeVisible()
    await expect(canvas.getByText('₹2500')).toBeVisible()
    await expect(canvas.getByText('Bank')).toBeVisible()
    await expect(canvas.queryByText('Reference number')).toBeNull()
    await expect(canvas.queryByText('Notes')).toBeNull()
  }
}
