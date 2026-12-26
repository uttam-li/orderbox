import { useForm, useWatch } from 'react-hook-form'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect } from 'storybook/test'
import { RadioCardGroup, type RadioCardOption } from './radio-group'

const meta = {
  parameters: { layout: 'centered' },
  decorators: [
    (Story) => (
      <div className="w-[420px] bg-background p-6">
        <Story />
      </div>
    )
  ]
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

const DIRECTION_OPTIONS: RadioCardOption[] = [
  { value: 'owed', label: 'Owed', description: 'The company owes you.' },
  { value: 'advance', label: 'Advance', description: 'You hold their advance.' }
]

function CardsDemo({ disabled = false }: { disabled?: boolean }) {
  const { register, control } = useForm<{ direction: string }>({
    defaultValues: { direction: 'owed' }
  })
  const direction = useWatch({ control, name: 'direction' })
  return (
    <form>
      <RadioCardGroup
        legend="Direction"
        options={DIRECTION_OPTIONS}
        selectedValue={direction}
        inputProps={register('direction')}
        layout="cards"
        disabled={disabled}
      />
    </form>
  )
}

function SegmentsDemo({
  required = false,
  size
}: {
  required?: boolean
  size?: 'default' | 'compact'
}) {
  const { register, control } = useForm<{ ply: string }>({
    defaultValues: { ply: '5' }
  })
  const ply = useWatch({ control, name: 'ply' })
  return (
    <form>
      <RadioCardGroup
        legend="Ply"
        options={['3', '5', '7', '9'].map((value) => ({ value, label: `${value} ply` }))}
        selectedValue={ply}
        inputProps={register('ply')}
        layout="segments"
        {...(size ? { size } : {})}
        required={required}
      />
    </form>
  )
}

export const Cards: Story = {
  render: () => <CardsDemo />,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByText('Advance'))
    await expect(canvas.getByRole('radio', { name: 'Advance' })).toBeChecked()
  }
}

export const Disabled: Story = {
  render: () => <CardsDemo disabled />,
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('radio', { name: /Owed/ })).toBeDisabled()
    await expect(canvas.getByRole('radio', { name: /Advance/ })).toBeDisabled()
  }
}

export const Segments: Story = {
  render: () => <SegmentsDemo />,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByText('3 ply'))
    await expect(canvas.getByRole('radio', { name: '3 ply' })).toBeChecked()
  }
}

export const CompactSegments: Story = {
  render: () => <SegmentsDemo size="compact" />,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByText('7 ply'))
    await expect(canvas.getByRole('radio', { name: '7 ply' })).toBeChecked()
  }
}

export const Required: Story = {
  render: () => <SegmentsDemo required />,
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByText('*')).toBeVisible()
    await userEvent.click(canvas.getByText('3 ply'))
    await expect(canvas.getByRole('radio', { name: '3 ply' })).toBeChecked()
  }
}
