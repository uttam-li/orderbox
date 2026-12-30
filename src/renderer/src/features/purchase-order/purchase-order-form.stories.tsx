import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, waitFor } from 'storybook/test'
import type { BoxModelOption } from '@shared/box-model'
import type { CompanyOption } from '@shared/company'
import { PurchaseOrderForm } from './purchase-order-form'

const companies: CompanyOption[] = [
  { id: 1, name: 'Northwind Packaging' },
  { id: 2, name: 'Acme Packers' }
]

const models: BoxModelOption[] = [
  { id: 1, companyId: 1, modelName: 'Carton 400 × 300 × 200' },
  { id: 2, companyId: 1, modelName: 'Shipper 500 × 400 × 300' },
  { id: 3, companyId: 2, modelName: 'Promo carton 250 × 200 × 150' }
]

const FILLED_VALUES = {
  poNumber: '1042',
  poDate: '2026-12-15',
  companyId: '1',
  modelId: '1',
  boxOrder: '1200'
}

const meta = {
  component: PurchaseOrderForm,
  args: {
    companies,
    models,
    onSubmit: fn()
  },
  decorators: [
    (Story) => (
      <div className="bg-background p-6">
        <Story />
      </div>
    )
  ]
} satisfies Meta<typeof PurchaseOrderForm>

export default meta
type Story = StoryObj<typeof meta>

export const Empty: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByLabelText('Purchase Order Number')).toHaveValue('')
    await expect(canvas.getByLabelText('Purchase Order Date')).toHaveTextContent('Pick a date')
    await expect(canvas.getByLabelText('Company')).toHaveValue('')
    await expect(canvas.getByLabelText('Box Model')).toBeDisabled()
    await expect(canvas.getByLabelText('Box Order')).toHaveValue('')
  }
}

export const Prefilled: Story = {
  args: {
    defaultValues: FILLED_VALUES
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByLabelText('Purchase Order Number')).toHaveValue('1042')
    await expect(canvas.getByLabelText('Purchase Order Date')).toHaveTextContent('2026')
    await expect(canvas.getByLabelText('Company')).toHaveValue('1')
    await expect(canvas.getByLabelText('Box Model')).toHaveValue('1')
    await expect(canvas.getByLabelText('Box Order')).toHaveValue('1200')
  }
}

export const CompanyModelFiltering: Story = {
  play: async ({ canvas, userEvent }) => {
    const company = canvas.getByLabelText('Company')
    const model = canvas.getByLabelText('Box Model')

    await expect(model).toBeDisabled()
    await userEvent.selectOptions(company, '1')
    await expect(model).toBeEnabled()

    await userEvent.selectOptions(model, '1')
    await expect(model).toHaveValue('1')

    await userEvent.selectOptions(company, '2')
    await expect(model).toHaveValue('')
    await expect(canvas.queryByRole('option', { name: 'Carton 400 × 300 × 200' })).toBeNull()
    await expect(
      canvas.getByRole('option', { name: 'Promo carton 250 × 200 × 150' })
    ).toBeInTheDocument()
  }
}

export const ValidationErrors: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Save purchase order' }))

    await expect(
      await canvas.findByText('Purchase order number must be a whole number greater than zero.')
    ).toBeVisible()
    await expect(await canvas.findByText('Enter a real date in YYYY-MM-DD format.')).toBeVisible()
    await expect(await canvas.findByText('Select a company.')).toBeVisible()
    await expect(await canvas.findByText('Select a box model.')).toBeVisible()
    await expect(
      await canvas.findByText('Box order must be a whole number greater than zero.')
    ).toBeVisible()
  }
}

export const InvalidValues: Story = {
  args: {
    defaultValues: {
      poNumber: '0',
      poDate: '2026-02-30',
      companyId: '1',
      modelId: '3',
      boxOrder: '12.5'
    }
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Save purchase order' }))

    await expect(await canvas.findByText('Enter a real date in YYYY-MM-DD format.')).toBeVisible()
    await expect(await canvas.findByText('Select a box model for this company.')).toBeVisible()
    await expect(
      await canvas.findByText('Purchase order number must be a whole number greater than zero.')
    ).toBeVisible()
    await expect(
      await canvas.findByText('Box order must be a whole number greater than zero.')
    ).toBeVisible()
  }
}

export const ServerErrors: Story = {
  args: {
    defaultValues: FILLED_VALUES,
    fieldErrors: {
      poNumber: 'A purchase order with this number already exists.',
      modelId: 'Select an existing box model.'
    },
    formError: 'The purchase order could not be saved. Check the highlighted fields.'
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByText('A purchase order with this number already exists.')
    ).toBeVisible()
    await expect(canvas.getByText('Select an existing box model.')).toBeVisible()
    await expect(await canvas.findByRole('alert')).toHaveTextContent(
      'The purchase order could not be saved. Check the highlighted fields.'
    )
  }
}

export const EditingWithCancel: Story = {
  args: {
    defaultValues: FILLED_VALUES,
    submitLabel: 'Save changes',
    onCancel: fn()
  },
  play: async ({ canvas, userEvent, args }) => {
    await expect(canvas.getByRole('button', { name: 'Save changes' })).toBeVisible()
    await userEvent.click(canvas.getByRole('button', { name: 'Cancel' }))
    await expect(args.onCancel).toHaveBeenCalled()
    await expect(args.onSubmit).not.toHaveBeenCalled()
  }
}

export const Saving: Story = {
  args: {
    defaultValues: FILLED_VALUES,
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
  args: {
    defaultValues: { poDate: '2026-12-15' }
  },
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.type(canvas.getByLabelText('Purchase Order Number'), ' 1042 ')
    await userEvent.selectOptions(canvas.getByLabelText('Company'), '1')
    await userEvent.selectOptions(canvas.getByLabelText('Box Model'), '1')
    await userEvent.type(canvas.getByLabelText('Box Order'), ' 1200 ')
    await userEvent.click(canvas.getByRole('button', { name: 'Save purchase order' }))

    await waitFor(() =>
      expect(args.onSubmit).toHaveBeenCalledWith({
        poNumber: '1042',
        poDate: '2026-12-15',
        companyId: '1',
        modelId: '1',
        boxOrder: '1200'
      })
    )
  }
}
