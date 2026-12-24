import { useRef, useState } from 'react'
import { Button } from '@renderer/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@renderer/components/ui/card'
import { formatDateLabel, parseIsoDate } from '@renderer/lib/date'
import { cn } from '@renderer/lib/utils'
import {
  CreditForm,
  type CreditCompanyOption,
  type CreditFormValues,
  type CreditMode
} from './credit-form'

export type CreditPageProps = {
  companies: CreditCompanyOption[]
  className?: string
}

type FormSession =
  | { status: 'editing'; values?: CreditFormValues | undefined; formKey: number }
  | { status: 'review'; values: CreditFormValues }

type SummaryRow = {
  term: string
  value: string
}

const MODE_LABELS: Record<CreditMode, string> = {
  bank: 'Bank',
  cash: 'Cash'
}

function buildSummaryRows(
  values: CreditFormValues,
  companies: CreditCompanyOption[]
): SummaryRow[] {
  const companyLabel =
    companies.find((company) => company.id === values.companyId)?.label ?? values.companyId
  const creditDate = parseIsoDate(values.creditDate)

  const rows: SummaryRow[] = [
    { term: 'Company', value: companyLabel },
    {
      term: 'Credit date',
      value: creditDate ? formatDateLabel(creditDate) : values.creditDate
    },
    { term: 'Amount', value: `₹${values.amount}` },
    { term: 'Mode', value: MODE_LABELS[values.mode] }
  ]

  if (values.referenceNumber.trim() !== '') {
    rows.push({ term: 'Reference number', value: values.referenceNumber })
  }
  if (values.notes.trim() !== '') {
    rows.push({ term: 'Notes', value: values.notes })
  }

  return rows
}

type CreditSummaryProps = {
  values: CreditFormValues
  companies: CreditCompanyOption[]
  onEdit: () => void
  onAddAnother: () => void
}

function CreditSummary({ values, companies, onEdit, onAddAnother }: CreditSummaryProps) {
  const rows = buildSummaryRows(values, companies)

  return (
    <Card className="w-full">
      <CardHeader className="gap-1.5">
        <CardTitle>Credit captured</CardTitle>
        <p className="text-sm text-muted-foreground">
          Nothing is stored yet: the credit API is not wired. Check the details before moving on.
        </p>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <dl className="divide-y divide-hairline-soft rounded-md border border-border">
          {rows.map((row) => (
            <div key={row.term} className="flex items-baseline justify-between gap-4 px-4 py-3">
              <dt className="shrink-0 text-[13px] text-muted-foreground">{row.term}</dt>
              <dd className="text-right text-[13px] font-medium">{row.value}</dd>
            </div>
          ))}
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
 * Credit page: one focused column and a sectioned form for the credits record.
 * The session moves between editing and review without faking persistence,
 * mirroring the Company, Box Model, Purchase Order and Challan pages until the
 * credit API is wired.
 */
function CreditPage({ companies, className }: CreditPageProps) {
  const [session, setSession] = useState<FormSession>({ status: 'editing', formKey: 0 })
  const formVersion = useRef(0)

  const openForm = (values?: CreditFormValues): void => {
    formVersion.current += 1
    setSession({ status: 'editing', values, formKey: formVersion.current })
  }

  const handleSubmit = (values: CreditFormValues): void => {
    setSession({ status: 'review', values })
  }

  return (
    <div
      className={cn('mx-auto flex w-full max-w-2xl flex-col gap-5 px-4 py-4 md:px-8', className)}
    >
      <div className="flex flex-col gap-1">
        <h1 className="text-xl font-semibold tracking-tight">Credit</h1>
        <p className="text-sm text-muted-foreground">
          Payments received from companies, by bank or cash.
        </p>
      </div>

      {session.status === 'review' ? (
        <CreditSummary
          values={session.values}
          companies={companies}
          onEdit={() => openForm(session.values)}
          onAddAnother={() => openForm()}
        />
      ) : (
        <CreditForm
          key={session.formKey}
          companies={companies}
          {...(session.values ? { defaultValues: session.values } : {})}
          onSubmit={handleSubmit}
        />
      )}
    </div>
  )
}

export { CreditPage }
