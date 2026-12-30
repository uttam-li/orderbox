import type { CalculationResult } from '@shared/box-model-calculation'
import { formatPaise } from '@shared/money'
import { FormSection } from '@renderer/components/ui/form-section'

export type BoxModelCalculationPreviewProps = {
  result: CalculationResult | null
  description?: string
}

const MEASURE_FORMAT = new Intl.NumberFormat('en-IN', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2
})

function formatMeasure(value: number, unit: string): string {
  return `${MEASURE_FORMAT.format(value)} ${unit}`
}

/** Truncated rupee results are formatted with the app's Indian money style. */
function formatRupees(value: number): string {
  return formatPaise(value.toFixed(2).replace('.', ''))
}

function buildRows(result: CalculationResult): Array<{ term: string; value: string }> {
  return [
    { term: 'Decal', value: formatMeasure(result.decalInch, 'in') },
    { term: 'Cutting', value: formatMeasure(result.cuttingInch, 'in') },
    { term: 'Liner GSM', value: formatMeasure(result.linerGsm, 'g/m²') },
    { term: 'Liner GSM with ply', value: formatMeasure(result.linerGsmWithPly, 'g/m²') },
    { term: 'Paper weight', value: formatMeasure(result.paperWeight, 'g') },
    { term: 'Liner weight per layer', value: formatMeasure(result.linerWeightPerLayer, 'g') },
    { term: 'Liner weight', value: formatMeasure(result.linerWeight, 'g') },
    { term: 'Total weight', value: formatMeasure(result.boxTotalWeight, 'g') },
    { term: 'Paper value', value: formatRupees(result.paperValue) },
    { term: 'Liner value per layer', value: formatRupees(result.linerValuePerLayer) },
    { term: 'Liner value', value: formatRupees(result.linerValue) },
    { term: 'Conversion value', value: formatRupees(result.conversionValue) },
    { term: 'Sheet value', value: formatRupees(result.boxTotalValue) },
    { term: 'Cost per box', value: formatRupees(result.calculatedFinalValue) },
    { term: 'Effective rate', value: formatRupees(result.effectiveRate) }
  ]
}

/**
 * Read-only summary of the box model calculation. Presentational only: callers
 * compute the result from form values in the renderer preview or from Main.
 */
function BoxModelCalculationPreview({
  result,
  description = 'Computed from the current inputs with the box model formulas.'
}: BoxModelCalculationPreviewProps) {
  const rows = result ? buildRows(result) : []

  return (
    <FormSection title="Calculated Values" description={description}>
      {result ? (
        <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
          {rows.map((row) => (
            <div
              key={row.term}
              className="flex items-baseline justify-between gap-4 border-b border-hairline-soft pb-2 text-[13px]"
            >
              <dt className="shrink-0 text-muted-foreground">{row.term}</dt>
              <dd className="text-right font-medium tabular-nums">{row.value}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <p className="text-[13px] text-muted-foreground">
          Complete the required fields to preview the calculation.
        </p>
      )}
    </FormSection>
  )
}

export { BoxModelCalculationPreview }
