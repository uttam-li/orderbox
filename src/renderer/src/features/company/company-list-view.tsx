import { useState, type FormEvent } from 'react'
import { Building2, ChevronLeft, ChevronRight, Plus, Search, X } from 'lucide-react'
import type { CompanySummary } from '@shared/company'
import { Button } from '@renderer/components/ui/button'
import { Card } from '@renderer/components/ui/card'
import { Input } from '@renderer/components/ui/input'
import { cn } from '@renderer/lib/utils'
import { openingBalanceLabel } from './company-format'

export type CompanyListState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | {
      status: 'ready'
      items: CompanySummary[]
      total: number
      limit: number
      offset: number
    }

export type CompanyListViewProps = {
  state: CompanyListState
  initialSearch?: string
  notice?: string | undefined
  isFetching?: boolean
  onSearch: (search: string) => void
  onRetry: () => void
  onAdd: () => void
  onOpen: (id: number) => void
  onPrevious: () => void
  onNext: () => void
  className?: string
}

function CompanyListView({
  state,
  initialSearch = '',
  notice,
  isFetching = false,
  onSearch,
  onRetry,
  onAdd,
  onOpen,
  onPrevious,
  onNext,
  className
}: CompanyListViewProps) {
  const [searchText, setSearchText] = useState(initialSearch)

  const submitSearch = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault()
    onSearch(searchText.trim())
  }

  const clearSearch = (): void => {
    setSearchText('')
    onSearch('')
  }

  return (
    <div
      className={cn('mx-auto flex w-full max-w-4xl flex-col gap-5 px-4 py-5 md:px-8', className)}
    >
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div className="flex flex-col gap-1">
          <h1 className="text-xl font-semibold tracking-tight">Companies</h1>
          <p className="text-sm text-muted-foreground">
            Companies you manufacture for, with their opening balances.
          </p>
        </div>
        <Button type="button" onClick={onAdd}>
          <Plus aria-hidden="true" />
          Add company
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
        <form
          role="search"
          onSubmit={submitSearch}
          className="flex items-center gap-2 border-b border-hairline-soft p-3"
        >
          <label htmlFor="company-search" className="sr-only">
            Search companies
          </label>
          <Input
            id="company-search"
            type="search"
            value={searchText}
            placeholder="Search by company name"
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

        <div aria-busy={isFetching || state.status === 'loading'}>
          {state.status === 'loading' && (
            <div role="status" className="flex flex-col gap-3 p-4">
              <span className="sr-only">Loading companies</span>
              {[0, 1, 2].map((row) => (
                <div key={row} className="h-14 animate-pulse rounded-md bg-secondary/60" />
              ))}
            </div>
          )}

          {state.status === 'error' && (
            <div role="alert" className="flex flex-col items-start gap-3 p-5">
              <div>
                <p className="text-sm font-medium">Companies could not be loaded</p>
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
                <Building2 aria-hidden="true" className="size-5" />
              </span>
              {initialSearch !== '' ? (
                <>
                  <div className="flex flex-col gap-1">
                    <p className="text-sm font-medium">No companies match “{initialSearch}”</p>
                    <p className="text-[13px] text-muted-foreground">
                      Try part of the company name, or clear the search.
                    </p>
                  </div>
                  <Button type="button" variant="outline" onClick={clearSearch}>
                    Clear search
                  </Button>
                </>
              ) : (
                <>
                  <div className="flex flex-col gap-1">
                    <p className="text-sm font-medium">No companies yet</p>
                    <p className="text-[13px] text-muted-foreground">
                      Add the first company you manufacture for.
                    </p>
                  </div>
                  <Button type="button" onClick={onAdd}>
                    <Plus aria-hidden="true" />
                    Add company
                  </Button>
                </>
              )}
            </div>
          )}

          {state.status === 'ready' && state.items.length > 0 && (
            <>
              <ul className="divide-y divide-hairline-soft" aria-label="Companies">
                {state.items.map((company) => (
                  <li key={company.id}>
                    <button
                      type="button"
                      onClick={() => onOpen(company.id)}
                      className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors outline-none hover:bg-secondary/50 focus-visible:bg-secondary/50 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-foreground/25"
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-[14px] font-medium">
                          {company.name}
                        </span>
                        <span className="mt-0.5 block text-[12.5px] text-muted-foreground">
                          {openingBalanceLabel(company.openingBalance)}
                        </span>
                      </span>
                      <ChevronRight
                        aria-hidden="true"
                        className="size-4 shrink-0 text-muted-foreground"
                      />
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

export { CompanyListView }
