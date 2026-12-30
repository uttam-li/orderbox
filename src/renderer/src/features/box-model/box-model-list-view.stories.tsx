import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn } from 'storybook/test'
import type { BoxModelSummary } from '@shared/box-model'
import type { CompanyOption } from '@shared/company'
import { BoxModelListView } from './box-model-list-view'

const companies: CompanyOption[] = [
  { id: 1, name: 'Northwind Packaging' },
  { id: 2, name: 'Acme Packers' }
]

const carton: BoxModelSummary = {
  id: 11,
  companyId: 1,
  companyName: 'Northwind Packaging',
  modelName: 'Carton 400 × 300 × 200',
  lengthMm: 400,
  widthMm: 300,
  heightMm: 200,
  flapMm: 40,
  ply: 5,
  fluteType: 'N',
  ups: 4,
  boxRatePaise: '13500',
  updatedAt: '2026-04-02 10:15:00'
}

const shipper: BoxModelSummary = {
  id: 12,
  companyId: 2,
  companyName: 'Acme Packers',
  modelName: 'Manual shipper',
  lengthMm: 305,
  widthMm: 205,
  heightMm: 150,
  flapMm: 45,
  ply: 3,
  fluteType: 'E',
  ups: 2.5,
  boxRatePaise: '9950',
  updatedAt: '2026-04-03 11:30:00'
}

const meta = {
  component: BoxModelListView,
  args: {
    companies,
    onSearch: fn(),
    onCompanyChange: fn(),
    onRetry: fn(),
    onAdd: fn(),
    onOpen: fn(),
    onPrevious: fn(),
    onNext: fn(),
    state: { status: 'ready', items: [carton, shipper], total: 2, limit: 25, offset: 0 }
  },
  decorators: [
    (Story) => (
      <div className="min-h-dvh bg-background">
        <Story />
      </div>
    )
  ]
} satisfies Meta<typeof BoxModelListView>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await expect(canvas.getByText('₹135')).toBeVisible()

    await userEvent.type(canvas.getByLabelText('Search box models'), 'carton')
    await userEvent.click(canvas.getByRole('button', { name: 'Search' }))
    await expect(args.onSearch).toHaveBeenCalledWith('carton')

    await userEvent.click(canvas.getByLabelText('Filter by company'))
    await userEvent.selectOptions(canvas.getByLabelText('Filter by company'), '2')
    await expect(args.onCompanyChange).toHaveBeenCalledWith(2)

    await userEvent.click(canvas.getByRole('button', { name: /Carton 400/ }))
    await expect(args.onOpen).toHaveBeenCalledWith(11)

    await userEvent.click(canvas.getByRole('button', { name: 'Add box model' }))
    await expect(args.onAdd).toHaveBeenCalled()
  }
}

export const Loading: Story = {
  args: { state: { status: 'loading' } }
}

export const Empty: Story = {
  args: { state: { status: 'ready', items: [], total: 0, limit: 25, offset: 0 } },
  play: async ({ canvas, userEvent, args }) => {
    await expect(canvas.getByText('No box models yet')).toBeVisible()
    const addButtons = canvas.getAllByRole('button', { name: 'Add box model' })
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
    await expect(canvas.getByText('No box models match these filters')).toBeVisible()
    await userEvent.click(canvas.getByRole('button', { name: 'Clear filters' }))
    await expect(args.onSearch).toHaveBeenCalledWith('')
    await expect(args.onCompanyChange).toHaveBeenCalledWith(null)
    await expect(canvas.getByLabelText('Search box models')).toHaveValue('')
  }
}

export const ErrorState: Story = {
  args: {
    state: {
      status: 'error',
      message: 'The box model request could not be completed. Try again.'
    }
  },
  play: async ({ canvas, userEvent, args }) => {
    await expect(canvas.getByRole('alert')).toHaveTextContent('Box models could not be loaded')
    await userEvent.click(canvas.getByRole('button', { name: 'Try again' }))
    await expect(args.onRetry).toHaveBeenCalled()
  }
}

export const Paginated: Story = {
  args: {
    state: { status: 'ready', items: [carton, shipper], total: 60, limit: 25, offset: 25 }
  },
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Next' }))
    await expect(args.onNext).toHaveBeenCalled()
    await userEvent.click(canvas.getByRole('button', { name: 'Previous' }))
    await expect(args.onPrevious).toHaveBeenCalled()
  }
}

export const DeletedNotice: Story = {
  args: { notice: 'Box model deleted.' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('status')).toHaveTextContent('Box model deleted.')
  }
}
