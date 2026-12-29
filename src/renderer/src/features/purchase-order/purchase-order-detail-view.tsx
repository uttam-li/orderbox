import { useRef, useState, type ReactNode } from 'react'
import { ArrowLeft, Pencil, Trash2, TriangleAlert } from 'lucide-react'
import type { PurchaseOrderDetail, PurchaseOrderSnapshot } from '@shared/purchase-order'
import { formatPaise } from '@shared/money'
import { BoxModelCalculationPreview } from '@renderer/features/box-model/box-model-calculation-preview'
import { Button } from '@renderer/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@renderer/components/ui/card'
import { formatDateLabel, parseIsoDate } from '@renderer/lib/date'
import { cn } from '@renderer/lib/utils'
import { getPurchaseOrderRequestError } from './purchase-order-api'

export type PurchaseOrderDetailState =
  | { status: 'loading' }
  | { status: 'error'; message: string; canRetry: boolean }
  | { status: 'ready'; purchaseOrder: PurchaseOrderDetail }

export type PurchaseOrderDetailViewProps = {
  state: PurchaseOrderDetailState
  notice?: string | undefined
  onBack: () => void
  onEdit: (id: number) => void
  onRetry: () => void
  /** Rejects with a purchase order request error when Main refuses the deletion. */
  onDelete: (id: number) => Promise<void>
  className?: string
}

function DetailRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1 py-3 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
      <dt className="shrink-0 text-[13px] text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-[13.5px] font-medium break-words sm:text-right">{children}</dd>
    </div>
  )
}

function formatOrderDate(value: string): string {
  const date = parseIsoDate(value)
  return date ? formatDateLabel(date) : value
}

function calculationModeLabel(snapshot: PurchaseOrderSnapshot): string {
  const { spec } = snapshot.model
  if (spec.calculationMode !== 'manual') {
    return 'Auto'
  }
  return `Manual · decal ${spec.manualDecalInch ?? '—'} in · cutting ${spec.manualCuttingInch ?? '—'} in`
}

function SnapshotSpecification({ snapshot }: { snapshot: PurchaseOrderSnapshot }) {
  const { spec } = snapshot.model
  return (
    <>
      <dl className="divide-y divide-hairline-soft rounded-md border border-border px-4">
        <DetailRow label="Company">{snapshot.company.name}</DetailRow>
        <DetailRow label="Box model">{snapshot.model.name}</DetailRow>
        <DetailRow label="Size">
          {spec.lengthMm} × {spec.widthMm} × {spec.heightMm} mm
        </DetailRow>
        <DetailRow label="Flap">{spec.flapMm} mm</DetailRow>
        <DetailRow label="Ply">{spec.ply} ply</DetailRow>
        <DetailRow label="Flute type">{spec.fluteType} flute</DetailRow>
        <DetailRow label="UPS">{spec.ups}</DetailRow>
        <DetailRow label="Paper">
          Top {spec.topPaper} · Flute {spec.flutePaper} · Bottom {spec.bottomPaper}
        </DetailRow>
        <DetailRow label="Paper rate">{formatPaise(spec.paperRatePaise)}</DetailRow>
        <DetailRow label="Liner rate">{formatPaise(spec.linerRatePaise)}</DetailRow>
        <DetailRow label="Box rate">{formatPaise(spec.boxRatePaise)}</DetailRow>
        <DetailRow label="Conversion rate">{spec.conversionRate}</DetailRow>
        <DetailRow label="Printing">{spec.printing}</DetailRow>
        <DetailRow label="Lamination">{spec.lamination}</DetailRow>
        <DetailRow label="Calculation mode">{calculationModeLabel(snapshot)}</DetailRow>
        {spec.notes !== null && <DetailRow label="Notes">{spec.notes}</DetailRow>}
        {spec.paperNotes !== null && <DetailRow label="Paper notes">{spec.paperNotes}</DetailRow>}
      </dl>
      <Card className="mt-5 py-5">
        <CardContent>
          <BoxModelCalculationPreview
            result={snapshot.calculation}
            description={`Captured with this purchase order for ${snapshot.boxOrder} boxes.`}
          />
        </CardContent>
      </Card>
    </>
  )
}

/**
 * Purchase order detail and delete confirmation. All data is passed in; the
 * route container owns loading and deletion, so stories can show every state.
 */
