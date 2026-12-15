import type { Meta, StoryObj } from '@storybook/react-vite'
import { Card, CardContent, CardHeader, CardTitle } from './card'

const meta = {
  component: Card,
  decorators: [
    (Story) => (
      <div className="max-w-md">
        <Story />
      </div>
    )
  ]
} satisfies Meta<typeof Card>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: () => (
    <Card>
      <CardHeader>
        <CardTitle>IPC contract review</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-[15px] leading-[1.7] text-body">
          Channel names and payload types live in shared code, and Main validates every payload
          before it touches the database.
        </p>
      </CardContent>
    </Card>
  )
}
