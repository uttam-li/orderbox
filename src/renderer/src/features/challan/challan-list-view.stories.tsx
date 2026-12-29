import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn } from 'storybook/test'
import type { ChallanSummary } from '@shared/challan'
import type { CompanyOption } from '@shared/company'
import { ChallanListView } from './challan-list-view'

const companies: CompanyOption[] = [
  { id: 1, name: 'Northwind Packaging' },
  { id: 2, name: 'Acme Packers' }
]

const newestChallan: ChallanSummary = {
  id: 42,
  challanNumber: 2045,
  challanDate: '2026-12-15',
  companyId: 1,
  companyName: 'Northwind Packaging',
  createdAt: '2026-12-15 10:00:00'
}

const earlierChallan: ChallanSummary = {
  id: 41,
  challanNumber: 2038,
  challanDate: '2026-12-10',
  companyId: 2,
  companyName: 'Acme Packers',
  createdAt: '2026-12-10 09:30:00'
}

const meta = {
  component: ChallanListView,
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
      items: [newestChallan, earlierChallan],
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
} satisfies Meta<typeof ChallanListView>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await expect(canvas.getByText('Challan 2045')).toBeVisible()
    await expect(canvas.getByText(/Northwind Packaging · .*/)).toBeVisible()

    await userEvent.type(canvas.getByLabelText('Search challans'), '2045')
    await userEvent.click(canvas.getByRole('button', { name: 'Search' }))
    await expect(args.onSearch).toHaveBeenCalledWith('2045')

    await userEvent.selectOptions(canvas.getByLabelText('Filter by company'), '2')
    await expect(args.onCompanyChange).toHaveBeenCalledWith(2)

    await userEvent.click(canvas.getByRole('button', { name: /Challan 2045/ }))
    await expect(args.onOpen).toHaveBeenCalledWith(42)

    await userEvent.click(canvas.getByRole('button', { name: 'Add challan' }))
    await expect(args.onAdd).toHaveBeenCalled()
  }
}

export const Loading: Story = {
  args: { state: { status: 'loading' } }
}

export const Empty: Story = {
  args: { state: { status: 'ready', items: [], total: 0, limit: 25, offset: 0 } },
  play: async ({ canvas, userEvent, args }) => {
    await expect(canvas.getByText('No challans yet')).toBeVisible()
    const addButtons = canvas.getAllByRole('button', { name: 'Add challan' })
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
    await expect(canvas.getByText('No challans match these filters')).toBeVisible()
    await userEvent.click(canvas.getByRole('button', { name: 'Clear filters' }))
    await expect(args.onSearch).toHaveBeenCalledWith('')
    await expect(args.onCompanyChange).toHaveBeenCalledWith(null)
    await expect(canvas.getByLabelText('Search challans')).toHaveValue('')
  }
}

export const ErrorState: Story = {
  args: {
    state: {
      status: 'error',
      message: 'The challan request could not be completed. Try again.'
    }
  },
  play: async ({ canvas, userEvent, args }) => {
    await expect(canvas.getByRole('alert')).toHaveTextContent('Challans could not be loaded')
    await userEvent.click(canvas.getByRole('button', { name: 'Try again' }))
    await expect(args.onRetry).toHaveBeenCalled()
  }
}

export const Paginated: Story = {
  args: {
    state: {
      status: 'ready',
      items: [newestChallan, earlierChallan],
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
  args: { notice: 'Challan deleted.' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('status')).toHaveTextContent('Challan deleted.')
  }
}
