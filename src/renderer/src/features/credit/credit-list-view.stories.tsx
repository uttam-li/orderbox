import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn } from 'storybook/test'
import type { CreditSummary } from '@shared/credit'
import type { CompanyOption } from '@shared/company'
import { CreditListView } from './credit-list-view'

const companies: CompanyOption[] = [
  { id: 1, name: 'Northwind Packaging' },
  { id: 2, name: 'Acme Packers' }
]

const newestCredit: CreditSummary = {
  id: 42,
  companyId: 1,
  companyName: 'Northwind Packaging',
  creditDate: '2026-12-15',
  amountPaise: '1250050',
  mode: 'bank',
  referenceNumber: 'NEFT-88231',
  createdAt: '2026-12-15 10:00:00'
}

const earlierCredit: CreditSummary = {
  id: 41,
  companyId: 2,
  companyName: 'Acme Packers',
  creditDate: '2026-12-10',
  amountPaise: '250000',
  mode: 'cash',
  referenceNumber: null,
  createdAt: '2026-12-10 09:30:00'
}

const meta = {
  component: CreditListView,
  args: {
    companies,
    onSearch: fn(),
    onCompanyChange: fn(),
    onRetry: fn(),
    onAdd: fn(),
    onOpen: fn(),
    onPrevious: fn(),
    onNext: fn(),
    state: {
      status: 'ready',
      items: [newestCredit, earlierCredit],
      total: 2,
      limit: 25,
      offset: 0
    }
  },
  decorators: [
    (Story) => (
      <div className="min-h-dvh bg-background">
        <Story />
      </div>
    )
  ]
} satisfies Meta<typeof CreditListView>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await expect(canvas.getByText('Northwind Packaging')).toBeVisible()
    await expect(canvas.getByText('₹12,500.50')).toBeVisible()
    await expect(canvas.getByText(/· Bank · NEFT-88231/)).toBeVisible()
    await expect(canvas.getByText('₹2,500')).toBeVisible()

    await userEvent.type(canvas.getByLabelText('Search credits'), 'NEFT')
    await userEvent.click(canvas.getByRole('button', { name: 'Search' }))
    await expect(args.onSearch).toHaveBeenCalledWith('NEFT')

    await userEvent.selectOptions(canvas.getByLabelText('Filter by company'), '2')
    await expect(args.onCompanyChange).toHaveBeenCalledWith(2)

    await userEvent.click(canvas.getByRole('button', { name: /Northwind Packaging/ }))
    await expect(args.onOpen).toHaveBeenCalledWith(42)

    await userEvent.click(canvas.getByRole('button', { name: 'Add credit' }))
    await expect(args.onAdd).toHaveBeenCalled()
  }
}

export const Loading: Story = {
  args: { state: { status: 'loading' } }
}

export const Empty: Story = {
  args: { state: { status: 'ready', items: [], total: 0, limit: 25, offset: 0 } },
  play: async ({ canvas, userEvent, args }) => {
    await expect(canvas.getByText('No credits yet')).toBeVisible()
    const addButtons = canvas.getAllByRole('button', { name: 'Add credit' })
    await userEvent.click(addButtons[1]!)
    await expect(args.onAdd).toHaveBeenCalled()
  }
}

export const EmptyWithFilters: Story = {
  args: {
    initialSearch: 'nowhere',
    companyId: 1,
    state: { status: 'ready', items: [], total: 0, limit: 25, offset: 0 }
  },
  play: async ({ canvas, userEvent, args }) => {
    await expect(canvas.getByText('No credits match these filters')).toBeVisible()
    await userEvent.click(canvas.getByRole('button', { name: 'Clear filters' }))
    await expect(args.onSearch).toHaveBeenCalledWith('')
    await expect(args.onCompanyChange).toHaveBeenCalledWith(null)
    await expect(canvas.getByLabelText('Search credits')).toHaveValue('')
  }
}

export const ErrorState: Story = {
  name: 'Error',
  args: {
    state: {
      status: 'error',
      message: 'The credit request could not be completed. Try again.'
    }
  },
  play: async ({ canvas, userEvent, args }) => {
    await expect(canvas.getByRole('alert')).toHaveTextContent('Credits could not be loaded')
    await userEvent.click(canvas.getByRole('button', { name: 'Try again' }))
    await expect(args.onRetry).toHaveBeenCalled()
  }
}

export const Paginated: Story = {
  args: {
    state: {
      status: 'ready',
      items: [newestCredit, earlierCredit],
      total: 60,
      limit: 25,
      offset: 25
    }
  },
  play: async ({ canvas, userEvent, args }) => {
    await expect(canvas.getByText('Showing 26–27 of 60')).toBeVisible()
    await userEvent.click(canvas.getByRole('button', { name: 'Next' }))
    await expect(args.onNext).toHaveBeenCalled()
    await userEvent.click(canvas.getByRole('button', { name: 'Previous' }))
    await expect(args.onPrevious).toHaveBeenCalled()
  }
}

export const DeletedNotice: Story = {
  args: { notice: 'Credit deleted.' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('status')).toHaveTextContent('Credit deleted.')
  }
}
