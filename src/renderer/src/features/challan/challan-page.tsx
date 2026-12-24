import { useRef, useState } from 'react'
import { Button } from '@renderer/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@renderer/components/ui/card'
import { formatDateLabel, parseIsoDate } from '@renderer/lib/date'
import { cn } from '@renderer/lib/utils'
import { ChallanForm, type ChallanCompanyOption, type ChallanFormValues } from './challan-form'

export type ChallanPageProps = {
  companies: ChallanCompanyOption[]
  className?: string
}

type FormSession =
  | { status: 'editing'; values?: ChallanFormValues | undefined; formKey: number }
  | { status: 'review'; values: ChallanFormValues }

type SummaryRow = {
  term: string
  value: string
}

function buildSummaryRows(
  values: ChallanFormValues,
  companies: ChallanCompanyOption[]
): SummaryRow[] {
  const companyLabel =
    companies.find((company) => company.id === values.companyId)?.label ?? values.companyId
  const challanDate = parseIsoDate(values.challanDate)

  const rows: SummaryRow[] = [
    { term: 'Challan number', value: values.challanNumber },
    {
      term: 'Challan date',
      value: challanDate ? formatDateLabel(challanDate) : values.challanDate
    },
    { term: 'Company', value: companyLabel }
  ]

  if (values.notes.trim() !== '') {
    rows.push({ term: 'Notes', value: values.notes })
  }

  return rows
}

type ChallanSummaryProps = {
  values: ChallanFormValues
  companies: ChallanCompanyOption[]
  onEdit: () => void
  onAddAnother: () => void
}

function ChallanSummary({ values, companies, onEdit, onAddAnother }: ChallanSummaryProps) {
  const rows = buildSummaryRows(values, companies)

  return (
    <Card className="w-full">
      <CardHeader className="gap-1.5">
        <CardTitle>Challan captured</CardTitle>
        <p className="text-sm text-muted-foreground">
          Nothing is stored yet: the challan API is not wired. Check the details before moving on.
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
 * Challan page: one focused column and a sectioned form for the challans
 * record. The session moves between editing and review without faking
 * persistence, mirroring the Company, Box Model and Purchase Order pages until
 * the challan API is wired.
 */
function ChallanPage({ companies, className }: ChallanPageProps) {
  const [session, setSession] = useState<FormSession>({ status: 'editing', formKey: 0 })
  const formVersion = useRef(0)

  const openForm = (values?: ChallanFormValues): void => {
    formVersion.current += 1
    setSession({ status: 'editing', values, formKey: formVersion.current })
  }

  const handleSubmit = (values: ChallanFormValues): void => {
    setSession({ status: 'review', values })
  }

  return (
    <div
      className={cn('mx-auto flex w-full max-w-2xl flex-col gap-5 px-4 py-4 md:px-8', className)}
    >
      <div className="flex flex-col gap-1">
        <h1 className="text-xl font-semibold tracking-tight">Challan</h1>
        <p className="text-sm text-muted-foreground">
          Delivery challans for boxes dispatched to companies.
        </p>
      </div>

      {session.status === 'review' ? (
        <ChallanSummary
          values={session.values}
          companies={companies}
          onEdit={() => openForm(session.values)}
          onAddAnother={() => openForm()}
        />
      ) : (
        <ChallanForm
          key={session.formKey}
          companies={companies}
          {...(session.values ? { defaultValues: session.values } : {})}
          onSubmit={handleSubmit}
        />
      )}
    </div>
  )
}

export { ChallanPage }
