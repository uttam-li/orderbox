import { useRef, useState } from 'react'
import { Button } from '@renderer/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@renderer/components/ui/card'
import { cn } from '@renderer/lib/utils'
import { BoxModelForm, type BoxModelCompanyOption } from './box-model-form'
import { BoxModelCalculationPreview } from './box-model-calculation-preview'
import { calculateBoxModelPreview, type BoxModelFormValues } from './box-model-form-values'

export type BoxModelPageProps = {
  companies: BoxModelCompanyOption[]
  className?: string
}

type FormSession =
  | { status: 'editing'; values?: BoxModelFormValues | undefined; formKey: number }
  | { status: 'review'; values: BoxModelFormValues }

type SummaryRow = {
  term: string
  value: string
}

function buildSummaryRows(
  values: BoxModelFormValues,
  companies: BoxModelCompanyOption[]
): SummaryRow[] {
  const companyLabel =
    companies.find((company) => company.id === values.companyId)?.label ?? values.companyId

  const rows: SummaryRow[] = [
    { term: 'Company', value: companyLabel },
    { term: 'Model', value: values.modelName },
    {
      term: 'Dimensions',
      value: `${values.lengthMm} × ${values.widthMm} × ${values.heightMm} mm · flap ${values.flapMm} mm`
    },
    {
      term: 'Paper',
      value: `${values.topPaper} top · ${values.flutePaper} flute · ${values.bottomPaper} bottom`
    },
    {
      term: 'Ply & flute',
      value: `${values.ply} ply · ${values.fluteType} flute · UPS ${values.ups}`
    },
    {
      term: 'Paper / liner',
      value: `₹${values.paperRate} · ₹${values.linerRate}`
    },
    { term: 'Box rate', value: `₹${values.boxRate}` },
    {
      term: 'Calculation',
      value:
        values.calculationMode === 'manual'
          ? `Manual · decal ${values.manualDecalInch}" · cutting ${values.manualCuttingInch}"`
          : 'Auto'
    }
  ]

  if (values.notes.trim() !== '') {
    rows.push({ term: 'Notes', value: values.notes })
  }
  if (values.paperNotes.trim() !== '') {
    rows.push({ term: 'Paper notes', value: values.paperNotes })
  }

  return rows
}

type BoxModelSummaryProps = {
  values: BoxModelFormValues
  companies: BoxModelCompanyOption[]
  onEdit: () => void
  onAddAnother: () => void
}

function BoxModelSummary({ values, companies, onEdit, onAddAnother }: BoxModelSummaryProps) {
  const rows = buildSummaryRows(values, companies)
  const calculation = calculateBoxModelPreview(values)

  return (
    <Card className="w-full">
      <CardHeader className="gap-1.5">
        <CardTitle>Box model captured</CardTitle>
        <p className="text-sm text-muted-foreground">
          Nothing is stored yet: the model API is not wired. Check the specification before moving
          on.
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
        <BoxModelCalculationPreview
          result={calculation}
          description="Computed from this specification with the box model formulas."
        />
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
 * Box Model page: one focused column and a sectioned specification form
 * (Basic Information, Box Dimensions, Paper Details, Pricing & Calculation)
 * with a live calculated-values preview. The session moves between editing
 * and review without faking persistence, mirroring the Company page until the
 * model API is wired.
 */
function BoxModelPage({ companies, className }: BoxModelPageProps) {
  const [session, setSession] = useState<FormSession>({ status: 'editing', formKey: 0 })
  const formVersion = useRef(0)

  const openForm = (values?: BoxModelFormValues): void => {
    formVersion.current += 1
    setSession({ status: 'editing', values, formKey: formVersion.current })
  }

  const handleSubmit = (values: BoxModelFormValues): void => {
    setSession({ status: 'review', values })
  }

  return (
    <div
      className={cn('mx-auto flex w-full max-w-2xl flex-col gap-5 px-4 py-4 md:px-8', className)}
    >
      <div className="flex flex-col gap-1">
        <h1 className="text-xl font-semibold tracking-tight">Box Model</h1>
        <p className="text-sm text-muted-foreground">
          Box specifications for your companies. Create one here, then use it on orders.
        </p>
      </div>

      {session.status === 'review' ? (
        <BoxModelSummary
          values={session.values}
          companies={companies}
          onEdit={() => openForm(session.values)}
          onAddAnother={() => openForm()}
        />
      ) : (
        <BoxModelForm
          key={session.formKey}
          companies={companies}
          {...(session.values ? { defaultValues: session.values } : {})}
          onSubmit={handleSubmit}
        />
      )}
    </div>
  )
}

export { BoxModelPage }
