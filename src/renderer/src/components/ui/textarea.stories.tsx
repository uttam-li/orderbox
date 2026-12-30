import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect } from 'storybook/test'
import { Textarea } from './textarea'

const meta = {
  component: Textarea,
  args: { placeholder: 'Notes for the workshop', 'aria-label': 'Notes' },
  decorators: [
    (Story) => (
      <div className="w-80 bg-background p-6">
        <Story />
      </div>
    )
  ]
} satisfies Meta<typeof Textarea>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  play: async ({ canvas, userEvent }) => {
    const textarea = canvas.getByRole('textbox', { name: 'Notes' })
    await userEvent.type(textarea, 'Handle with care')
    await expect(textarea).toHaveValue('Handle with care')
  }
}

export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('textbox', { name: 'Notes' })).toBeDisabled()
  }
}
