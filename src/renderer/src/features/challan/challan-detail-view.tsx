import { useRef, useState, type ReactNode } from 'react'
import { ArrowLeft, Pencil, Trash2, TriangleAlert } from 'lucide-react'
import type { ChallanDetail } from '@shared/challan'
import { Button } from '@renderer/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@renderer/components/ui/card'
import { formatDateLabel, parseIsoDate } from '@renderer/lib/date'
import { cn } from '@renderer/lib/utils'
import { getChallanRequestError } from './challan-api'

export type ChallanDetailState =
  | { status: 'loading' }
  | { status: 'error'; message: string; canRetry: boolean }
  | { status: 'ready'; challan: ChallanDetail }

export type ChallanDetailViewProps = {
  state: ChallanDetailState
  notice?: string | undefined
  onBack: () => void
  onEdit: (id: number) => void
  onRetry: () => void
  /** Rejects with a challan request error when Main refuses the deletion. */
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

function formatChallanDate(value: string): string {
  const date = parseIsoDate(value)
  return date ? formatDateLabel(date) : value
}

/**
 * Challan detail and delete confirmation. All data is passed in; the route
 * container owns loading and deletion, so stories can show every state.
 */
function ChallanDetailView({
  state,
  notice,
  onBack,
  onEdit,
  onRetry,
  onDelete,
  className
}: ChallanDetailViewProps) {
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
      setDeleteError(getChallanRequestError(error).message)
    } finally {
      setDeleting(false)
    }
  }

  const challan = state.status === 'ready' ? state.challan : undefined

  return (
    <div
      className={cn('mx-auto flex w-full max-w-3xl flex-col gap-5 px-4 py-5 md:px-8', className)}
    >
      <div>
        <Button type="button" variant="ghost" size="sm" onClick={onBack}>
          <ArrowLeft aria-hidden="true" />
          Challans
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
          <span className="sr-only">Loading challan</span>
          <div className="h-8 w-56 animate-pulse rounded-md bg-secondary/70" />
          <div className="h-64 animate-pulse rounded-md bg-secondary/50" />
        </div>
      )}

      {state.status === 'error' && (
        <Card>
          <CardHeader>
            <CardTitle>
              {state.canRetry ? 'Challan could not be loaded' : 'Challan not found'}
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

      {challan && (
        <>
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
            <div className="flex min-w-0 flex-col gap-1">
              <h1 className="text-xl font-semibold tracking-tight break-words">
                Challan {challan.challanNumber}
              </h1>
              <p className="text-sm text-muted-foreground">
                {challan.companyName} · {formatChallanDate(challan.challanDate)}
              </p>
            </div>
            <Button type="button" variant="outline" onClick={() => onEdit(challan.id)}>
              <Pencil aria-hidden="true" />
              Edit challan
            </Button>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Challan details</CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="divide-y divide-hairline-soft rounded-md border border-border px-4">
                <DetailRow label="Challan number">{challan.challanNumber}</DetailRow>
                <DetailRow label="Challan date">{formatChallanDate(challan.challanDate)}</DetailRow>
                <DetailRow label="Company">{challan.companyName}</DetailRow>
                {challan.notes !== null && <DetailRow label="Notes">{challan.notes}</DetailRow>}
              </dl>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Delete challan</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col items-start gap-3">
              <p className="text-[13px] text-muted-foreground">
                This permanently removes the challan and its stock tracking entry.
              </p>
              <Button type="button" variant="destructive" onClick={openDelete}>
                <Trash2 aria-hidden="true" />
                Delete challan
              </Button>
            </CardContent>
          </Card>

          <dialog
            ref={dialogRef}
            aria-labelledby="delete-challan-title"
            aria-describedby="delete-challan-description"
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
                  <h2 id="delete-challan-title" className="text-base font-semibold">
                    Delete Challan {challan.challanNumber}?
                  </h2>
                  <p
                    id="delete-challan-description"
                    className="text-[13px] leading-relaxed text-muted-foreground"
                  >
                    This permanently removes the challan and its stock tracking entry. It cannot be
                    undone.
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
                  onClick={() => void confirmDelete(challan.id)}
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

export { ChallanDetailView }
