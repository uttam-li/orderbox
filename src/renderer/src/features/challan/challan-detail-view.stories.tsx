import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn } from 'storybook/test'
import type { ChallanDetail } from '@shared/challan'
import { ChallanRequestError } from './challan-api'
import { ChallanDetailView } from './challan-detail-view'

const challan: ChallanDetail = {
  id: 42,
  challanNumber: 2045,
  challanDate: '2026-12-15',
  companyId: 1,
  companyName: 'Northwind Packaging',
  notes: 'Deliver to gate 2 before noon.',
  pdfPath: null,
  createdAt: '2026-12-15 10:00:00'
}

const meta = {
  component: ChallanDetailView,
  args: {
    state: { status: 'ready', challan },
    onBack: fn(),
    onEdit: fn(),
    onRetry: fn(),
    onDelete: fn<(id: number) => Promise<void>>(async () => undefined)
  },
  decorators: [
    (Story) => (
      <div className="min-h-dvh bg-background">
        <Story />
      </div>
    )
  ]
} satisfies Meta<typeof ChallanDetailView>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await expect(canvas.getByRole('heading', { name: 'Challan 2045' })).toBeVisible()
    await expect(canvas.getByText('Northwind Packaging')).toBeVisible()
    await expect(canvas.getByText('Deliver to gate 2 before noon.')).toBeVisible()

    await userEvent.click(canvas.getByRole('button', { name: 'Edit challan' }))
    await expect(args.onEdit).toHaveBeenCalledWith(42)

    await userEvent.click(canvas.getByRole('button', { name: 'Back to challans' }))
    await expect(args.onBack).toHaveBeenCalled()
  }
}

export const NoNotes: Story = {
  args: {
    state: { status: 'ready', challan: { ...challan, notes: null } }
  },
  play: async ({ canvas }) => {
    await expect(canvas.queryByText('Notes')).not.toBeInTheDocument()
  }
}

export const DeleteCancelled: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Delete challan' }))
    await expect(await canvas.findByText('Delete Challan 2045?')).toBeVisible()
    await userEvent.click(canvas.getByRole('button', { name: 'Cancel' }))
    await expect(canvas.queryByText('Delete Challan 2045?')).not.toBeVisible()
    await expect(args.onDelete).not.toHaveBeenCalled()
  }
}

export const DeleteConfirmed: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Delete challan' }))
    await userEvent.click(canvas.getByRole('button', { name: 'Delete permanently' }))
    await expect(args.onDelete).toHaveBeenCalledWith(42)
    await expect(canvas.queryByText('Delete Challan 2045?')).not.toBeVisible()
  }
}

export const DeleteError: Story = {
  args: {
    onDelete: fn(async () => {
      throw new ChallanRequestError({
        code: 'INTERNAL',
        message: 'The challan request could not be completed. Try again.'
      })
    })
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Delete challan' }))
    await userEvent.click(canvas.getByRole('button', { name: 'Delete permanently' }))
    await expect(await canvas.findByRole('alert')).toHaveTextContent(
      'The challan request could not be completed. Try again.'
    )
    await expect(canvas.getByText('Delete Challan 2045?')).toBeVisible()
  }
}

export const Deleting: Story = {
  args: {
    onDelete: fn<(id: number) => Promise<void>>(() => new Promise<void>(() => undefined))
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Delete challan' }))
    await userEvent.click(canvas.getByRole('button', { name: 'Delete permanently' }))
    await expect(await canvas.findByRole('button', { name: 'Deleting…' })).toBeDisabled()
    await expect(canvas.getByRole('button', { name: 'Cancel' })).toBeDisabled()
  }
}

export const SavedNotice: Story = {
  args: { notice: 'Challan saved.' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('status')).toHaveTextContent('Challan saved.')
  }
}

export const Loading: Story = {
  args: { state: { status: 'loading' } }
}

export const ErrorState: Story = {
  args: {
    state: {
      status: 'error',
      message: 'The challan request could not be completed. Try again.',
      canRetry: true
    }
  },
  play: async ({ canvas, userEvent, args }) => {
    await expect(canvas.getByRole('heading', { name: 'Challan could not be loaded' })).toBeVisible()
    await userEvent.click(canvas.getByRole('button', { name: 'Try again' }))
    await expect(args.onRetry).toHaveBeenCalled()
  }
}

export const NotFound: Story = {
  args: {
    state: { status: 'error', message: 'This challan no longer exists.', canRetry: false }
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('heading', { name: 'Challan not found' })).toBeVisible()
    await expect(canvas.queryByRole('button', { name: 'Try again' })).not.toBeInTheDocument()
  }
}
