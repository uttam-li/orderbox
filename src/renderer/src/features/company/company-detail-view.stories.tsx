import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn } from 'storybook/test'
import type { CompanyDetail } from '@shared/company'
import { CompanyRequestError } from './company-api'
import { CompanyDetailView } from './company-detail-view'

const company: CompanyDetail = {
  id: 42,
  name: 'Northwind Packaging',
  openingBalance: {
    amountPaise: '1250050',
    direction: 'owed',
    openingDate: '2026-04-01'
  },
  createdAt: '2026-04-01 09:00:00',
  updatedAt: '2026-04-02 10:15:00',
  capabilities: { canEditOpeningBalance: true, canDelete: true }
}

const meta = {
  component: CompanyDetailView,
  args: {
    state: { status: 'ready', company },
    onBack: fn(),
    onEdit: fn(),
    onRetry: fn(),
    onDelete: fn(async () => undefined)
  },
  decorators: [
    (Story) => (
      <div className="min-h-dvh bg-background">
        <Story />
      </div>
    )
  ]
} satisfies Meta<typeof CompanyDetailView>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await expect(canvas.getByRole('heading', { name: 'Northwind Packaging' })).toBeVisible()
    await expect(canvas.getByText('₹12,500.50')).toBeVisible()

    await userEvent.click(canvas.getByRole('button', { name: 'Edit company' }))
    await expect(args.onEdit).toHaveBeenCalledWith(42)

    await userEvent.click(canvas.getByRole('button', { name: 'Back to companies' }))
    await expect(args.onBack).toHaveBeenCalled()
  }
}

export const DeleteCancelled: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Delete company' }))
    await expect(await canvas.findByText('Delete Northwind Packaging?')).toBeVisible()
    await userEvent.click(canvas.getByRole('button', { name: 'Cancel' }))
    await expect(canvas.queryByText('Delete Northwind Packaging?')).not.toBeVisible()
    await expect(args.onDelete).not.toHaveBeenCalled()
  }
}

export const DeleteConfirmed: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Delete company' }))
    await userEvent.click(canvas.getByRole('button', { name: 'Delete permanently' }))
    await expect(args.onDelete).toHaveBeenCalledWith(42)
    await expect(canvas.queryByText('Delete Northwind Packaging?')).not.toBeVisible()
  }
}

export const DeleteBlocked: Story = {
  args: {
    onDelete: fn(async () => {
      throw new CompanyRequestError({
        code: 'COMPANY_IN_USE',
        message: 'This company has related records and cannot be deleted.'
      })
    })
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Delete company' }))
    await userEvent.click(canvas.getByRole('button', { name: 'Delete permanently' }))
    await expect(await canvas.findByRole('alert')).toHaveTextContent(
      'This company has related records and cannot be deleted.'
    )
    await expect(canvas.getByText('Delete Northwind Packaging?')).toBeVisible()
  }
}

export const OpeningBalanceLocked: Story = {
  args: {
    state: {
      status: 'ready',
      company: {
        ...company,
        capabilities: { canEditOpeningBalance: false, canDelete: false }
      }
    }
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Delete company' })).toBeDisabled()
    await expect(
      canvas.getByText(
        /Companies with box models, purchase orders, challans or credits cannot be deleted/
      )
    ).toBeVisible()
    await expect(canvas.getByText(/The opening balance is locked/)).toBeVisible()
  }
}

export const NoOpeningBalance: Story = {
  args: {
    state: { status: 'ready', company: { ...company, openingBalance: null } }
  },
  play: async ({ canvas }) => {
    await expect(canvas.getAllByText('None').length).toBeGreaterThan(0)
  }
}

export const SavedNotice: Story = {
  args: { notice: 'Company saved.' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('status')).toHaveTextContent('Company saved.')
  }
}

export const Loading: Story = {
  args: { state: { status: 'loading' } }
}

export const ErrorState: Story = {
  args: {
    state: {
      status: 'error',
      message: 'The company request could not be completed. Try again.',
      canRetry: true
    }
  },
  play: async ({ canvas, userEvent, args }) => {
    await expect(canvas.getByRole('heading', { name: 'Company could not be loaded' })).toBeVisible()
    await userEvent.click(canvas.getByRole('button', { name: 'Try again' }))
    await expect(args.onRetry).toHaveBeenCalled()
  }
}

export const NotFound: Story = {
  args: {
    state: { status: 'error', message: 'This company no longer exists.', canRetry: false }
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('heading', { name: 'Company not found' })).toBeVisible()
    await expect(canvas.queryByRole('button', { name: 'Try again' })).not.toBeInTheDocument()
  }
}
