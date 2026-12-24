import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn } from 'storybook/test'
import { Select } from './select'

const meta = {
  component: Select,
  args: {
    'aria-label': 'Company',
    onChange: fn(),
    children: (
      <>
        <option value="">Select a company</option>
        <option value="1">Northwind Packaging</option>
        <option value="2">Acme Packers</option>
      </>
    )
  },
  decorators: [
    (Story) => (
      <div className="w-72 bg-background p-6">
        <Story />
      </div>
    )
  ]
} satisfies Meta<typeof Select>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  play: async ({ canvas, userEvent }) => {
    const select = canvas.getByRole('combobox', { name: 'Company' })
    await userEvent.selectOptions(select, '2')
    await expect(select).toHaveValue('2')
  }
}

export const WithValue: Story = {
  args: { defaultValue: '1' }
}

export const Invalid: Story = {
  args: { defaultValue: '1', 'aria-invalid': true }
}

export const Disabled: Story = {
  args: { disabled: true }
}
