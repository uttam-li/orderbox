import { useRef, useState, type ReactNode } from 'react'
import { ArrowLeft, Pencil, Trash2, TriangleAlert } from 'lucide-react'
import type { BoxModelDetail } from '@shared/box-model'
import {
  BoxModelCalculationError,
  calculatePreview,
  type CalculationResult
} from '@shared/box-model-calculation'
import { formatPaise } from '@shared/money'
import { Button } from '@renderer/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@renderer/components/ui/card'
import { cn } from '@renderer/lib/utils'
import { getBoxModelRequestError } from './box-model-api'
import { BoxModelCalculationPreview } from './box-model-calculation-preview'

export type BoxModelDetailState =
  | { status: 'loading' }
  | { status: 'error'; message: string; canRetry: boolean }
  | { status: 'ready'; model: BoxModelDetail }

export type BoxModelDetailViewProps = {
  state: BoxModelDetailState
  notice?: string | undefined
  onBack: () => void
  onEdit: (id: number) => void
  onRetry: () => void
  /** Rejects with a box model request error when Main refuses the deletion. */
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

function safeCalculation(model: BoxModelDetail): CalculationResult | null {
  try {
    return calculatePreview(model)
  } catch (error) {
    if (error instanceof BoxModelCalculationError) {
      return null
    }
    throw error
  }
}

/**
 * Box model detail and delete confirmation. All data is passed in; the route
 * container owns loading and deletion, so stories can show every state.
 */
function BoxModelDetailView({
  state,
  notice,
  onBack,
  onEdit,
  onRetry,
  onDelete,
  className
}: BoxModelDetailViewProps) {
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
      setDeleteError(getBoxModelRequestError(error).message)
    } finally {
      setDeleting(false)
    }
  }

  const model = state.status === 'ready' ? state.model : undefined
  const calculation = model ? safeCalculation(model) : null

  return (
    <div
      className={cn('mx-auto flex w-full max-w-3xl flex-col gap-5 px-4 py-5 md:px-8', className)}
    >
      <div>
        <Button type="button" variant="ghost" size="sm" onClick={onBack}>
          <ArrowLeft aria-hidden="true" />
          Box Models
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
          <span className="sr-only">Loading box model</span>
          <div className="h-8 w-56 animate-pulse rounded-md bg-secondary/70" />
          <div className="h-64 animate-pulse rounded-md bg-secondary/50" />
        </div>
      )}

      {state.status === 'error' && (
        <Card>
          <CardHeader>
            <CardTitle>
              {state.canRetry ? 'Box model could not be loaded' : 'Box model not found'}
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

      {model && (
        <>
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
            <div className="flex min-w-0 flex-col gap-1">
              <h1 className="text-xl font-semibold tracking-tight break-words">
                {model.modelName}
              </h1>
              <p className="text-sm text-muted-foreground">
                Box specification for {model.companyName}.
              </p>
            </div>
            <Button type="button" variant="outline" onClick={() => onEdit(model.id)}>
              <Pencil aria-hidden="true" />
              Edit box model
            </Button>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Model details</CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="divide-y divide-hairline-soft rounded-md border border-border px-4">
                <DetailRow label="Company">{model.companyName}</DetailRow>
                <DetailRow label="Dimensions">
                  {model.lengthMm} × {model.widthMm} × {model.heightMm} mm
                </DetailRow>
                <DetailRow label="Flap">{model.flapMm} mm</DetailRow>
                <DetailRow label="Ply">{model.ply} ply</DetailRow>
                <DetailRow label="Flute type">{model.fluteType} flute</DetailRow>
                <DetailRow label="UPS">{model.ups}</DetailRow>
                <DetailRow label="Paper">
                  Top {model.topPaper} · Flute {model.flutePaper} · Bottom {model.bottomPaper}
                </DetailRow>
                <DetailRow label="Paper rate">{formatPaise(model.paperRatePaise)}</DetailRow>
                <DetailRow label="Liner rate">{formatPaise(model.linerRatePaise)}</DetailRow>
                <DetailRow label="Box rate">{formatPaise(model.boxRatePaise)}</DetailRow>
                <DetailRow label="Conversion rate">{model.conversionRate}</DetailRow>
                <DetailRow label="Printing">{model.printing}</DetailRow>
                <DetailRow label="Lamination">{model.lamination}</DetailRow>
                <DetailRow label="Calculation mode">
                  {model.calculationMode === 'manual'
                    ? `Manual · decal ${model.manualDecalInch} in · cutting ${model.manualCuttingInch} in`
                    : 'Auto'}
                </DetailRow>
                {model.notes !== null && <DetailRow label="Notes">{model.notes}</DetailRow>}
                {model.paperNotes !== null && (
                  <DetailRow label="Paper notes">{model.paperNotes}</DetailRow>
                )}
              </dl>
            </CardContent>
          </Card>

          <Card className="py-5">
            <CardContent>
              <BoxModelCalculationPreview
                result={calculation}
                description="Computed from this specification with the box model formulas."
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Delete box model</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col items-start gap-3">
              <p className="text-[13px] text-muted-foreground">
                {model.capabilities.canDelete
                  ? 'This permanently removes the box model.'
                  : 'This box model is used by purchase orders and cannot be deleted.'}
              </p>
              <Button
                type="button"
                variant="destructive"
                onClick={openDelete}
                disabled={!model.capabilities.canDelete}
              >
                <Trash2 aria-hidden="true" />
                Delete box model
              </Button>
            </CardContent>
          </Card>

          <dialog
            ref={dialogRef}
            aria-labelledby="delete-box-model-title"
            aria-describedby="delete-box-model-description"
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
                  <h2 id="delete-box-model-title" className="text-base font-semibold">
                    Delete {model.modelName}?
                  </h2>
                  <p
                    id="delete-box-model-description"
                    className="text-[13px] leading-relaxed text-muted-foreground"
                  >
                    This permanently removes the box model. It cannot be undone. Box models used by
                    purchase orders cannot be deleted.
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
                  onClick={() => void confirmDelete(model.id)}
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

export { BoxModelDetailView }
