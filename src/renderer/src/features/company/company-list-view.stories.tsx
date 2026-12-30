import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn } from 'storybook/test'
import type { CompanySummary } from '@shared/company'
import { CompanyListView } from './company-list-view'

const acme: CompanySummary = {
  id: 1,
  name: 'Acme Packers',
  openingBalance: {
    amountPaise: '1250050',
    direction: 'owed',
    openingDate: '2026-04-01'
  },
  createdAt: '2026-04-01 09:00:00',
  updatedAt: '2026-04-01 09:00:00'
}

const beta: CompanySummary = {
  id: 2,
  name: 'Beta Cartons',
  openingBalance: {
    amountPaise: '50000',
    direction: 'advance',
    openingDate: null
  },
  createdAt: '2026-04-02 10:00:00',
  updatedAt: '2026-04-02 10:00:00'
}

const gamma: CompanySummary = {
  id: 3,
  name: 'Gamma Packaging',
  openingBalance: null,
  createdAt: '2026-04-03 11:00:00',
  updatedAt: '2026-04-03 11:00:00'
}

const meta = {
  component: CompanyListView,
  args: {
    onSearch: fn(),
    onRetry: fn(),
    onAdd: fn(),
    onOpen: fn(),
    onPrevious: fn(),
    onNext: fn(),
    state: { status: 'ready', items: [acme, beta, gamma], total: 3, limit: 25, offset: 0 }
  },
  decorators: [
    (Story) => (
      <div className="min-h-dvh bg-background">
        <Story />
      </div>
    )
  ]
} satisfies Meta<typeof CompanyListView>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.type(canvas.getByLabelText('Search companies'), 'beta')
    await userEvent.click(canvas.getByRole('button', { name: 'Search' }))
    await expect(args.onSearch).toHaveBeenCalledWith('beta')

    await userEvent.click(canvas.getByRole('button', { name: /Beta Cartons/ }))
    await expect(args.onOpen).toHaveBeenCalledWith(2)

    await userEvent.click(canvas.getByRole('button', { name: 'Add company' }))
    await expect(args.onAdd).toHaveBeenCalled()
  }
}

export const Loading: Story = {
  args: { state: { status: 'loading' } }
}

export const Empty: Story = {
  args: { state: { status: 'ready', items: [], total: 0, limit: 25, offset: 0 } },
  play: async ({ canvas, userEvent, args }) => {
    const addButtons = canvas.getAllByRole('button', { name: 'Add company' })
    await userEvent.click(addButtons[0]!)
    await expect(args.onAdd).toHaveBeenCalled()
  }
}

export const EmptySearch: Story = {
  args: {
    initialSearch: 'nowhere',
    state: { status: 'ready', items: [], total: 0, limit: 25, offset: 0 }
  },
  play: async ({ canvas, userEvent, args }) => {
    await expect(canvas.getByText('No companies match “nowhere”')).toBeVisible()
    await userEvent.click(canvas.getByRole('button', { name: 'Clear search' }))
    await expect(args.onSearch).toHaveBeenCalledWith('')
    await expect(canvas.getByLabelText('Search companies')).toHaveValue('')
  }
}

export const ErrorState: Story = {
  args: {
    state: {
      status: 'error',
      message: 'The company request could not be completed. Try again.'
    }
  },
  play: async ({ canvas, userEvent, args }) => {
    await expect(canvas.getByRole('alert')).toHaveTextContent('Companies could not be loaded')
    await userEvent.click(canvas.getByRole('button', { name: 'Try again' }))
    await expect(args.onRetry).toHaveBeenCalled()
  }
}

export const Paginated: Story = {
  args: {
    state: { status: 'ready', items: [acme, beta], total: 60, limit: 25, offset: 25 }
  },
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Next' }))
    await expect(args.onNext).toHaveBeenCalled()
    await userEvent.click(canvas.getByRole('button', { name: 'Previous' }))
    await expect(args.onPrevious).toHaveBeenCalled()
  }
}

export const DeletedNotice: Story = {
  args: { notice: 'Company deleted.' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('status')).toHaveTextContent('Company deleted.')
  }
}
