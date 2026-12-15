import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect } from 'storybook/test'
import { Input } from './input'

const meta = {
  component: Input,
  args: { placeholder: 'Title' }
} satisfies Meta<typeof Input>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  play: async ({ canvas, userEvent }) => {
    const input = canvas.getByRole('textbox')
    await userEvent.type(input, 'New note')
    await expect(input).toHaveValue('New note')
  }
}

export const WithValue: Story = {
  args: { defaultValue: 'Migration runner' }
}

export const Disabled: Story = {
  args: { disabled: true, defaultValue: 'Read only' }
}
