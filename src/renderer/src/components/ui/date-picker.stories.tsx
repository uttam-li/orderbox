import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, screen } from 'storybook/test'
import { DatePicker } from './date-picker'

const meta = {
  component: DatePicker,
  args: { onChange: fn() },
  decorators: [
    (Story) => (
      <div className="w-64 bg-background p-6">
        <Story />
      </div>
    )
  ]
} satisfies Meta<typeof DatePicker>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  play: async ({ canvas, userEvent }) => {
    const trigger = canvas.getByRole('button', { name: /pick a date/i })
    await userEvent.click(trigger)
    await expect(await screen.findByRole('grid')).toBeVisible()
    await userEvent.keyboard('{Escape}')
    await expect(trigger).toHaveAttribute('aria-expanded', 'false')
  }
}

export const WithValue: Story = {
  args: { value: '2026-12-15' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: /2026/ })).toBeVisible()
  }
}

export const Invalid: Story = {
  args: { value: '2026-12-15', invalid: true }
}

export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: /pick a date/i })).toBeDisabled()
  }
}
