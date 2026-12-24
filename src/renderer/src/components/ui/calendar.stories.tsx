import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn } from 'storybook/test'
import { Calendar } from './calendar'

/**
 * DayPicker's props are a union over selection modes, which Storybook cannot
 * infer args from, so the single-date shape is spelled out here.
 */
type SingleCalendarArgs = {
  mode: 'single'
  selected?: Date
  defaultMonth?: Date
  onSelect?: (date: Date | undefined) => void
}

const meta: Meta<SingleCalendarArgs> = {
  component: Calendar,
  args: {
    mode: 'single',
    onSelect: fn(),
    defaultMonth: new Date(2026, 11, 1)
  },
  decorators: [
    (Story) => (
      <div className="w-fit rounded-md border border-border bg-card">
        <Story />
      </div>
    )
  ]
}

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: /December 20th, 2026/ }))
    await expect(args.onSelect).toHaveBeenCalled()
  }
}

export const Selected: Story = {
  args: { selected: new Date(2026, 11, 15) },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('gridcell', { name: /December 15th, 2026/ })).toHaveAttribute(
      'aria-selected',
      'true'
    )
  }
}
