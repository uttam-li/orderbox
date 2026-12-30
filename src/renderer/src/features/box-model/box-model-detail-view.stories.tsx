import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn } from 'storybook/test'
import type { BoxModelDetail } from '@shared/box-model'
import { BoxModelRequestError } from './box-model-api'
import { BoxModelDetailView } from './box-model-detail-view'

const model: BoxModelDetail = {
  id: 42,
  companyId: 1,
  companyName: 'Northwind Packaging',
  modelName: 'Carton 400 × 300 × 200',
  lengthMm: 400,
  widthMm: 300,
  heightMm: 200,
  flapMm: 40,
  topPaper: 180,
  flutePaper: 140,
  bottomPaper: 180,
  ply: 5,
  ups: 4,
  paperRatePaise: '5250',
  linerRatePaise: '4800',
  boxRatePaise: '13500',
  conversionRate: 2.5,
  printing: 3.25,
  lamination: 1.25,
  calculationMode: 'auto',
  manualDecalInch: null,
  manualCuttingInch: null,
  notes: 'Keep dry.',
  paperNotes: 'Kraft liner.',
  fluteType: 'N',
  createdAt: '2026-04-01 09:00:00',
  updatedAt: '2026-04-02 10:15:00',
  capabilities: { canDelete: true }
}

const meta = {
  component: BoxModelDetailView,
  args: {
    state: { status: 'ready', model },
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
} satisfies Meta<typeof BoxModelDetailView>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await expect(canvas.getByRole('heading', { name: 'Carton 400 × 300 × 200' })).toBeVisible()
    await expect(canvas.getAllByText('₹135').length).toBeGreaterThan(0)
    await expect(canvas.getByText('₹52.50')).toBeVisible()
    await expect(
      canvas.getByText('Computed from this specification with the box model formulas.')
    ).toBeVisible()

    await userEvent.click(canvas.getByRole('button', { name: 'Edit box model' }))
    await expect(args.onEdit).toHaveBeenCalledWith(42)

    await userEvent.click(canvas.getByRole('button', { name: 'Back to box models' }))
    await expect(args.onBack).toHaveBeenCalled()
  }
}

export const ManualMode: Story = {
  args: {
    state: {
      status: 'ready',
      model: {
        ...model,
        calculationMode: 'manual',
        manualDecalInch: 96.5,
        manualCuttingInch: 82.25
      }
    }
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/Manual · decal 96.5 in · cutting 82.25 in/)).toBeVisible()
  }
}

export const DeleteCancelled: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Delete box model' }))
    await expect(await canvas.findByText('Delete Carton 400 × 300 × 200?')).toBeVisible()
    await userEvent.click(canvas.getByRole('button', { name: 'Cancel' }))
    await expect(canvas.queryByText('Delete Carton 400 × 300 × 200?')).not.toBeVisible()
    await expect(args.onDelete).not.toHaveBeenCalled()
  }
}

export const DeleteConfirmed: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Delete box model' }))
    await userEvent.click(canvas.getByRole('button', { name: 'Delete permanently' }))
    await expect(args.onDelete).toHaveBeenCalledWith(42)
    await expect(canvas.queryByText('Delete Carton 400 × 300 × 200?')).not.toBeVisible()
  }
}

export const DeleteBlocked: Story = {
  args: {
    onDelete: fn(async () => {
      throw new BoxModelRequestError({
        code: 'MODEL_IN_USE',
        message: 'This box model has purchase orders and cannot be deleted.'
      })
    })
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Delete box model' }))
    await userEvent.click(canvas.getByRole('button', { name: 'Delete permanently' }))
    await expect(await canvas.findByRole('alert')).toHaveTextContent(
      'This box model has purchase orders and cannot be deleted.'
    )
    await expect(canvas.getByText('Delete Carton 400 × 300 × 200?')).toBeVisible()
  }
}

export const DeleteDisabled: Story = {
  args: {
    state: {
      status: 'ready',
      model: { ...model, capabilities: { canDelete: false } }
    }
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Delete box model' })).toBeDisabled()
    await expect(
      canvas.getByText('This box model is used by purchase orders and cannot be deleted.')
    ).toBeVisible()
  }
}

export const SavedNotice: Story = {
  args: { notice: 'Box model saved.' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('status')).toHaveTextContent('Box model saved.')
  }
}

export const Loading: Story = {
  args: { state: { status: 'loading' } }
}

export const ErrorState: Story = {
  args: {
    state: {
      status: 'error',
      message: 'The box model request could not be completed. Try again.',
      canRetry: true
    }
  },
  play: async ({ canvas, userEvent, args }) => {
    await expect(
      canvas.getByRole('heading', { name: 'Box model could not be loaded' })
    ).toBeVisible()
    await userEvent.click(canvas.getByRole('button', { name: 'Try again' }))
    await expect(args.onRetry).toHaveBeenCalled()
  }
}

export const NotFound: Story = {
  args: {
    state: { status: 'error', message: 'This box model no longer exists.', canRetry: false }
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('heading', { name: 'Box model not found' })).toBeVisible()
    await expect(canvas.queryByRole('button', { name: 'Try again' })).not.toBeInTheDocument()
  }
}
