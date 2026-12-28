import { useEffect, type InputHTMLAttributes } from 'react'
import { useForm, useWatch, type Control, type UseFormRegisterReturn } from 'react-hook-form'
import type { BoxModelField } from '@shared/box-model'
import type { CompanyOption } from '@shared/company'
import { Button } from '@renderer/components/ui/button'
import { Card, CardContent } from '@renderer/components/ui/card'
import { Field } from '@renderer/components/ui/field'
import { FormSection } from '@renderer/components/ui/form-section'
import { Input } from '@renderer/components/ui/input'
import { RadioCardGroup } from '@renderer/components/ui/radio-group'
import { Select } from '@renderer/components/ui/select'
import { Textarea } from '@renderer/components/ui/textarea'
import { cn } from '@renderer/lib/utils'
import { BoxModelCalculationPreview } from './box-model-calculation-preview'
import {
  EMPTY_BOX_MODEL_FORM_VALUES,
  calculateBoxModelPreview,
  optionalNonNegativeDecimal,
  requiredMoney,
  requiredPositiveDecimal,
  requiredPositiveInteger,
  type BoxModelFormValues
} from './box-model-form-values'

export type BoxModelFormProps = {
  companies: CompanyOption[]
  defaultValues?: Partial<BoxModelFormValues>
  onSubmit: (values: BoxModelFormValues) => void | Promise<void>
  submitLabel?: string
  className?: string
  fieldErrors?: Partial<Record<BoxModelField, string>>
  formError?: string | null
  companyLocked?: boolean
  onCancel?: () => void
  cancelLabel?: string
}

const PLY_OPTIONS = ['3', '5', '7', '9'].map((value) => ({ value, label: `${value} ply` }))

const FLUTE_TYPE_OPTIONS = [
  { value: 'N', label: 'N Flute' },
  { value: 'E', label: 'E Flute' }
]

const CALCULATION_MODE_OPTIONS = [
  { value: 'auto', label: 'Auto' },
  { value: 'manual', label: 'Manual' }
]

const BOX_MODEL_FIELDS: BoxModelField[] = [
  'companyId',
  'modelName',
  'lengthMm',
  'widthMm',
  'heightMm',
  'flapMm',
  'topPaper',
  'flutePaper',
  'bottomPaper',
  'ply',
  'fluteType',
  'ups',
  'paperRate',
  'linerRate',
  'boxRate',
  'conversionRate',
  'printing',
  'lamination',
  'calculationMode',
  'manualDecalInch',
  'manualCuttingInch',
  'notes',
  'paperNotes'
]

const MAX_NAME_LENGTH = 120
const MAX_NOTES_LENGTH = 2000

type TextFieldProps = {
  id: string
  label: string
  reg: UseFormRegisterReturn
  error?: string | undefined
  hint?: string
  placeholder?: string
  inputMode?: InputHTMLAttributes<HTMLInputElement>['inputMode']
  unit?: string
  required?: boolean
}

/** Labelled text/number input with optional unit suffix. */
function TextField({
  id,
  label,
  reg,
  error,
  hint,
  placeholder,
  inputMode,
  unit,
  required = false
}: TextFieldProps) {
  return (
    <Field label={label} htmlFor={id} hint={hint} error={error} required={required}>
      <div className="relative">
        <Input
          id={id}
          placeholder={placeholder}
          inputMode={inputMode}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          aria-required={required || undefined}
          className={cn('h-8', unit && (unit.length > 2 ? 'pr-12' : 'pr-10'))}
          {...reg}
        />
        {unit && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-[12px] text-muted-foreground"
          >
            {unit}
          </span>
        )}
      </div>
    </Field>
  )
}

/**
 * Isolated subscription so typing in any calculation field updates only the
 * preview, not the whole form, and incomplete input simply hides results.
 */
function LiveCalculationPreview({ control }: { control: Control<BoxModelFormValues> }) {
  const watchedValues = useWatch({ control })
  const values = watchedValues
    ? ({ ...EMPTY_BOX_MODEL_FORM_VALUES, ...watchedValues } as BoxModelFormValues)
    : EMPTY_BOX_MODEL_FORM_VALUES

  return (
    <BoxModelCalculationPreview
      result={calculateBoxModelPreview(values)}
      description="Updates as you enter dimensions, paper, ply, UPS and rates."
    />
  )
}

