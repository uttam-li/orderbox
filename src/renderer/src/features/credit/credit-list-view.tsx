import { useState, type FormEvent } from 'react'
import { ChevronLeft, ChevronRight, IndianRupee, Plus, Search, X } from 'lucide-react'
import type { CreditSummary } from '@shared/credit'
import type { CompanyOption } from '@shared/company'
import { Button } from '@renderer/components/ui/button'
import { Card } from '@renderer/components/ui/card'
import { Input } from '@renderer/components/ui/input'
import { Select } from '@renderer/components/ui/select'
import { formatPaise } from '@shared/money'
import { cn } from '@renderer/lib/utils'
import { CREDIT_MODE_LABELS, formatCreditDate } from './credit-format'

export type CreditListState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | {
      status: 'ready'
      items: CreditSummary[]
      total: number
      limit: number
      offset: number
    }

export type CreditListViewProps = {
  state: CreditListState
  companies: CompanyOption[]
  initialSearch?: string
  companyId?: number | null
  notice?: string | undefined
  isFetching?: boolean
  onSearch: (search: string) => void
  onCompanyChange: (companyId: number | null) => void
  onRetry: () => void
  onAdd: () => void
  onOpen: (id: number) => void
  onPrevious: () => void
  onNext: () => void
  className?: string
}

function summaryLine(credit: CreditSummary): string {
  const parts = [formatCreditDate(credit.creditDate), CREDIT_MODE_LABELS[credit.mode]]
  if (credit.referenceNumber !== null) {
    parts.push(credit.referenceNumber)
  }
  return parts.join(' · ')
}

/**
 * Credit list with search, Company filter and paging. Data and navigation
 * come from the route container, so stories can render every state.
 */