function PurchaseOrderDetailView({
  state,
  notice,
  onBack,
  onEdit,
  onRetry,
  onDelete,
  className
}: PurchaseOrderDetailViewProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  const openDelete = (): void => {
    setDeleteError(null)
    dialogRef.current?.showModal()
  }

  const closeDelete = (): void => {
    if (!deleting) {
      dialogRef.current?.close()
    }
  }

  const confirmDelete = async (id: number): Promise<void> => {
    setDeleting(true)
    setDeleteError(null)
    try {
      await onDelete(id)
      dialogRef.current?.close()
    } catch (error) {
      setDeleteError(getPurchaseOrderRequestError(error).message)
    } finally {
      setDeleting(false)
    }
  }

  const purchaseOrder = state.status === 'ready' ? state.purchaseOrder : undefined
  const snapshot = purchaseOrder?.snapshot ?? null

  return (
    <div
      className={cn('mx-auto flex w-full max-w-3xl flex-col gap-5 px-4 py-5 md:px-8', className)}
    >
      <div>
        <Button type="button" variant="ghost" size="sm" onClick={onBack}>
          <ArrowLeft aria-hidden="true" />
          Purchase Orders
        </Button>
      </div>

      {notice && (
        <p
          role="status"
          className="rounded-md border border-border bg-card px-3 py-2 text-[13px] text-body"
        >
          {notice}
        </p>
      )}

      {state.status === 'loading' && (
        <div role="status" className="flex flex-col gap-3">
          <span className="sr-only">Loading purchase order</span>
          <div className="h-8 w-56 animate-pulse rounded-md bg-secondary/70" />
          <div className="h-64 animate-pulse rounded-md bg-secondary/50" />
        </div>
      )}

      {state.status === 'error' && (
        <Card>
          <CardHeader>
            <CardTitle>
              {state.canRetry ? 'Purchase order could not be loaded' : 'Purchase order not found'}
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col items-start gap-4">
            <p className="text-[13px] text-muted-foreground">{state.message}</p>
            {state.canRetry && (
              <Button type="button" variant="outline" onClick={onRetry}>
                Try again
              </Button>
            )}
          </CardContent>
        </Card>
      )}

      {purchaseOrder && (
        <>
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
            <div className="flex min-w-0 flex-col gap-1">
              <h1 className="text-xl font-semibold tracking-tight break-words">
                Purchase Order {purchaseOrder.poNumber}
              </h1>
              <p className="text-sm text-muted-foreground">
                {purchaseOrder.companyName} · {formatOrderDate(purchaseOrder.poDate)}
              </p>
            </div>
            <Button type="button" variant="outline" onClick={() => onEdit(purchaseOrder.id)}>
              <Pencil aria-hidden="true" />
              Edit purchase order
            </Button>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Purchase order details</CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="divide-y divide-hairline-soft rounded-md border border-border px-4">
                <DetailRow label="Purchase order number">{purchaseOrder.poNumber}</DetailRow>
                <DetailRow label="Purchase order date">
                  {formatOrderDate(purchaseOrder.poDate)}
                </DetailRow>
                <DetailRow label="Company">{purchaseOrder.companyName}</DetailRow>
                <DetailRow label="Box model">{purchaseOrder.modelName}</DetailRow>
                <DetailRow label="Box order">{purchaseOrder.boxOrder} boxes</DetailRow>
              </dl>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Specification snapshot</CardTitle>
              <p className="text-[13px] text-muted-foreground">
                Saved when this purchase order was placed. Later box model edits do not change this
                record.
              </p>
            </CardHeader>
            <CardContent>
              {snapshot ? (
                <SnapshotSpecification snapshot={snapshot} />
              ) : (
                <p className="rounded-md border border-border px-4 py-3 text-[13px] text-muted-foreground">
                  The specification snapshot is unavailable for this purchase order. Editing the box
                  order will rebuild it from the current box model.
                </p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Delete purchase order</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col items-start gap-3">
              <p className="text-[13px] text-muted-foreground">
                This permanently removes the purchase order and its stock tracking entry.
              </p>
              <Button type="button" variant="destructive" onClick={openDelete}>
                <Trash2 aria-hidden="true" />
                Delete purchase order
              </Button>
            </CardContent>
          </Card>

          <dialog
            ref={dialogRef}
            aria-labelledby="delete-purchase-order-title"
            aria-describedby="delete-purchase-order-description"
            className="m-auto w-[min(28rem,calc(100vw-2rem))] rounded-md border border-border bg-card p-0 text-foreground shadow-xl backdrop:bg-scrim/40"
            onCancel={(event) => {
              event.preventDefault()
              closeDelete()
            }}
          >
            <div className="flex flex-col gap-4 p-5">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-full bg-destructive/10 text-destructive">
                  <TriangleAlert aria-hidden="true" className="size-4" />
                </span>
                <div className="flex flex-col gap-1.5">
                  <h2 id="delete-purchase-order-title" className="text-base font-semibold">
                    Delete Purchase Order {purchaseOrder.poNumber}?
                  </h2>
                  <p
                    id="delete-purchase-order-description"
                    className="text-[13px] leading-relaxed text-muted-foreground"
                  >
                    This permanently removes the purchase order and its stock tracking entry. It
                    cannot be undone.
                  </p>
                </div>
              </div>

              {deleteError && (
                <p
                  role="alert"
                  className="rounded-md border border-destructive/25 bg-destructive/5 px-3 py-2 text-[13px] text-destructive"
                >
                  {deleteError}
                </p>
              )}

              <div className="flex justify-end gap-2">
                <Button type="button" variant="ghost" onClick={closeDelete} disabled={deleting}>
                  Cancel
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  onClick={() => void confirmDelete(purchaseOrder.id)}
                  disabled={deleting}
                >
                  {deleting ? 'Deleting…' : 'Delete permanently'}
                </Button>
              </div>
            </div>
          </dialog>
        </>
      )}
    </div>
  )
}

export { PurchaseOrderDetailView }
