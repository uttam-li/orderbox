import { useRef, useState, type ReactNode } from 'react'
import { ArrowLeft, Pencil, Trash2, TriangleAlert } from 'lucide-react'
import type { CreditDetail } from '@shared/credit'
import { formatPaise } from '@shared/money'
import { Button } from '@renderer/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@renderer/components/ui/card'
import { cn } from '@renderer/lib/utils'
import { getCreditRequestError } from './credit-api'
import { CREDIT_MODE_LABELS, formatCreditDate } from './credit-format'

export type CreditDetailState =
  | { status: 'loading' }
  | { status: 'error'; message: string; canRetry: boolean }
  | { status: 'ready'; credit: CreditDetail }

export type CreditDetailViewProps = {
  state: CreditDetailState
  notice?: string | undefined
  onBack: () => void
  onEdit: (id: number) => void
  onRetry: () => void
  /** Rejects with a credit request error when Main refuses the deletion. */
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

/**
 * Credit detail and delete confirmation. All data is passed in; the route
 * container owns loading and deletion, so stories can show every state.
 */
function CreditDetailView({
  state,
  notice,
  onBack,
  onEdit,
  onRetry,
  onDelete,
  className
}: CreditDetailViewProps) {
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
      setDeleteError(getCreditRequestError(error).message)
    } finally {
      setDeleting(false)
    }
  }

  const credit = state.status === 'ready' ? state.credit : undefined

  return (
    <div
      className={cn('mx-auto flex w-full max-w-3xl flex-col gap-5 px-4 py-5 md:px-8', className)}
    >
      <div>
        <Button type="button" variant="ghost" size="sm" onClick={onBack}>
          <ArrowLeft aria-hidden="true" />
          Credits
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
          <span className="sr-only">Loading credit</span>
          <div className="h-8 w-56 animate-pulse rounded-md bg-secondary/70" />
          <div className="h-64 animate-pulse rounded-md bg-secondary/50" />
        </div>
      )}

      {state.status === 'error' && (
        <Card>
          <CardHeader>
            <CardTitle>
              {state.canRetry ? 'Credit could not be loaded' : 'Credit not found'}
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

      {credit && (
        <>
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
            <div className="flex min-w-0 flex-col gap-1">
              <h1 className="text-xl font-semibold tracking-tight break-words">
                Credit from {credit.companyName}
              </h1>
              <p className="text-sm text-muted-foreground">
                {formatCreditDate(credit.creditDate)} · {CREDIT_MODE_LABELS[credit.mode]}
              </p>
            </div>
            <Button type="button" variant="outline" onClick={() => onEdit(credit.id)}>
              <Pencil aria-hidden="true" />
              Edit credit
            </Button>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Credit details</CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="divide-y divide-hairline-soft rounded-md border border-border px-4">
                <DetailRow label="Company">{credit.companyName}</DetailRow>
                <DetailRow label="Credit date">{formatCreditDate(credit.creditDate)}</DetailRow>
                <DetailRow label="Amount">{formatPaise(credit.amountPaise)}</DetailRow>
                <DetailRow label="Mode">{CREDIT_MODE_LABELS[credit.mode]}</DetailRow>
                {credit.referenceNumber !== null && (
                  <DetailRow label="Reference number">{credit.referenceNumber}</DetailRow>
                )}
                {credit.notes !== null && <DetailRow label="Notes">{credit.notes}</DetailRow>}
              </dl>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Delete credit</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col items-start gap-3">
              <p className="text-[13px] text-muted-foreground">
                This permanently removes the credit record from the company&apos;s history.
              </p>
              <Button type="button" variant="destructive" onClick={openDelete}>
                <Trash2 aria-hidden="true" />
                Delete credit
              </Button>
            </CardContent>
          </Card>

          <dialog
            ref={dialogRef}
            aria-labelledby="delete-credit-title"
            aria-describedby="delete-credit-description"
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
                  <h2 id="delete-credit-title" className="text-base font-semibold">
                    Delete {formatPaise(credit.amountPaise)} credit?
                  </h2>
                  <p
                    id="delete-credit-description"
                    className="text-[13px] leading-relaxed text-muted-foreground"
                  >
                    This permanently removes the credit from {credit.companyName} recorded on{' '}
                    {formatCreditDate(credit.creditDate)}. It cannot be undone.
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
                  onClick={() => void confirmDelete(credit.id)}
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

export { CreditDetailView }
