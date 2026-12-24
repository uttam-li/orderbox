import { useRef, useState } from 'react'
import { Button } from '@renderer/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@renderer/components/ui/card'
import { formatDateLabel, parseIsoDate } from '@renderer/lib/date'
import { cn } from '@renderer/lib/utils'
import {
  PurchaseOrderForm,
  type PurchaseOrderCompanyOption,
  type PurchaseOrderFormValues,
  type PurchaseOrderModelOption
} from './purchase-order-form'

export type PurchaseOrderPageProps = {
  companies: PurchaseOrderCompanyOption[]
  models: PurchaseOrderModelOption[]
  className?: string
}

type FormSession =
  | { status: 'editing'; values?: PurchaseOrderFormValues | undefined; formKey: number }
  | { status: 'review'; values: PurchaseOrderFormValues }

type SummaryRow = {
  term: string
  value: string
}

function buildSummaryRows(
  values: PurchaseOrderFormValues,
  companies: PurchaseOrderCompanyOption[],
  models: PurchaseOrderModelOption[]
): SummaryRow[] {
  const companyLabel =
    companies.find((company) => company.id === values.companyId)?.label ?? values.companyId
  const modelLabel = models.find((model) => model.id === values.modelId)?.label ?? values.modelId
  const poDate = parseIsoDate(values.poDate)

  return [
    { term: 'Purchase order number', value: values.poNumber },
    {
      term: 'Purchase order date',
      value: poDate ? formatDateLabel(poDate) : values.poDate
    },
    { term: 'Company', value: companyLabel },
    { term: 'Box model', value: modelLabel },
    { term: 'Box order', value: `${values.boxOrder} boxes` }
  ]
}

type PurchaseOrderSummaryProps = {
  values: PurchaseOrderFormValues
  companies: PurchaseOrderCompanyOption[]
  models: PurchaseOrderModelOption[]
  onEdit: () => void
  onAddAnother: () => void
}

function PurchaseOrderSummary({
  values,
  companies,
  models,
  onEdit,
  onAddAnother
}: PurchaseOrderSummaryProps) {
  const rows = buildSummaryRows(values, companies, models)

  return (
    <Card className="w-full">
      <CardHeader className="gap-1.5">
        <CardTitle>Purchase order captured</CardTitle>
        <p className="text-sm text-muted-foreground">
          Nothing is stored yet: the purchase order API is not wired. Check the details before
          moving on.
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
 * Purchase Order page: one focused column and a sectioned form for the
 * purchase_orders record. The session moves between editing and review
 * without faking persistence, mirroring the Company and Box Model pages until
 * the purchase order API is wired.
 */
function PurchaseOrderPage({ companies, models, className }: PurchaseOrderPageProps) {
  const [session, setSession] = useState<FormSession>({ status: 'editing', formKey: 0 })
  const formVersion = useRef(0)

  const openForm = (values?: PurchaseOrderFormValues): void => {
    formVersion.current += 1
    setSession({ status: 'editing', values, formKey: formVersion.current })
  }

  const handleSubmit = (values: PurchaseOrderFormValues): void => {
    setSession({ status: 'review', values })
  }

  return (
    <div
      className={cn('mx-auto flex w-full max-w-2xl flex-col gap-5 px-4 py-4 md:px-8', className)}
    >
      <div className="flex flex-col gap-1">
        <h1 className="text-xl font-semibold tracking-tight">Purchase Order</h1>
        <p className="text-sm text-muted-foreground">
          Purchase orders from companies for their box models.
        </p>
      </div>

      {session.status === 'review' ? (
        <PurchaseOrderSummary
          values={session.values}
          companies={companies}
          models={models}
          onEdit={() => openForm(session.values)}
          onAddAnother={() => openForm()}
        />
      ) : (
        <PurchaseOrderForm
          key={session.formKey}
          companies={companies}
          models={models}
          {...(session.values ? { defaultValues: session.values } : {})}
          onSubmit={handleSubmit}
        />
      )}
    </div>
  )
}

export { PurchaseOrderPage }
