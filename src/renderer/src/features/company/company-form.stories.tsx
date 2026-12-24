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

export const Empty: Story = {}

export const Prefilled: Story = {
  args: {
    defaultValues: {
      name: 'Northwind Packaging',
      openingBalance: '12500.50',
      direction: 'advance',
      openingDate: '2026-12-01'
    }
  }
}

export const ValidationErrors: Story = {
  args: { defaultValues: { openingBalance: '12,5' } },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Save company' }))
    await expect(await canvas.findByText('Company name is required')).toBeVisible()
    await expect(await canvas.findByText('Enter an amount like 1250 or 1250.50')).toBeVisible()
  }
}
