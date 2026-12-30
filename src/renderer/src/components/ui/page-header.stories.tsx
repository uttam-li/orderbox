import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn } from 'storybook/test'
import { Button } from './button'
import { Card, CardContent } from './card'
import { PageFrame } from './page-frame'
import { PageHeader } from './page-header'

const meta = {
  component: PageHeader,
  args: {
    back: { label: 'Back to companies', onClick: fn() },
    title: 'Add company'
  },
  render: (args) => (
    <div className="min-h-dvh bg-background">
      <PageFrame width="form">
        <PageHeader {...args} />
        <Card>
          <CardContent className="text-sm text-body">Form content</CardContent>
        </Card>
      </PageFrame>
    </div>
  )
} satisfies Meta<typeof PageHeader>

export default meta
type Story = StoryObj<typeof meta>

export const CreateForm: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await expect(canvas.getByRole('heading', { level: 1, name: 'Add company' })).toBeVisible()
    const back = canvas.getByRole('button', { name: 'Back to companies' })
    await expect(back).toBeVisible()

    await userEvent.click(back)
    await expect(args.back.onClick).toHaveBeenCalledOnce()
  }
}

export const EditForm: Story = {
  args: {
    back: { label: 'Back to box model details', onClick: fn() },
    title: 'Edit box model',
    description: 'The company cannot be changed.'
  },
  play: async ({ args, canvas, userEvent }) => {
    await expect(canvas.getByRole('heading', { level: 1, name: 'Edit box model' })).toBeVisible()
    await expect(canvas.getByText('The company cannot be changed.')).toBeVisible()

    await userEvent.click(canvas.getByRole('button', { name: 'Back to box model details' }))
    await expect(args.back.onClick).toHaveBeenCalledOnce()
  }
}

export const RecordPage: Story = {
  args: {
    title: 'Carton 400 × 300 × 200',
    description: 'Box specification for Northwind Packaging.',
    actions: (
      <Button type="button" variant="outline">
        Edit box model
      </Button>
    )
  },
  render: (args) => (
    <div className="min-h-dvh bg-background">
      <PageFrame width="record">
        <PageHeader {...args} />
        <Card>
          <CardContent className="text-sm text-body">Record content</CardContent>
        </Card>
      </PageFrame>
    </div>
  ),
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('heading', { level: 1, name: 'Carton 400 × 300 × 200' })
    ).toBeVisible()
    await expect(canvas.getByRole('button', { name: 'Edit box model' })).toBeVisible()
  }
}

export const LoadingState: Story = {
  name: 'Loading',
  args: {
    title: undefined,
    loading: true
  },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole('heading')).not.toBeInTheDocument()
    await expect(canvas.getByRole('button', { name: 'Back to companies' })).toBeVisible()
  }
}

export const LongTitle: Story = {
  args: {
    title: 'Northwind Packaging and Distribution Private Limited carton specification'
  }
}