function CreditListView({
  state,
  companies,
  initialSearch = '',
  companyId = null,
  notice,
  isFetching = false,
  onSearch,
  onCompanyChange,
  onRetry,
  onAdd,
  onOpen,
  onPrevious,
  onNext,
  className
}: CreditListViewProps) {
  const [searchText, setSearchText] = useState(initialSearch)

  const submitSearch = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault()
    onSearch(searchText.trim())
  }

  const clearSearch = (): void => {
    setSearchText('')
    onSearch('')
  }

  const clearFilters = (): void => {
    setSearchText('')
    onSearch('')
    onCompanyChange(null)
  }

  const hasFilters = initialSearch !== '' || companyId !== null

  return (
    <div
      className={cn('mx-auto flex w-full max-w-5xl flex-col gap-5 px-4 py-5 md:px-8', className)}
    >
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div className="flex flex-col gap-1">
          <h1 className="text-xl font-semibold tracking-tight">Credits</h1>
          <p className="text-sm text-muted-foreground">
            Payments received from companies, by bank or cash. Record each credit and keep the
            collection history on record.
          </p>
        </div>
        <Button type="button" onClick={onAdd}>
          <Plus aria-hidden="true" />
          Add credit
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

      <Card className="gap-0 overflow-hidden py-0">
        <div className="flex flex-col gap-3 border-b border-hairline-soft p-3 sm:flex-row sm:items-center">
          <form
            role="search"
            onSubmit={submitSearch}
            className="flex min-w-0 flex-1 items-center gap-2"
          >
            <label htmlFor="credit-search" className="sr-only">
              Search credits
            </label>
            <Input
              id="credit-search"
              type="search"
              value={searchText}
              placeholder="Search by company or reference"
              onChange={(event) => setSearchText(event.target.value)}
            />
            <Button type="submit" variant="outline">
              <Search aria-hidden="true" />
              Search
            </Button>
            {searchText !== '' && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Clear search"
                onClick={clearSearch}
              >
                <X aria-hidden="true" />
              </Button>
            )}
          </form>

          <div className="flex items-center gap-2">
            <label htmlFor="credit-company-filter" className="sr-only">
              Filter by company
            </label>
            <Select
              id="credit-company-filter"
              className="h-8 sm:w-56"
              value={companyId === null ? '' : String(companyId)}
              onChange={(event) => {
                const value = event.target.value
                onCompanyChange(value === '' ? null : Number(value))
              }}
            >
              <option value="">All companies</option>
              {companies.map((company) => (
                <option key={company.id} value={String(company.id)}>
                  {company.name}
                </option>
              ))}
            </Select>
          </div>
        </div>

        <div aria-busy={isFetching || state.status === 'loading'}>
          {state.status === 'loading' && (
            <div role="status" className="flex flex-col gap-3 p-4">
              <span className="sr-only">Loading credits</span>
              {[0, 1, 2].map((row) => (
                <div key={row} className="h-14 animate-pulse rounded-md bg-secondary/60" />
              ))}
            </div>
          )}

          {state.status === 'error' && (
            <div role="alert" className="flex flex-col items-start gap-3 p-5">
              <div>
                <p className="text-sm font-medium">Credits could not be loaded</p>
                <p className="mt-1 text-[13px] text-muted-foreground">{state.message}</p>
              </div>
              <Button type="button" variant="outline" onClick={onRetry}>
                Try again
              </Button>
            </div>
          )}

          {state.status === 'ready' && state.items.length === 0 && (
            <div className="flex flex-col items-center gap-3 px-5 py-12 text-center">
              <span className="grid size-10 place-items-center rounded-full bg-secondary text-muted-foreground">
                <IndianRupee aria-hidden="true" className="size-5" />
              </span>
              {hasFilters ? (
                <>
                  <div className="flex flex-col gap-1">
                    <p className="text-sm font-medium">No credits match these filters</p>
                    <p className="text-[13px] text-muted-foreground">
                      Try a company name or reference, or clear the filters.
                    </p>
                  </div>
                  <Button type="button" variant="outline" onClick={clearFilters}>
                    Clear filters
                  </Button>
                </>
              ) : (
                <>
                  <div className="flex flex-col gap-1">
                    <p className="text-sm font-medium">No credits yet</p>
                    <p className="text-[13px] text-muted-foreground">
                      Add the first credit for a company.
                    </p>
                  </div>
                  <Button type="button" onClick={onAdd}>
                    <Plus aria-hidden="true" />
                    Add credit
                  </Button>
                </>
              )}
            </div>
          )}

          {state.status === 'ready' && state.items.length > 0 && (
            <>
              <ul className="divide-y divide-hairline-soft" aria-label="Credits">
                {state.items.map((credit) => (
                  <li key={credit.id}>
                    <button
                      type="button"
                      onClick={() => onOpen(credit.id)}
                      className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors outline-none hover:bg-secondary/50 focus-visible:bg-secondary/50 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-foreground/25"
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-[14px] font-medium">
                          {credit.companyName}
                        </span>
                        <span className="mt-0.5 block truncate text-[12.5px] text-muted-foreground">
                          {summaryLine(credit)}
                        </span>
                      </span>
                      <span className="flex shrink-0 items-center gap-2">
                        <span className="text-[14px] font-medium tabular-nums">
                          {formatPaise(credit.amountPaise)}
                        </span>
                        <ChevronRight
                          aria-hidden="true"
                          className="size-4 shrink-0 text-muted-foreground"
                        />
                      </span>
                    </button>
                  </li>
                ))}
              </ul>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-hairline-soft px-4 py-3">
                <p className="text-[12.5px] text-muted-foreground">
                  Showing {state.offset + 1}–{state.offset + state.items.length} of {state.total}
                  {isFetching ? ' · Updating…' : ''}
                </p>
                {(state.offset > 0 || state.offset + state.limit < state.total) && (
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={onPrevious}
                      disabled={state.offset === 0 || isFetching}
                    >
                      <ChevronLeft aria-hidden="true" />
                      Previous
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={onNext}
                      disabled={state.offset + state.limit >= state.total || isFetching}
                    >
                      Next
                      <ChevronRight aria-hidden="true" />
                    </Button>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </Card>
    </div>
  )
}

export { CreditListView }
