import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, screen } from 'storybook/test'
import { Box, Building2, ClipboardList, IndianRupee, LayoutDashboard, Truck } from 'lucide-react'
import { AppShell } from '@renderer/components/layout/app-shell'
import type { SidebarItem } from '@renderer/components/layout/app-sidebar'
import { PurchaseOrderPage } from './purchase-order-page'
import {
  SAMPLE_PURCHASE_ORDER_COMPANIES,
  SAMPLE_PURCHASE_ORDER_MODELS
} from './sample-order-options'

const companies = SAMPLE_PURCHASE_ORDER_COMPANIES
const models = SAMPLE_PURCHASE_ORDER_MODELS

const sidebarItems: SidebarItem[] = [
  { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { key: 'company', label: 'Company', icon: Building2 },
  { key: 'box-model', label: 'Box Model', icon: Box },
  { key: 'purchase-order', label: 'Purchase Order', icon: ClipboardList },
  { key: 'challan', label: 'Challan', icon: Truck },
  { key: 'credit', label: 'Credit', icon: IndianRupee }
]

const meta = {
  component: PurchaseOrderPage,
  args: { companies, models },
  parameters: { layout: 'fullscreen' }
} satisfies Meta<typeof PurchaseOrderPage>

export default meta
type Story = StoryObj<typeof meta>

export const InAppShell: Story = {
  render: () => (
    <AppShell items={sidebarItems} activeKey="purchase-order" onSelect={fn()}>
      <PurchaseOrderPage companies={companies} models={models} />
    </AppShell>
  ),
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByRole('button', { name: 'Purchase Order' })).toHaveAttribute(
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
    await userEvent.type(canvas.getByLabelText('Purchase Order Number'), '1042')
    await userEvent.click(canvas.getByText('Pick a date'))
    await userEvent.click(await screen.findByRole('button', { name: /15th/ }))
    await userEvent.selectOptions(canvas.getByLabelText('Company'), '1')
    await userEvent.selectOptions(canvas.getByLabelText('Box Model'), '1')
    await userEvent.type(canvas.getByLabelText('Box Order'), '1200')
    await userEvent.click(canvas.getByRole('button', { name: 'Save purchase order' }))

    await expect(await canvas.findByText('Purchase order captured')).toBeVisible()
    await expect(canvas.getByText('1042')).toBeVisible()
    await expect(canvas.getByText('Northwind Packaging')).toBeVisible()
    await expect(canvas.getByText('Carton 400 × 300 × 200')).toBeVisible()
    await expect(canvas.getByText('1200 boxes')).toBeVisible()

    await userEvent.click(canvas.getByRole('button', { name: 'Edit details' }))
    await expect(canvas.getByLabelText('Purchase Order Number')).toHaveValue('1042')
    await expect(canvas.getByLabelText('Company')).toHaveValue('1')
    await expect(canvas.getByLabelText('Box Model')).toHaveValue('1')
    await expect(canvas.getByLabelText('Box Order')).toHaveValue('1200')
  }
}
