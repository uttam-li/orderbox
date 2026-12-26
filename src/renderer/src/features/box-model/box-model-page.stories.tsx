import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn } from 'storybook/test'
import { Box, Building2, ClipboardList, IndianRupee, LayoutDashboard, Truck } from 'lucide-react'
import { AppShell } from '@renderer/components/layout/app-shell'
import type { SidebarItem } from '@renderer/components/layout/app-sidebar'
import { BoxModelPage } from './box-model-page'
import { SAMPLE_COMPANIES } from './sample-companies'

const companies = SAMPLE_COMPANIES

const sidebarItems: SidebarItem[] = [
  { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { key: 'company', label: 'Company', icon: Building2 },
  { key: 'box-model', label: 'Box Model', icon: Box },
  { key: 'purchase-order', label: 'Purchase Order', icon: ClipboardList },
  { key: 'challan', label: 'Challan', icon: Truck },
  { key: 'credit', label: 'Credit', icon: IndianRupee }
]

const meta = {
  component: BoxModelPage,
  args: { companies },
  parameters: { layout: 'fullscreen' }
} satisfies Meta<typeof BoxModelPage>

export default meta
type Story = StoryObj<typeof meta>

export const InAppShell: Story = {
  render: () => (
    <AppShell items={sidebarItems} activeKey="box-model" onSelect={fn()}>
      <BoxModelPage companies={companies} />
    </AppShell>
  ),
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByRole('button', { name: 'Box Model' })).toHaveAttribute(
      'aria-current',
      'page'
    )

    // Regression: selecting a segment must not scroll the page. The sr-only
    // radio is anchored inside its label, so focusing it cannot jump the scrollport.
    const main = canvas.getByRole('main')
    main.scrollTop = main.scrollHeight
    const scrollTopBefore = main.scrollTop
    await userEvent.click(canvas.getByText('Manual'))
    await expect(canvas.getByRole('radio', { name: 'Manual' })).toBeChecked()
    await expect(main.scrollTop).toBe(scrollTopBefore)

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
    await userEvent.type(canvas.getByLabelText('Model Name'), 'Carton 400 × 300 × 200')
    await userEvent.selectOptions(canvas.getByLabelText('Ply'), '3')
    await userEvent.type(canvas.getByLabelText('UPS'), '4')
    await userEvent.type(canvas.getByLabelText('Length (mm)'), '400')
    await userEvent.type(canvas.getByLabelText('Width (mm)'), '300')
    await userEvent.type(canvas.getByLabelText('Height (mm)'), '200')
    await userEvent.type(canvas.getByLabelText('Flap (mm)'), '40')
    await userEvent.type(canvas.getByLabelText('Top Paper'), '180')
    await userEvent.type(canvas.getByLabelText('Flute Paper'), '140')
    await userEvent.type(canvas.getByLabelText('Bottom Paper'), '180')
    await userEvent.type(canvas.getByLabelText('Paper Rate (Price)'), '50')
    await userEvent.type(canvas.getByLabelText('Liner Rate (Price)'), '45')
    await userEvent.type(canvas.getByLabelText('Box Rate (Price)'), '120')

    await userEvent.click(canvas.getByRole('button', { name: 'Save box model' }))

    await expect(await canvas.findByText('Box model captured')).toBeVisible()
    await expect(canvas.getByText('Calculated Values')).toBeVisible()
    await expect(canvas.getByText('₹1.50')).toBeVisible()
    await expect(canvas.getByText('400 × 300 × 200 mm · flap 40 mm')).toBeVisible()

    await userEvent.click(canvas.getByRole('button', { name: 'Edit details' }))
    await expect(canvas.getByLabelText('Model Name')).toHaveValue('Carton 400 × 300 × 200')
  }
}
