import type { Meta, StoryObj } from '@storybook/react-vite'
import { PageFrame } from './page-frame'

const meta = {
  component: PageFrame,
  args: {
    children: (
      <div className="rounded-md border border-dashed border-border bg-card p-5 text-sm text-body">
        Page content
      </div>
    )
  },
  decorators: [
    (Story) => (
      <div className="min-h-dvh bg-background">
        <Story />
      </div>
    )
  ]
} satisfies Meta<typeof PageFrame>

export default meta
type Story = StoryObj<typeof meta>

export const FormWidth: Story = {}

export const RecordWidth: Story = {
  args: { width: 'record' }
}
