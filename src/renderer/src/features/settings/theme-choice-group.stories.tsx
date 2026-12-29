import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn } from 'storybook/test'
import type { ThemePreference } from '@shared/settings'
import { ThemeChoiceGroup } from './theme-choice-group'

function ControlledGroup({
  initialValue,
  disabled,
  onChange
}: {
  initialValue: ThemePreference
  disabled?: boolean | undefined
  onChange: (theme: ThemePreference) => void
}) {
  const [value, setValue] = useState<ThemePreference>(initialValue)
  return (
    <ThemeChoiceGroup
      value={value}
      disabled={disabled ?? false}
      onChange={(next) => {
        setValue(next)
        onChange(next)
      }}
    />
  )
}

const meta = {
  component: ThemeChoiceGroup,
  args: {
    value: 'system',
    onChange: fn(),
    disabled: false
  },
  decorators: [
    (Story) => (
      <div className="w-[min(44rem,calc(100vw-2rem))] bg-background p-6">
        <Story />
      </div>
    )
  ]
} satisfies Meta<typeof ThemeChoiceGroup>

export default meta
type Story = StoryObj<typeof meta>

export const LightSelected: Story = {
  args: { value: 'light' }
}

export const DarkSelected: Story = {
  args: { value: 'dark' }
}

export const SystemSelected: Story = {
  args: { value: 'system' },
  render: (args) => (
    <ControlledGroup initialValue={args.value} disabled={args.disabled} onChange={args.onChange} />
  ),
  play: async ({ args, canvas, userEvent }) => {
    const system = canvas.getByRole('radio', { name: 'System' })
    await expect(system).toBeChecked()
    await expect(canvas.getByRole('radio', { name: 'Light' })).not.toBeChecked()

    await userEvent.click(canvas.getByText('Dark'))
    await expect(canvas.getByRole('radio', { name: 'Dark' })).toBeChecked()
    await expect(system).not.toBeChecked()
    await expect(args.onChange).toHaveBeenCalledWith('dark')

    await userEvent.click(canvas.getByText('Light'))
    await expect(canvas.getByRole('radio', { name: 'Light' })).toBeChecked()
    await expect(args.onChange).toHaveBeenLastCalledWith('light')
  }
}

export const Disabled: Story = {
  args: { value: 'dark', disabled: true },
  play: async ({ canvas }) => {
    for (const name of ['Light', 'Dark', 'System']) {
      await expect(canvas.getByRole('radio', { name })).toBeDisabled()
    }
  }
}
