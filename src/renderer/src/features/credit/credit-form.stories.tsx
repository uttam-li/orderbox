import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, waitFor } from 'storybook/test'
import { CreditForm } from './credit-form'
import { SAMPLE_CREDIT_COMPANIES } from './sample-companies'

const meta = {
  component: CreditForm,
  args: {
    companies: SAMPLE_CREDIT_COMPANIES,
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

    await expect(await canvas.findByText('Select a company')).toBeVisible()
    await expect(await canvas.findByText('Select the credit date')).toBeVisible()
    await expect(await canvas.findByText('Amount is required')).toBeVisible()
  }
}

export const InvalidValues: Story = {
  args: {
    defaultValues: {
      companyId: '1',
      creditDate: '2026-02-30',
      amount: '0'
    }
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Save credit' }))

    await expect(await canvas.findByText('Enter a valid date')).toBeVisible()
    await expect(await canvas.findByText('Amount must be greater than zero')).toBeVisible()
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
