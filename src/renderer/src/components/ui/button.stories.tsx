import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn } from 'storybook/test'
import { Button } from './button'

const meta = {
  component: Button,
  args: { children: 'Add note', onClick: fn() },
  argTypes: {
    variant: {
      control: 'select',
      options: ['default', 'destructive', 'outline', 'secondary', 'ghost', 'link']
    },
    size: { control: 'select', options: ['default', 'sm', 'lg', 'icon'] }
  }
} satisfies Meta<typeof Button>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Add note' }))
    await expect(args.onClick).toHaveBeenCalledOnce()
  }
}

export const Outline: Story = {
  args: { variant: 'outline' }
}

export const Ghost: Story = {
  args: { variant: 'ghost' }
}

export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Add note' })).toBeDisabled()
  }
}
