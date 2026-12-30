import type { Meta, StoryObj } from '@storybook/react-vite'
import { Input } from './input'
import { Field } from './field'

const meta = {
  component: Field,
  args: {
    label: 'Company name',
    htmlFor: 'field-company-name',
    children: <Input id="field-company-name" placeholder="Northwind Packaging" />
  },
  decorators: [
    (Story) => (
      <div className="w-80 bg-background p-6">
        <Story />
      </div>
    )
  ]
} satisfies Meta<typeof Field>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const WithHint: Story = {
  args: {
    hint: 'As printed on the order',
    children: <Input id="field-company-name" placeholder="Northwind Packaging" />
  }
}

export const WithError: Story = {
  args: {
    error: 'Company name is required',
    children: (
      <Input id="field-company-name" placeholder="Northwind Packaging" aria-invalid="true" />
    )
  }
}

export const Required: Story = {
  args: {
    required: true,
    children: (
      <Input id="field-company-name" placeholder="Northwind Packaging" aria-required="true" />
    )
  }
}
