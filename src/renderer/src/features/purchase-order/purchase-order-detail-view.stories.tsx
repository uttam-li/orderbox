import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn } from 'storybook/test'
import type { BoxModelSpec } from '@shared/box-model'
import { CALCULATION_VERSION, calculatePreview } from '@shared/box-model-calculation'
import {
  PURCHASE_ORDER_SNAPSHOT_SCHEMA_VERSION,
  type PurchaseOrderDetail
} from '@shared/purchase-order'
import { PurchaseOrderRequestError } from './purchase-order-api'
import { PurchaseOrderDetailView } from './purchase-order-detail-view'

const snapshotSpec: BoxModelSpec = {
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
  fluteType: 'N'
}

const purchaseOrder: PurchaseOrderDetail = {
  id: 42,
  poNumber: 1042,
  poDate: '2026-12-15',
  companyId: 1,
  companyName: 'Northwind Packaging',
  modelId: 11,
  modelName: 'Carton 400 × 300 × 200',
  boxOrder: 1200,
  pdfPath: null,
  snapshot: {
    schemaVersion: PURCHASE_ORDER_SNAPSHOT_SCHEMA_VERSION,
    calculationVersion: CALCULATION_VERSION,
    company: { id: 1, name: 'Northwind Packaging' },
    model: { id: 11, name: 'Carton 400 × 300 × 200', spec: snapshotSpec },
    boxOrder: 1200,
    calculation: calculatePreview(snapshotSpec, 1200)
  },
  createdAt: '2026-12-15 10:00:00'
}

const meta = {
  component: PurchaseOrderDetailView,
  args: {
    state: { status: 'ready', purchaseOrder },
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
} satisfies Meta<typeof PurchaseOrderDetailView>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await expect(canvas.getByRole('heading', { name: 'Purchase Order 1042' })).toBeVisible()
    await expect(canvas.getByText('1200 boxes')).toBeVisible()
    await expect(canvas.getByText('Kraft liner.')).toBeVisible()
    await expect(
      canvas.getByText('Captured with this purchase order for 1200 boxes.')
    ).toBeVisible()
    await expect(canvas.getAllByText('₹135').length).toBeGreaterThan(0)

    await userEvent.click(canvas.getByRole('button', { name: 'Edit purchase order' }))
    await expect(args.onEdit).toHaveBeenCalledWith(42)

    await userEvent.click(canvas.getByRole('button', { name: 'Back to purchase orders' }))
    await expect(args.onBack).toHaveBeenCalled()
  }
}

export const SnapshotUnavailable: Story = {
  args: {
    state: { status: 'ready', purchaseOrder: { ...purchaseOrder, snapshot: null } }
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByText(/The specification snapshot is unavailable for this purchase order/)
    ).toBeVisible()
    await expect(canvas.queryByText('Calculated Values')).not.toBeInTheDocument()
  }
}

export const ManualModeSnapshot: Story = {
  args: {
    state: {
      status: 'ready',
      purchaseOrder: {
        ...purchaseOrder,
        snapshot: {
          schemaVersion: PURCHASE_ORDER_SNAPSHOT_SCHEMA_VERSION,
          calculationVersion: CALCULATION_VERSION,
          company: { id: 1, name: 'Northwind Packaging' },
          model: {
            id: 11,
            name: 'Carton 400 × 300 × 200',
            spec: {
              ...snapshotSpec,
              calculationMode: 'manual',
              manualDecalInch: 96.5,
              manualCuttingInch: 82.25
            }
          },
          boxOrder: 1200,
          calculation: calculatePreview(
            {
              ...snapshotSpec,
              calculationMode: 'manual',
              manualDecalInch: 96.5,
              manualCuttingInch: 82.25
            },
            1200
          )
        }
      }
    }
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/Manual · decal 96.5 in · cutting 82.25 in/)).toBeVisible()
  }
}

export const DeleteCancelled: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Delete purchase order' }))
    await expect(await canvas.findByText('Delete Purchase Order 1042?')).toBeVisible()
    await userEvent.click(canvas.getByRole('button', { name: 'Cancel' }))
    await expect(canvas.queryByText('Delete Purchase Order 1042?')).not.toBeVisible()
    await expect(args.onDelete).not.toHaveBeenCalled()
  }
}

export const DeleteConfirmed: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Delete purchase order' }))
    await userEvent.click(canvas.getByRole('button', { name: 'Delete permanently' }))
    await expect(args.onDelete).toHaveBeenCalledWith(42)
    await expect(canvas.queryByText('Delete Purchase Order 1042?')).not.toBeVisible()
  }
}

export const DeleteError: Story = {
  args: {
    onDelete: fn(async () => {
      throw new PurchaseOrderRequestError({
        code: 'INTERNAL',
        message: 'The purchase order request could not be completed. Try again.'
      })
    })
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Delete purchase order' }))
    await userEvent.click(canvas.getByRole('button', { name: 'Delete permanently' }))
    await expect(await canvas.findByRole('alert')).toHaveTextContent(
      'The purchase order request could not be completed. Try again.'
    )
    await expect(canvas.getByText('Delete Purchase Order 1042?')).toBeVisible()
  }
}

export const Deleting: Story = {
  args: {
    onDelete: fn<(id: number) => Promise<void>>(() => new Promise<void>(() => undefined))
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Delete purchase order' }))
    await userEvent.click(canvas.getByRole('button', { name: 'Delete permanently' }))
    await expect(await canvas.findByRole('button', { name: 'Deleting…' })).toBeDisabled()
    await expect(canvas.getByRole('button', { name: 'Cancel' })).toBeDisabled()
  }
}

export const SavedNotice: Story = {
  args: { notice: 'Purchase order saved.' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('status')).toHaveTextContent('Purchase order saved.')
  }
}

export const Loading: Story = {
  args: { state: { status: 'loading' } }
}

export const ErrorState: Story = {
  args: {
    state: {
      status: 'error',
      message: 'The purchase order request could not be completed. Try again.',
      canRetry: true
    }
  },
  play: async ({ canvas, userEvent, args }) => {
    await expect(
      canvas.getByRole('heading', { name: 'Purchase order could not be loaded' })
    ).toBeVisible()
    await userEvent.click(canvas.getByRole('button', { name: 'Try again' }))
    await expect(args.onRetry).toHaveBeenCalled()
  }
}

export const NotFound: Story = {
  args: {
    state: { status: 'error', message: 'This purchase order no longer exists.', canRetry: false }
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('heading', { name: 'Purchase order not found' })).toBeVisible()
    await expect(canvas.queryByRole('button', { name: 'Try again' })).not.toBeInTheDocument()
  }
}
