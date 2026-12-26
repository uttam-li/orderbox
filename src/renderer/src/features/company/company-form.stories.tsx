import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn } from 'storybook/test'
import { CompanyForm } from './company-form'

const meta = {
  component: CompanyForm,
  args: { onSubmit: fn() },
  decorators: [
    (Story) => (
      <div className="bg-background p-6">
        <Story />
      </div>
    )
  ]
} satisfies Meta<typeof CompanyForm>

export default meta
type Story = StoryObj<typeof meta>

export const Empty: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.type(canvas.getByLabelText('Company name'), '  Northwind Packaging  ')
    await userEvent.type(canvas.getByLabelText('Amount'), '1250.50')
    await userEvent.click(canvas.getByRole('radio', { name: /Advance/ }))
    await userEvent.click(canvas.getByRole('button', { name: 'Save company' }))

    await expect(args.onSubmit).toHaveBeenCalledWith({
      name: 'Northwind Packaging',
      openingBalance: '1250.50',
      direction: 'advance',
      openingDate: ''
    })
  }
}

export const Prefilled: Story = {
  args: {
    defaultValues: {
      name: 'Northwind Packaging',
      openingBalance: '12500.50',
      direction: 'advance',
      openingDate: '2026-12-01'
    },
    submitLabel: 'Save changes',
    onCancel: fn()
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByLabelText('Company name')).toHaveValue('Northwind Packaging')
    await expect(canvas.getByLabelText('Amount')).toHaveValue('12500.50')
    await expect(canvas.getByRole('radio', { name: /Advance/ })).toBeChecked()
  }
}

export const ValidationErrors: Story = {
  args: { defaultValues: { openingBalance: '12,5' } },
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Save company' }))
    await expect(await canvas.findByText('Company name is required')).toBeVisible()
    await expect(await canvas.findByText('Enter an amount like 1250 or 1250.50')).toBeVisible()
    await expect(args.onSubmit).not.toHaveBeenCalled()
  }
}

export const ServerErrors: Story = {
  args: {
    defaultValues: {
      name: 'Acme Packers',
      openingBalance: '500',
      direction: 'owed',
      openingDate: ''
    },
    fieldErrors: {
      name: 'A company with this name already exists.',
      openingBalance: 'Enter a positive amount in paise, such as 125000.'
    },
    formError: 'The company could not be saved. Check the highlighted fields.'
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('A company with this name already exists.')).toBeVisible()
    await expect(await canvas.findByRole('alert')).toHaveTextContent(
      'The company could not be saved'
    )
  }
}

export const OpeningBalanceLocked: Story = {
  args: {
    defaultValues: {
      name: 'Acme Packers',
      openingBalance: '12500.50',
      direction: 'owed',
      openingDate: '2026-04-01'
    },
    openingBalanceLocked: true,
    submitLabel: 'Save changes',
    onCancel: fn()
  },
  play: async ({ canvas, userEvent, args }) => {
    await expect(canvas.getByLabelText('Amount')).toBeDisabled()
    await expect(canvas.getByLabelText('As of')).toBeDisabled()
    await expect(canvas.getByRole('radio', { name: /Owed/ })).toBeDisabled()
    await expect(canvas.getByLabelText('Company name')).toBeEnabled()
    await userEvent.click(canvas.getByRole('button', { name: 'Cancel' }))
    await expect(args.onCancel).toHaveBeenCalled()
  }
}

export const Saving: Story = {
  args: {
    defaultValues: { name: 'Northwind Packaging' },
    onSubmit: fn(() => new Promise<void>(() => undefined))
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Save company' }))
    await expect(await canvas.findByRole('button', { name: 'Saving…' })).toBeDisabled()
  }
}
