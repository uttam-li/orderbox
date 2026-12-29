import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, waitFor } from 'storybook/test'
import type { CompanyOption } from '@shared/company'
import { CreditForm } from './credit-form'

const companies: CompanyOption[] = [
  { id: 1, name: 'Northwind Packaging' },
  { id: 2, name: 'Acme Packers' }
]

const meta = {
  component: CreditForm,
  args: {
    companies,
    onSubmit: fn()
  },
  decorators: [
    (Story) => (
      <div className="bg-background p-6">
        <Story />
      </div>
    )
  ]
} satisfies Meta<typeof CreditForm>

export default meta
type Story = StoryObj<typeof meta>

export const Empty: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByLabelText('Company')).toHaveValue('')
    await expect(canvas.getByLabelText('Credit Date')).toHaveTextContent('Pick a date')
    await expect(canvas.getByLabelText('Amount')).toHaveValue('')
    await expect(canvas.getByLabelText('Reference Number')).toHaveValue('')
    await expect(canvas.getByLabelText('Notes')).toHaveValue('')
    await expect(canvas.getByRole('radio', { name: 'Bank' })).toBeChecked()
  }
}

export const Prefilled: Story = {
  args: {
    defaultValues: {
      companyId: '1',
      creditDate: '2026-12-15',
      amount: '12500.50',
      mode: 'cash',
      referenceNumber: 'CASH-204',
      notes: 'Received at office.'
    }
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByLabelText('Company')).toHaveValue('1')
    await expect(canvas.getByLabelText('Credit Date')).toHaveTextContent('2026')
    await expect(canvas.getByLabelText('Amount')).toHaveValue('12500.50')
    await expect(canvas.getByLabelText('Reference Number')).toHaveValue('CASH-204')
    await expect(canvas.getByLabelText('Notes')).toHaveValue('Received at office.')
    await expect(canvas.getByRole('radio', { name: 'Cash' })).toBeChecked()
  }
}

export const ValidationErrors: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Save credit' }))

    await expect(await canvas.findByText('Select a company.')).toBeVisible()
    await expect(await canvas.findByText('Enter a real date in YYYY-MM-DD format.')).toBeVisible()
    await expect(await canvas.findByText('Amount is required.')).toBeVisible()
  }
}

export const InvalidValues: Story = {
  args: {
    defaultValues: {
      companyId: '1',
      creditDate: '2026-02-30',
      amount: '0',
      referenceNumber: 'x'.repeat(121),
      notes: 'x'.repeat(2001)
    }
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Save credit' }))

    await expect(
      await canvas.findByText('Enter an amount greater than zero with up to two decimal places.')
    ).toBeVisible()
    await expect(await canvas.findByText('Enter a real date in YYYY-MM-DD format.')).toBeVisible()
    await expect(
      await canvas.findByText('Keep the reference number under 120 characters.')
    ).toBeVisible()
    await expect(await canvas.findByText('Keep notes under 2000 characters.')).toBeVisible()
  }
}

export const ServerFieldErrors: Story = {
  args: {
    defaultValues: {
      companyId: '1',
      creditDate: '2026-12-15',
      amount: '12500.50'
    },
    fieldErrors: {
      companyId: 'Select an existing company.',
      amount: 'Enter an amount greater than zero with up to two decimal places.'
    },
    formError: 'Check the highlighted fields.'
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('Select an existing company.')).toBeVisible()
    await expect(
      await canvas.findByText('Enter an amount greater than zero with up to two decimal places.')
    ).toBeVisible()
    await expect(canvas.getByRole('alert')).toHaveTextContent('Check the highlighted fields.')
  }
}

export const Submit: Story = {
  args: {
    defaultValues: { creditDate: '2026-12-15' }
  },
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.selectOptions(canvas.getByLabelText('Company'), '1')
    await userEvent.type(canvas.getByLabelText('Amount'), ' 12500.50 ')
    await userEvent.click(canvas.getByText('Cash'))
    await userEvent.type(canvas.getByLabelText('Reference Number'), ' CASH-204 ')
    await userEvent.type(canvas.getByLabelText('Notes'), ' Received at office. ')
    await userEvent.click(canvas.getByRole('button', { name: 'Save credit' }))

    await waitFor(() =>
      expect(args.onSubmit).toHaveBeenCalledWith({
        companyId: '1',
        creditDate: '2026-12-15',
        amount: '12500.50',
        mode: 'cash',
        referenceNumber: 'CASH-204',
        notes: 'Received at office.'
      })
    )
  }
}

export const Cancelled: Story = {
  args: {
    onCancel: fn()
  },
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Cancel' }))
    await expect(args.onCancel).toHaveBeenCalledOnce()
  }
}
