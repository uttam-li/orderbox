import { useRef, useState, type ReactNode } from 'react'
import { ArrowLeft, Pencil, Trash2, TriangleAlert } from 'lucide-react'
import type { CompanyDetail } from '@shared/company'
import { formatPaise } from '@shared/money'
import { Button } from '@renderer/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@renderer/components/ui/card'
import { formatDateLabel, parseIsoDate } from '@renderer/lib/date'
import { cn } from '@renderer/lib/utils'
import { getCompanyRequestError } from './company-api'

export type CompanyDetailState =
  | { status: 'loading' }
  | { status: 'error'; message: string; canRetry: boolean }
  | { status: 'ready'; company: CompanyDetail }

export type CompanyDetailViewProps = {
  state: CompanyDetailState
  notice?: string | undefined
  onBack: () => void
  onEdit: (id: number) => void
  onRetry: () => void
  /** Rejects with a company request error when Main refuses the deletion. */
  onDelete: (id: number) => Promise<void>
  className?: string
}

function DetailRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1 py-3 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
      <dt className="shrink-0 text-[13px] text-muted-foreground">{label}</dt>
      <dd className="text-[13.5px] font-medium sm:text-right">{children}</dd>
    </div>
  )
}

/**
 * Company detail and delete confirmation. All data is passed in; the route
 * container owns loading and deletion, so stories can show every state.
 */
function CompanyDetailView({
  state,
  notice,
  onBack,
  onEdit,
  onRetry,
  onDelete,
  className
}: CompanyDetailViewProps) {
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
      setDeleteError(getCompanyRequestError(error).message)
    } finally {
      setDeleting(false)
    }
  }

  const company = state.status === 'ready' ? state.company : undefined
  const opening = company?.openingBalance ?? null
  const openingDate = parseIsoDate(opening?.openingDate ?? undefined)

  return (
    <div
      className={cn('mx-auto flex w-full max-w-3xl flex-col gap-5 px-4 py-5 md:px-8', className)}
    >
      <div>
        <Button type="button" variant="ghost" size="sm" onClick={onBack}>
          <ArrowLeft aria-hidden="true" />
          Companies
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
          <span className="sr-only">Loading company</span>
          <div className="h-8 w-56 animate-pulse rounded-md bg-secondary/70" />
          <div className="h-64 animate-pulse rounded-md bg-secondary/50" />
        </div>
      )}

      {state.status === 'error' && (
        <Card>
          <CardHeader>
            <CardTitle>
              {state.canRetry ? 'Company could not be loaded' : 'Company not found'}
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

      {company && (
        <>
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
            <div className="flex min-w-0 flex-col gap-1">
              <h1 className="text-xl font-semibold tracking-tight break-words">{company.name}</h1>
              <p className="text-sm text-muted-foreground">
                Company details and the opening balance used for its account.
              </p>
            </div>
            <Button type="button" variant="outline" onClick={() => onEdit(company.id)}>
              <Pencil aria-hidden="true" />
              Edit company
            </Button>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Company details</CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="divide-y divide-hairline-soft rounded-md border border-border px-4">
                <DetailRow label="Company name">{company.name}</DetailRow>
                <DetailRow label="Opening balance">
                  {opening ? (
                    <span className="inline-flex flex-wrap items-center justify-end gap-1.5">
                      <span>{formatPaise(opening.amountPaise)}</span>
                      <span className="text-muted-foreground">·</span>
                      <span>{opening.direction === 'owed' ? 'Owed' : 'Advance'}</span>
                      {openingDate && (
                        <>
                          <span className="text-muted-foreground">·</span>
                          <span className="font-normal text-muted-foreground">
                            as of {formatDateLabel(openingDate)}
                          </span>
                        </>
                      )}
                    </span>
                  ) : (
                    <span className="font-normal text-muted-foreground">None</span>
                  )}
                </DetailRow>
              </dl>

              {!company.capabilities.canEditOpeningBalance && (
                <p className="mt-4 text-[12.5px] text-muted-foreground">
                  The opening balance is locked because purchase orders, challans or credits already
                  exist for this company.
                </p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Delete company</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col items-start gap-3">
              <p className="text-[13px] text-muted-foreground">
                {company.capabilities.canDelete
                  ? 'This permanently removes the company and its opening balance.'
                  : 'Companies with box models, purchase orders, challans or credits cannot be deleted.'}
              </p>
              <Button
                type="button"
                variant="destructive"
                onClick={openDelete}
                disabled={!company.capabilities.canDelete}
              >
                <Trash2 aria-hidden="true" />
                Delete company
              </Button>
            </CardContent>
          </Card>

          <dialog
            ref={dialogRef}
            aria-labelledby="delete-company-title"
            aria-describedby="delete-company-description"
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
                  <h2 id="delete-company-title" className="text-base font-semibold">
                    Delete {company.name}?
                  </h2>
                  <p
                    id="delete-company-description"
                    className="text-[13px] leading-relaxed text-muted-foreground"
                  >
                    This permanently removes the company and its opening balance. It cannot be
                    undone. Companies with related records cannot be deleted.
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
                  onClick={() => void confirmDelete(company.id)}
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

export { CompanyDetailView }
