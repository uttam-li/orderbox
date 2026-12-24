import { useRef, useState } from 'react'
import { Button } from '@renderer/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@renderer/components/ui/card'
import { formatDateLabel, parseIsoDate } from '@renderer/lib/date'
import { cn } from '@renderer/lib/utils'
import { CompanyForm, type CompanyFormValues } from './company-form'

export type CompanyPageProps = {
  className?: string
}

type FormSession =
  | { status: 'editing'; values?: CompanyFormValues | undefined; formKey: number }
  | { status: 'review'; values: CompanyFormValues }

const DIRECTION_LABELS: Record<CompanyFormValues['direction'], string> = {
  owed: 'Owed',
  advance: 'Advance'
}

type CompanySummaryProps = {
  values: CompanyFormValues
  onEdit: () => void
  onAddAnother: () => void
}

function CompanySummary({ values, onEdit, onAddAnother }: CompanySummaryProps) {
  const openingDate = parseIsoDate(values.openingDate)
  const hasOpeningBalance = values.openingBalance !== ''

  return (
    <Card className="w-full">
      <CardHeader className="gap-1.5">
        <CardTitle>Company captured</CardTitle>
        <p className="text-sm text-muted-foreground">
          Nothing is stored yet: the company API is not wired. Check the details before moving on.
        </p>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <dl className="divide-y divide-hairline-soft rounded-md border border-border">
          <div className="flex items-baseline justify-between gap-4 px-4 py-3">
            <dt className="shrink-0 text-[13px] text-muted-foreground">Name</dt>
            <dd className="text-right text-[13px] font-medium">{values.name}</dd>
          </div>
          {hasOpeningBalance && (
            <div className="flex items-baseline justify-between gap-4 px-4 py-3">
              <dt className="shrink-0 text-[13px] text-muted-foreground">Opening balance</dt>
              <dd className="text-right text-[13px] font-medium">
                ₹{values.openingBalance} · {DIRECTION_LABELS[values.direction]}
                {openingDate ? ` · ${formatDateLabel(openingDate)}` : ''}
              </dd>
            </div>
          )}
        </dl>
        <div className="flex items-center justify-end gap-2 border-t border-hairline-soft pt-4">
          <Button variant="ghost" onClick={onEdit}>
            Edit details
          </Button>
          <Button variant="outline" onClick={onAddAnother}>
            Add another
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

/**
 * Company page: one focused column, a page header that states the module, and
 * a form session that moves between editing and review without faking
 * persistence. The route renders this component directly.
 */
function CompanyPage({ className }: CompanyPageProps) {
  const [session, setSession] = useState<FormSession>({ status: 'editing', formKey: 0 })
  const formVersion = useRef(0)

  const openForm = (values?: CompanyFormValues): void => {
    formVersion.current += 1
    setSession({ status: 'editing', values, formKey: formVersion.current })
  }

  const handleSubmit = (values: CompanyFormValues): void => {
    setSession({ status: 'review', values })
  }

  return (
    <div className={cn('mx-auto flex w-full max-w-xl flex-col gap-5 px-4 py-4 md:px-8', className)}>
      <div className="flex flex-col gap-1">
        <h1 className="text-xl font-semibold tracking-tight">Company</h1>
        <p className="text-sm text-muted-foreground">
          Companies you manufacture for, with their models, orders and credits.
        </p>
      </div>

      {session.status === 'review' ? (
        <CompanySummary
          values={session.values}
          onEdit={() => openForm(session.values)}
          onAddAnother={() => openForm()}
        />
      ) : (
        <CompanyForm
          key={session.formKey}
          {...(session.values ? { defaultValues: session.values } : {})}
          onSubmit={handleSubmit}
        />
      )}
    </div>
  )
}

export { CompanyPage }
