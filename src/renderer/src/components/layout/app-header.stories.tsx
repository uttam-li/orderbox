import type { Meta, StoryObj } from '@storybook/react-vite'
import { Menu } from 'lucide-react'
import { Button } from '@renderer/components/ui/button'
import { AppHeader } from './app-header'

const meta = {
  component: AppHeader,
  decorators: [
    (Story) => (
      <div className="min-h-40 bg-background">
        <Story />
      </div>
    )
  ]
} satisfies Meta<typeof AppHeader>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const CustomLogo: Story = {
  args: {
    logo: (
      <span
        aria-hidden="true"
        className="grid size-7 shrink-0 place-items-center rounded-md bg-primary text-[11px] font-bold text-primary-foreground"
      >
        O
      </span>
    )
  }
}

export const WithMenuButton: Story = {
  args: {
    leading: (
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="-ml-1 size-8 shrink-0 px-0 text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-foreground/25"
        aria-label="Open sidebar"
      >
        <Menu />
      </Button>
    )
  }
}
