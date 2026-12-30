import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn } from 'storybook/test'
import type { CreditDetail } from '@shared/credit'
import { CreditRequestError } from './credit-api'
import { CreditDetailView } from './credit-detail-view'

const credit: CreditDetail = {
  id: 42,
  companyId: 1,
  companyName: 'Northwind Packaging',
  creditDate: '2026-12-15',
  amountPaise: '1250050',
  mode: 'bank',
  referenceNumber: 'NEFT-88231',
  notes: 'Received at office.',
  createdAt: '2026-12-15 10:00:00'
}

const meta = {
  component: CreditDetailView,
  args: {
    state: { status: 'ready', credit },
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
} satisfies Meta<typeof CreditDetailView>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await expect(
      canvas.getByRole('heading', { name: 'Credit from Northwind Packaging' })
    ).toBeVisible()
    await expect(canvas.getByText('₹12,500.50')).toBeVisible()
    await expect(canvas.getByText('Bank')).toBeVisible()
    await expect(canvas.getByText('NEFT-88231')).toBeVisible()
    await expect(canvas.getByText('Received at office.')).toBeVisible()

    await userEvent.click(canvas.getByRole('button', { name: 'Edit credit' }))
    await expect(args.onEdit).toHaveBeenCalledWith(42)

    await userEvent.click(canvas.getByRole('button', { name: 'Back to credits' }))
    await expect(args.onBack).toHaveBeenCalled()
  }
}

export const NoOptionalDetails: Story = {
  args: {
    state: {
      status: 'ready',
      credit: { ...credit, mode: 'cash', referenceNumber: null, notes: null }
    }
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Cash')).toBeVisible()
    await expect(canvas.queryByText('Reference number')).not.toBeInTheDocument()
    await expect(canvas.queryByText('Notes')).not.toBeInTheDocument()
  }
}

export const DeleteCancelled: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Delete credit' }))
    await expect(await canvas.findByText('Delete ₹12,500.50 credit?')).toBeVisible()
    await userEvent.click(canvas.getByRole('button', { name: 'Cancel' }))
    await expect(canvas.queryByText('Delete ₹12,500.50 credit?')).not.toBeVisible()
    await expect(args.onDelete).not.toHaveBeenCalled()
  }
}

export const DeleteConfirmed: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Delete credit' }))
    await userEvent.click(canvas.getByRole('button', { name: 'Delete permanently' }))
    await expect(args.onDelete).toHaveBeenCalledWith(42)
    await expect(canvas.queryByText('Delete ₹12,500.50 credit?')).not.toBeVisible()
  }
}

export const DeleteError: Story = {
  args: {
    onDelete: fn(async () => {
      throw new CreditRequestError({
        code: 'INTERNAL',
        message: 'The credit request could not be completed. Try again.'
      })
    })
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Delete credit' }))
    await userEvent.click(canvas.getByRole('button', { name: 'Delete permanently' }))
    await expect(await canvas.findByRole('alert')).toHaveTextContent(
      'The credit request could not be completed. Try again.'
    )
    await expect(canvas.getByText('Delete ₹12,500.50 credit?')).toBeVisible()
  }
}

export const Deleting: Story = {
  args: {
    onDelete: fn<(id: number) => Promise<void>>(() => new Promise<void>(() => undefined))
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Delete credit' }))
    await userEvent.click(canvas.getByRole('button', { name: 'Delete permanently' }))
    await expect(await canvas.findByRole('button', { name: 'Deleting…' })).toBeDisabled()
    await expect(canvas.getByRole('button', { name: 'Cancel' })).toBeDisabled()
  }
}

export const SavedNotice: Story = {
  args: { notice: 'Credit saved.' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('status')).toHaveTextContent('Credit saved.')
  }
}

export const Loading: Story = {
  args: { state: { status: 'loading' } }
}

export const ErrorState: Story = {
  name: 'Error',
  args: {
    state: {
      status: 'error',
      message: 'The credit request could not be completed. Try again.',
      canRetry: true
    }
  },
  play: async ({ canvas, userEvent, args }) => {
    await expect(canvas.getByRole('heading', { name: 'Credit could not be loaded' })).toBeVisible()
    await userEvent.click(canvas.getByRole('button', { name: 'Try again' }))
    await expect(args.onRetry).toHaveBeenCalled()
  }
}

export const NotFound: Story = {
  args: {
    state: { status: 'error', message: 'This credit no longer exists.', canRetry: false }
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('heading', { name: 'Credit not found' })).toBeVisible()
    await expect(canvas.queryByRole('button', { name: 'Try again' })).not.toBeInTheDocument()
  }
}
