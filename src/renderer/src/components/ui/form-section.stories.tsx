import type { Meta, StoryObj } from '@storybook/react-vite'
import { Field } from './field'
import { FormSection } from './form-section'
import { Input } from './input'

const meta = {
  component: FormSection,
  args: {
    title: 'Basic Information',
    description: 'Company and model configuration',
    children: (
      <Field label="Model Name" htmlFor="form-section-model-name">
        <Input id="form-section-model-name" placeholder="Enter model name" />
      </Field>
    )
  },
  decorators: [
    (Story) => (
      <div className="w-96 bg-background p-6">
        <Story />
      </div>
    )
  ]
} satisfies Meta<typeof FormSection>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const WithoutDescription: Story = {
  args: {
    title: 'Box Dimensions (MM)',
    description: undefined
  }
}