/**
 * Box model (specification) form for one Company. It owns form state and
 * validation only; persistence is the caller's job. Numeric fields travel as
 * trimmed strings, matching how the schema stores rates as paise text.
 */
function BoxModelForm({
  companies,
  defaultValues,
  onSubmit,
  submitLabel = 'Save box model',
  className,
  fieldErrors,
  formError,
  companyLocked = false,
  onCancel,
  cancelLabel = 'Cancel'
}: BoxModelFormProps) {
  const {
    register,
    handleSubmit,
    control,
    setError,
    clearErrors,
    formState: { errors, isSubmitting }
  } = useForm<BoxModelFormValues>({
    defaultValues: { ...EMPTY_BOX_MODEL_FORM_VALUES, ...defaultValues }
  })

  const calculationMode = useWatch({ control, name: 'calculationMode' })

  useEffect(() => {
    for (const field of BOX_MODEL_FIELDS) {
      const message = fieldErrors?.[field]
      if (message) {
        setError(field, { type: 'server', message })
      } else {
        clearErrors(field)
      }
    }
  }, [fieldErrors, setError, clearErrors])

  const submit = handleSubmit((values) => {
    const trimmed: BoxModelFormValues = {
      ...values,
      companyId: values.companyId.trim(),
      modelName: values.modelName.trim(),
      lengthMm: values.lengthMm.trim(),
      widthMm: values.widthMm.trim(),
      heightMm: values.heightMm.trim(),
      flapMm: values.flapMm.trim(),
      topPaper: values.topPaper.trim(),
      flutePaper: values.flutePaper.trim(),
      bottomPaper: values.bottomPaper.trim(),
      ups: values.ups.trim(),
      paperRate: values.paperRate.trim(),
      linerRate: values.linerRate.trim(),
      boxRate: values.boxRate.trim(),
      conversionRate: values.conversionRate.trim(),
      printing: values.printing.trim(),
      lamination: values.lamination.trim(),
      manualDecalInch: values.calculationMode === 'manual' ? values.manualDecalInch.trim() : '',
      manualCuttingInch: values.calculationMode === 'manual' ? values.manualCuttingInch.trim() : '',
      notes: values.notes.trim(),
      paperNotes: values.paperNotes.trim()
    }
    return onSubmit(trimmed)
  })

  return (
    <form
      noValidate
      aria-label="Box model"
      onSubmit={(event) => void submit(event)}
      className={cn('mx-auto w-full max-w-2xl', className)}
    >
      <Card className="py-5">
        <CardContent className="flex flex-col gap-5">
          <FormSection title="Basic Information" description="Company and model configuration">
            <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2">
              <Field
                label="Company"
                htmlFor="box-model-company"
                hint={companyLocked ? 'Company cannot be changed after creation.' : undefined}
                error={errors.companyId?.message}
                required
              >
                <Select
                  id="box-model-company"
                  className="h-8"
                  aria-invalid={errors.companyId ? true : undefined}
                  aria-describedby={errors.companyId ? 'box-model-company-error' : undefined}
                  aria-required="true"
                  {...register('companyId', {
                    validate: (value) => value.trim() !== '' || 'Select a company'
                  })}
                  disabled={companyLocked}
                >
                  <option value="">Select company...</option>
                  {companies.map((company) => (
                    <option key={company.id} value={String(company.id)}>
                      {company.name}
                    </option>
                  ))}
                </Select>
              </Field>

              <TextField
                id="box-model-name"
                label="Model Name"
                placeholder="Enter model name"
                required
                error={errors.modelName?.message}
                reg={register('modelName', {
                  required: 'Model name is required',
                  maxLength: {
                    value: MAX_NAME_LENGTH,
                    message: 'Keep the name under 120 characters'
                  },
                  validate: (value) => value.trim().length > 0 || 'Model name is required'
                })}
              />
            </div>

            <div className="grid gap-x-4 gap-y-5 sm:grid-cols-3">
              <Field
                label="Flute Type"
                htmlFor="flute-type"
                error={errors.fluteType?.message}
                required
              >
                <Select
                  id="flute-type"
                  className="h-8"
                  aria-invalid={errors.fluteType ? true : undefined}
                  aria-describedby={errors.fluteType ? 'flute-type-error' : undefined}
                  aria-required="true"
                  {...register('fluteType', {
                    validate: (value) => value === 'N' || value === 'E' || 'Choose N or E flute'
                  })}
                >
                  {FLUTE_TYPE_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </Select>
              </Field>

              <Field label="Ply" htmlFor="ply" error={errors.ply?.message} required>
                <Select
                  id="ply"
                  className="h-8"
                  aria-invalid={errors.ply ? true : undefined}
                  aria-describedby={errors.ply ? 'ply-error' : undefined}
                  aria-required="true"
                  {...register('ply', {
                    validate: (value) => value !== '' || 'Select the ply count'
                  })}
                >
                  <option value="">Select ply</option>
                  {PLY_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </Select>
              </Field>

              <TextField
                id="ups"
                label="UPS"
                inputMode="decimal"
                placeholder="0"
                required
                error={errors.ups?.message}
                reg={register('ups', { validate: requiredPositiveDecimal })}
              />
            </div>
          </FormSection>

          <FormSection title="Box Dimensions (MM)">
            <div className="grid gap-x-4 gap-y-5 sm:grid-cols-4">
              <TextField
                id="length-mm"
                label="Length (mm)"
                inputMode="numeric"
                placeholder="Enter length"
                required
                error={errors.lengthMm?.message}
                reg={register('lengthMm', { validate: requiredPositiveInteger })}
              />
              <TextField
                id="width-mm"
                label="Width (mm)"
                inputMode="numeric"
                placeholder="Enter width"
                required
                error={errors.widthMm?.message}
                reg={register('widthMm', { validate: requiredPositiveInteger })}
              />
              <TextField
                id="height-mm"
                label="Height (mm)"
                inputMode="numeric"
                placeholder="Enter height"
                required
                error={errors.heightMm?.message}
                reg={register('heightMm', { validate: requiredPositiveInteger })}
              />
              <TextField
                id="flap-mm"
                label="Flap (mm)"
                inputMode="numeric"
                placeholder="Enter flap"
                required
                error={errors.flapMm?.message}
                reg={register('flapMm', { validate: requiredPositiveInteger })}
              />
            </div>
          </FormSection>

          <FormSection title="Paper Details">
            <div className="grid gap-x-4 gap-y-5 sm:grid-cols-3">
              <TextField
                id="top-paper"
                label="Top Paper"
                inputMode="decimal"
                placeholder="Enter value"
                required
                error={errors.topPaper?.message}
                reg={register('topPaper', { validate: requiredPositiveDecimal })}
              />
              <TextField
                id="flute-paper"
                label="Flute Paper"
                inputMode="decimal"
                placeholder="Enter value"
                required
                error={errors.flutePaper?.message}
                reg={register('flutePaper', { validate: requiredPositiveDecimal })}
              />
              <TextField
                id="bottom-paper"
                label="Bottom Paper"
                inputMode="decimal"
                placeholder="Enter value"
                required
                error={errors.bottomPaper?.message}
                reg={register('bottomPaper', { validate: requiredPositiveDecimal })}
              />
            </div>

            <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2">
              <TextField
                id="paper-rate"
                label="Paper Rate (Price)"
                inputMode="decimal"
                placeholder="Enter paper rate"
                required
                error={errors.paperRate?.message}
                reg={register('paperRate', { validate: requiredMoney })}
              />
              <TextField
                id="liner-rate"
                label="Liner Rate (Price)"
                inputMode="decimal"
                placeholder="Enter liner rate"
                required
                error={errors.linerRate?.message}
                reg={register('linerRate', { validate: requiredMoney })}
              />
            </div>

            <Field label="Paper Notes" htmlFor="paper-notes" error={errors.paperNotes?.message}>
              <Textarea
                id="paper-notes"
                placeholder="Enter paper details..."
                aria-invalid={errors.paperNotes ? true : undefined}
                aria-describedby={errors.paperNotes ? 'paper-notes-error' : undefined}
                {...register('paperNotes', {
                  validate: (value) =>
                    value.trim().length <= MAX_NOTES_LENGTH ||
                    'Keep paper notes under 2000 characters'
                })}
              />
            </Field>
          </FormSection>

          <FormSection title="Pricing & Calculation">
            <RadioCardGroup
              legend="Calculation Mode"
              options={CALCULATION_MODE_OPTIONS}
              selectedValue={calculationMode}
              inputProps={register('calculationMode', {
                validate: (value) => value === 'auto' || value === 'manual' || 'Choose a mode'
              })}
              layout="segments"
              size="compact"
              required
            />
            {errors.calculationMode?.message && (
              <p id="calculation-mode-error" className="text-[12.5px] text-destructive">
                {errors.calculationMode.message}
              </p>
            )}
            {calculationMode === 'manual' && (
              <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2">
                <TextField
                  id="manual-decal"
                  label="Decal"
                  unit="inch"
                  inputMode="decimal"
                  placeholder="0"
                  error={errors.manualDecalInch?.message}
                  reg={register('manualDecalInch', {
                    validate: (value, formValues) =>
                      formValues.calculationMode === 'manual'
                        ? requiredPositiveDecimal(value)
                        : true
                  })}
                />
                <TextField
                  id="manual-cutting"
                  label="Cutting"
                  unit="inch"
                  inputMode="decimal"
                  placeholder="0"
                  error={errors.manualCuttingInch?.message}
                  reg={register('manualCuttingInch', {
                    validate: (value, formValues) =>
                      formValues.calculationMode === 'manual'
                        ? requiredPositiveDecimal(value)
                        : true
                  })}
                />
              </div>
            )}

            <div className="grid gap-x-4 gap-y-5 sm:grid-cols-4">
              <TextField
                id="conversion-rate"
                label="Conversion Rate"
                inputMode="decimal"
                placeholder="0"
                error={errors.conversionRate?.message}
                reg={register('conversionRate', { validate: optionalNonNegativeDecimal })}
              />
              <TextField
                id="printing"
                label="Printing"
                inputMode="decimal"
                placeholder="0"
                error={errors.printing?.message}
                reg={register('printing', { validate: optionalNonNegativeDecimal })}
              />
              <TextField
                id="lamination"
                label="Lamination"
                inputMode="decimal"
                placeholder="0"
                error={errors.lamination?.message}
                reg={register('lamination', { validate: optionalNonNegativeDecimal })}
              />
              <TextField
                id="box-rate"
                label="Box Rate (Price)"
                inputMode="decimal"
                placeholder="Enter box rate"
                required
                error={errors.boxRate?.message}
                reg={register('boxRate', { validate: requiredMoney })}
              />
            </div>

            <Field label="Notes" htmlFor="box-model-notes" error={errors.notes?.message}>
              <Textarea
                id="box-model-notes"
                placeholder="Enter additional notes..."
                aria-invalid={errors.notes ? true : undefined}
                aria-describedby={errors.notes ? 'box-model-notes-error' : undefined}
                {...register('notes', {
                  validate: (value) =>
                    value.trim().length <= MAX_NOTES_LENGTH || 'Keep notes under 2000 characters'
                })}
              />
            </Field>
          </FormSection>

          <LiveCalculationPreview control={control} />

          {formError && (
            <p
              role="alert"
              className="rounded-md border border-destructive/25 bg-destructive/5 px-3 py-2 text-[13px] text-destructive"
            >
              {formError}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-hairline-soft pt-4">
            {onCancel && (
              <Button type="button" variant="ghost" onClick={onCancel} disabled={isSubmitting}>
                {cancelLabel}
              </Button>
            )}
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Saving…' : submitLabel}
            </Button>
          </div>
        </CardContent>
      </Card>
    </form>
  )
}

export { BoxModelForm }
