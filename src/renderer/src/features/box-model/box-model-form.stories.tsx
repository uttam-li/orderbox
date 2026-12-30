import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, waitFor } from 'storybook/test'
import { Box, Building2, ClipboardList, IndianRupee, LayoutDashboard, Truck } from 'lucide-react'
import type { CompanyOption } from '@shared/company'
import { AppShell } from '@renderer/components/layout/app-shell'
import type { SidebarItem } from '@renderer/components/layout/app-sidebar'
import { BoxModelForm } from './box-model-form'

const companies: CompanyOption[] = [
  { id: 1, name: 'Northwind Packaging' },
  { id: 2, name: 'Acme Packers' }
]

const sidebarItems: SidebarItem[] = [
  { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { key: 'company', label: 'Company', icon: Building2 },
  { key: 'box-model', label: 'Box Model', icon: Box },
  { key: 'purchase-order', label: 'Purchase Order', icon: ClipboardList },
  { key: 'challan', label: 'Challan', icon: Truck },
  { key: 'credit', label: 'Credit', icon: IndianRupee }
]

const FILLED_VALUES = {
  companyId: '1',
  modelName: 'Carton 400 × 300 × 200',
  lengthMm: '400',
  widthMm: '300',
  heightMm: '200',
  flapMm: '40',
  topPaper: '180',
  flutePaper: '140',
  bottomPaper: '180',
  ply: '5',
  fluteType: 'N' as const,
  ups: '4',
  paperRate: '52.50',
  linerRate: '48',
  boxRate: '135',
  conversionRate: '2.50',
  printing: '3.25',
  lamination: '1.25',
  calculationMode: 'auto' as const,
  manualDecalInch: '',
  manualCuttingInch: '',
  notes: '',
  paperNotes: ''
}

const meta = {
  component: BoxModelForm,
  args: { companies, onSubmit: fn() },
  decorators: [
    (Story) => (
      <div className="bg-background p-6">
        <Story />
      </div>
    )
  ]
} satisfies Meta<typeof BoxModelForm>

export default meta
type Story = StoryObj<typeof meta>

export const Empty: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Calculated Values')).toBeVisible()
    await expect(
      canvas.getByText('Complete the required fields to preview the calculation.')
    ).toBeVisible()
    await expect(canvas.queryByText('Cost per box')).toBeNull()
  }
}

export const Prefilled: Story = {
  args: {
    defaultValues: {
      companyId: '1',
      modelName: 'Carton 400 × 300 × 200',
      lengthMm: '400',
      widthMm: '300',
      heightMm: '200',
      flapMm: '40',
      topPaper: '180',
      flutePaper: '140',
      bottomPaper: '180',
      ply: '5',
      fluteType: 'N',
      ups: '4',
      paperRate: '52.50',
      linerRate: '48',
      boxRate: '135',
      conversionRate: '2.50',
      printing: '',
      lamination: '1.25',
      calculationMode: 'auto',
      notes: 'Frágil handling on loading.',
      paperNotes: ''
    }
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Calculated Values')).toBeVisible()
    await expect(canvas.getByText('12.00 in')).toBeVisible()
    await expect(canvas.getByText('₹3.09')).toBeVisible()
    await expect(canvas.getByText('₹135')).toBeVisible()
  }
}

export const ManualMode: Story = {
  args: {
    defaultValues: {
      companyId: '2',
      modelName: 'Promo carton',
      calculationMode: 'manual',
      manualDecalInch: '96.5',
      manualCuttingInch: '82.25'
    }
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByLabelText('Decal')).toHaveValue('96.5')
    await expect(canvas.getByLabelText('Cutting')).toHaveValue('82.25')
  }
}

export const ManualCalculation: Story = {
  args: {
    defaultValues: {
      companyId: '1',
      modelName: 'Manual carton',
      lengthMm: '400',
      widthMm: '300',
      heightMm: '200',
      flapMm: '40',
      topPaper: '180',
      flutePaper: '140',
      bottomPaper: '180',
      ply: '5',
      fluteType: 'N',
      ups: '2.5',
      paperRate: '52.50',
      linerRate: '48',
      boxRate: '135',
      conversionRate: '2.50',
      printing: '3.25',
      lamination: '1.25',
      calculationMode: 'manual',
      manualDecalInch: '96.5',
      manualCuttingInch: '82.25'
    }
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('96.50 in')).toBeVisible()
    await expect(canvas.getByText('82.25 in')).toBeVisible()
    await expect(canvas.getByText('₹99.86')).toBeVisible()
  }
}

export const ValidationErrors: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Save box model' }))
    await expect(await canvas.findByText('Select a company')).toBeVisible()
    await expect(await canvas.findByText('Model name is required')).toBeVisible()
    await expect(await canvas.findByText('Select the ply count')).toBeVisible()
    await expect((await canvas.findAllByText('This field is required')).length).toBeGreaterThan(0)
  }
}

export const ServerErrors: Story = {
  args: {
    defaultValues: FILLED_VALUES,
    fieldErrors: {
      modelName: 'A box model with this name already exists for this company.',
      paperRate: 'Paper rate must be a positive whole number of paise.',
      notes: 'Keep notes under 2000 characters.'
    },
    formError: 'The box model could not be saved. Check the highlighted fields.'
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByText('A box model with this name already exists for this company.')
    ).toBeVisible()
    await expect(
      canvas.getByText('Paper rate must be a positive whole number of paise.')
    ).toBeVisible()
    await expect(canvas.getByText('Keep notes under 2000 characters.')).toBeVisible()
    await expect(await canvas.findByRole('alert')).toHaveTextContent(
      'The box model could not be saved'
    )
  }
}

export const EditingLockedCompany: Story = {
  args: {
    defaultValues: FILLED_VALUES,
    companyLocked: true,
    submitLabel: 'Save changes',
    onCancel: fn()
  },
  play: async ({ canvas, userEvent, args }) => {
    await expect(canvas.getByLabelText('Company')).toBeDisabled()
    await expect(canvas.getByLabelText('Model Name')).toBeEnabled()
    await expect(canvas.getByText('Company cannot be changed after creation.')).toBeVisible()
    await userEvent.click(canvas.getByRole('button', { name: 'Cancel' }))
    await expect(args.onCancel).toHaveBeenCalled()
  }
}

export const Saving: Story = {
  args: {
    defaultValues: FILLED_VALUES,
    companyLocked: true,
    submitLabel: 'Save changes',
    onSubmit: fn(() => new Promise<void>(() => undefined)),
    onCancel: fn()
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Save changes' }))
    await expect(await canvas.findByRole('button', { name: 'Saving…' })).toBeDisabled()
    await expect(canvas.getByRole('button', { name: 'Cancel' })).toBeDisabled()
  }
}

export const Submit: Story = {
  play: async ({ args, canvas, userEvent }) => {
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

    await expect(canvas.getByText('₹1.50')).toBeVisible()

    await userEvent.click(canvas.getByRole('button', { name: 'Save box model' }))

    await waitFor(() =>
      expect(args.onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({
          companyId: '1',
          modelName: 'Carton 400 × 300 × 200',
          lengthMm: '400',
          ply: '3',
          fluteType: 'N',
          boxRate: '120',
          manualDecalInch: '',
          manualCuttingInch: ''
        })
      )
    )
  }
}

export const InAppShell: Story = {
  render: (args) => (
    <AppShell items={sidebarItems} activeKey="box-model" onSelect={fn()}>
      <BoxModelForm {...args} />
    </AppShell>
  ),
  parameters: { layout: 'fullscreen' },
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
