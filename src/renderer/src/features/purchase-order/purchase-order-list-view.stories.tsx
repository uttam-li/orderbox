import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn } from 'storybook/test'
import type { CompanyOption } from '@shared/company'
import type { PurchaseOrderSummary } from '@shared/purchase-order'
import { PurchaseOrderListView } from './purchase-order-list-view'

const companies: CompanyOption[] = [
  { id: 1, name: 'Northwind Packaging' },
  { id: 2, name: 'Acme Packers' }
]

const newestOrder: PurchaseOrderSummary = {
  id: 42,
  poNumber: 1042,
  poDate: '2026-12-15',
  companyId: 1,
  companyName: 'Northwind Packaging',
  modelId: 11,
  modelName: 'Carton 400 × 300 × 200',
  boxOrder: 1200,
  createdAt: '2026-12-15 10:00:00'
}

const earlierOrder: PurchaseOrderSummary = {
  id: 41,
  poNumber: 1038,
  poDate: '2026-12-10',
  companyId: 2,
  companyName: 'Acme Packers',
  modelId: 12,
  modelName: 'Manual shipper',
  boxOrder: 2500,
  createdAt: '2026-12-10 09:30:00'
}

const meta = {
  component: PurchaseOrderListView,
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
      items: [newestOrder, earlierOrder],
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
} satisfies Meta<typeof PurchaseOrderListView>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await expect(canvas.getByText('Purchase Order 1042')).toBeVisible()
    await expect(
      canvas.getByText(/Northwind Packaging · .* · Carton 400 × 300 × 200/)
    ).toBeVisible()

    await userEvent.type(canvas.getByLabelText('Search purchase orders'), '1042')
    await userEvent.click(canvas.getByRole('button', { name: 'Search' }))
    await expect(args.onSearch).toHaveBeenCalledWith('1042')

    await userEvent.selectOptions(canvas.getByLabelText('Filter by company'), '2')
    await expect(args.onCompanyChange).toHaveBeenCalledWith(2)

    await userEvent.click(canvas.getByRole('button', { name: /Purchase Order 1042/ }))
    await expect(args.onOpen).toHaveBeenCalledWith(42)

    await userEvent.click(canvas.getByRole('button', { name: 'Add purchase order' }))
    await expect(args.onAdd).toHaveBeenCalled()
  }
}

export const Loading: Story = {
  args: { state: { status: 'loading' } }
}

export const Empty: Story = {
  args: { state: { status: 'ready', items: [], total: 0, limit: 25, offset: 0 } },
  play: async ({ canvas, userEvent, args }) => {
    await expect(canvas.getByText('No purchase orders yet')).toBeVisible()
    const addButtons = canvas.getAllByRole('button', { name: 'Add purchase order' })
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
    await expect(canvas.getByText('No purchase orders match these filters')).toBeVisible()
    await userEvent.click(canvas.getByRole('button', { name: 'Clear filters' }))
    await expect(args.onSearch).toHaveBeenCalledWith('')
    await expect(args.onCompanyChange).toHaveBeenCalledWith(null)
    await expect(canvas.getByLabelText('Search purchase orders')).toHaveValue('')
  }
}

export const ErrorState: Story = {
  args: {
    state: {
      status: 'error',
      message: 'The purchase order request could not be completed. Try again.'
    }
  },
  play: async ({ canvas, userEvent, args }) => {
    await expect(canvas.getByRole('alert')).toHaveTextContent('Purchase orders could not be loaded')
    await userEvent.click(canvas.getByRole('button', { name: 'Try again' }))
    await expect(args.onRetry).toHaveBeenCalled()
  }
}

export const Paginated: Story = {
  args: {
    state: {
      status: 'ready',
      items: [newestOrder, earlierOrder],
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
  args: { notice: 'Purchase order deleted.' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('status')).toHaveTextContent('Purchase order deleted.')
  }
}
