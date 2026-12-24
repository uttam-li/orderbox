import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, waitFor } from 'storybook/test'
import { ChallanForm } from './challan-form'
import { SAMPLE_CHALLAN_COMPANIES } from './sample-companies'

const meta = {
  component: ChallanForm,
  args: {
    companies: SAMPLE_CHALLAN_COMPANIES,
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
    defaultValues: {
      challanNumber: '2045',
      challanDate: '2026-12-15',
      companyId: '1',
      notes: 'Deliver to gate 2 before noon.'
    }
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

    await expect(await canvas.findByText('Challan number is required')).toBeVisible()
    await expect(await canvas.findByText('Select the challan date')).toBeVisible()
    await expect(await canvas.findByText('Select a company')).toBeVisible()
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

    await expect(await canvas.findByText('Enter a whole number greater than zero')).toBeVisible()
    await expect(await canvas.findByText('Enter a valid date')).toBeVisible()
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
