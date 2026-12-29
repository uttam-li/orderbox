import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, waitFor } from 'storybook/test'
import type { CompanyOption } from '@shared/company'
import { ChallanForm } from './challan-form'

const companies: CompanyOption[] = [
  { id: 1, name: 'Northwind Packaging' },
  { id: 2, name: 'Acme Packers' }
]

const FILLED_VALUES = {
  challanNumber: '2045',
  challanDate: '2026-12-15',
  companyId: '1',
  notes: 'Deliver to gate 2 before noon.'
}

const meta = {
  component: ChallanForm,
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
} satisfies Meta<typeof ChallanForm>

export default meta
type Story = StoryObj<typeof meta>

export const Empty: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByLabelText('Challan Number')).toHaveValue('')
    await expect(canvas.getByLabelText('Challan Date')).toHaveTextContent('Pick a date')
    await expect(canvas.getByLabelText('Company')).toHaveValue('')
    await expect(canvas.getByLabelText('Notes')).toHaveValue('')
  }
}

export const Prefilled: Story = {
  args: {
    defaultValues: FILLED_VALUES
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByLabelText('Challan Number')).toHaveValue('2045')
    await expect(canvas.getByLabelText('Challan Date')).toHaveTextContent('2026')
    await expect(canvas.getByLabelText('Company')).toHaveValue('1')
    await expect(canvas.getByLabelText('Notes')).toHaveValue('Deliver to gate 2 before noon.')
  }
}

export const ValidationErrors: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Save challan' }))

    await expect(
      await canvas.findByText('Challan number must be a whole number greater than zero.')
    ).toBeVisible()
    await expect(await canvas.findByText('Enter a real date in YYYY-MM-DD format.')).toBeVisible()
    await expect(await canvas.findByText('Select a company.')).toBeVisible()
  }
}

export const InvalidValues: Story = {
  args: {
    defaultValues: {
      challanNumber: '0',
      challanDate: '2026-02-30',
      companyId: '1'
    }
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Save challan' }))

    await expect(
      await canvas.findByText('Challan number must be a whole number greater than zero.')
    ).toBeVisible()
    await expect(await canvas.findByText('Enter a real date in YYYY-MM-DD format.')).toBeVisible()
  }
}

export const ServerErrors: Story = {
  args: {
    defaultValues: FILLED_VALUES,
    fieldErrors: {
      challanNumber: 'A challan with this number already exists.',
      companyId: 'Select an existing company.'
    },
    formError: 'The challan could not be saved. Check the highlighted fields.'
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('A challan with this number already exists.')).toBeVisible()
    await expect(canvas.getByText('Select an existing company.')).toBeVisible()
    await expect(await canvas.findByRole('alert')).toHaveTextContent(
      'The challan could not be saved. Check the highlighted fields.'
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
    defaultValues: { challanDate: '2026-12-15' }
  },
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.type(canvas.getByLabelText('Challan Number'), ' 2045 ')
    await userEvent.selectOptions(canvas.getByLabelText('Company'), '1')
    await userEvent.type(canvas.getByLabelText('Notes'), ' Deliver to gate 2 before noon. ')
    await userEvent.click(canvas.getByRole('button', { name: 'Save challan' }))

    await waitFor(() =>
      expect(args.onSubmit).toHaveBeenCalledWith({
        challanNumber: '2045',
        challanDate: '2026-12-15',
        companyId: '1',
        notes: 'Deliver to gate 2 before noon.'
      })
    )
  }
}
