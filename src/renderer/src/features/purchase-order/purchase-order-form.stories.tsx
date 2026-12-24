import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, waitFor } from 'storybook/test'
import { PurchaseOrderForm } from './purchase-order-form'
import {
  SAMPLE_PURCHASE_ORDER_COMPANIES,
  SAMPLE_PURCHASE_ORDER_MODELS
} from './sample-order-options'

const meta = {
  component: PurchaseOrderForm,
  args: {
    companies: SAMPLE_PURCHASE_ORDER_COMPANIES,
    models: SAMPLE_PURCHASE_ORDER_MODELS,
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
    defaultValues: {
      poNumber: '1042',
      poDate: '2026-12-15',
      companyId: '1',
      modelId: '1',
      boxOrder: '1200'
    }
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

    await expect(await canvas.findByText('Purchase order number is required')).toBeVisible()
    await expect(await canvas.findByText('Select the purchase order date')).toBeVisible()
    await expect(await canvas.findByText('Select a company')).toBeVisible()
    await expect(await canvas.findByText('Select a box model')).toBeVisible()
    await expect(await canvas.findByText('Box order is required')).toBeVisible()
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

    await expect(await canvas.findByText('Enter a valid date')).toBeVisible()
    await expect(await canvas.findByText('Select a box model for this company')).toBeVisible()
    await expect(await canvas.findAllByText('Enter a whole number greater than zero')).toHaveLength(
      2
    )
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
