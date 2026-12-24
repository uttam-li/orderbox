import type { ReactNode } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { Button } from '@renderer/components/ui/button'
import { Card, CardContent } from '@renderer/components/ui/card'
import { DatePicker } from '@renderer/components/ui/date-picker'
import { Field } from '@renderer/components/ui/field'
import { Input } from '@renderer/components/ui/input'
import { Select } from '@renderer/components/ui/select'
import { Textarea } from '@renderer/components/ui/textarea'
import { parseIsoDate } from '@renderer/lib/date'
import { isBlank, isPositiveInteger } from '@renderer/lib/validation'
import { cn } from '@renderer/lib/utils'

export type ChallanCompanyOption = {
  id: string
  label: string
}

export type ChallanFormValues = {
  challanNumber: string
  challanDate: string
  companyId: string
  notes: string
}

export type ChallanFormProps = {
  companies: ChallanCompanyOption[]
  defaultValues?: Partial<ChallanFormValues>
  onSubmit: (values: ChallanFormValues) => void | Promise<void>
  submitLabel?: string
  className?: string
}

const EMPTY_VALUES: ChallanFormValues = {
  challanNumber: '',
  challanDate: '',
  companyId: '',
  notes: ''
}

type FormSectionProps = {
  title: string
  description: string
  first?: boolean
  children: ReactNode
}

function FormSection({ title, description, first = false, children }: FormSectionProps) {
  return (
    <section className={cn('flex flex-col gap-4', !first && 'border-t border-hairline-soft pt-5')}>
      <div className="flex flex-col gap-0.5">
        <h3 className="text-[13px] font-semibold text-foreground">{title}</h3>
        <p className="text-[12px] text-muted-foreground">{description}</p>
      </div>
      {children}
    </section>
  )
}

function validateChallanNumber(value: string): true | string {
  if (isBlank(value)) {
    return 'Challan number is required'
  }
  return isPositiveInteger(value) || 'Enter a whole number greater than zero'
}

/**
 * Challan form for one Company's dispatch. It owns form state and validation
 * only; persistence, the snapshot and PDF path are the caller's job.
 * Identifiers and numbers travel as trimmed strings so they map directly to
 * the challans columns.
 */
function ChallanForm({
  companies,
  defaultValues,
  onSubmit,
  submitLabel = 'Save challan',
  className
}: ChallanFormProps) {
  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting }
  } = useForm<ChallanFormValues>({
    defaultValues: { ...EMPTY_VALUES, ...defaultValues }
  })

  const submit = handleSubmit((values) => {
    const trimmed: ChallanFormValues = {
      challanNumber: values.challanNumber.trim(),
      challanDate: values.challanDate.trim(),
      companyId: values.companyId.trim(),
      notes: values.notes.trim()
    }
    return onSubmit(trimmed)
  })

  return (
    <form
      noValidate
      aria-label="Challan"
      onSubmit={(event) => void submit(event)}
      className={cn('mx-auto w-full max-w-2xl', className)}
    >
      <Card className="py-5">
        <CardContent className="flex flex-col gap-5">
          <FormSection
            first
            title="Challan Details"
            description="Number and date shown on the delivery challan"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                label="Challan Number"
                htmlFor="challan-number"
                error={errors.challanNumber?.message}
                required
              >
                <Input
                  id="challan-number"
                  inputMode="numeric"
                  placeholder="Enter number"
                  aria-invalid={errors.challanNumber ? true : undefined}
                  aria-describedby={errors.challanNumber ? 'challan-number-error' : undefined}
                  aria-required="true"
                  {...register('challanNumber', { validate: validateChallanNumber })}
                />
              </Field>

              <Field
                label="Challan Date"
                htmlFor="challan-date"
                error={errors.challanDate?.message}
                required
              >
                <Controller
                  control={control}
                  name="challanDate"
                  rules={{
                    validate: (value) => {
                      if (isBlank(value)) {
                        return 'Select the challan date'
                      }
                      return parseIsoDate(value) !== undefined || 'Enter a valid date'
                    }
                  }}
                  render={({ field, fieldState }) => (
                    <DatePicker
                      id="challan-date"
                      value={field.value}
                      onChange={field.onChange}
                      invalid={Boolean(fieldState.error)}
                      aria-describedby={fieldState.error ? 'challan-date-error' : undefined}
                    />
                  )}
                />
              </Field>
            </div>
          </FormSection>

          <FormSection title="Delivery Details" description="Company and notes for the dispatch">
            <Field
              label="Company"
              htmlFor="challan-company"
              error={errors.companyId?.message}
              required
            >
              <Controller
                control={control}
                name="companyId"
                rules={{
                  validate: (value) => value.trim() !== '' || 'Select a company'
                }}
                render={({ field, fieldState }) => (
                  <Select
                    {...field}
                    id="challan-company"
                    aria-invalid={fieldState.error ? true : undefined}
                    aria-describedby={fieldState.error ? 'challan-company-error' : undefined}
                    aria-required="true"
                  >
                    <option value="">Select company...</option>
                    {companies.map((company) => (
                      <option key={company.id} value={company.id}>
                        {company.label}
                      </option>
                    ))}
                  </Select>
                )}
              />
            </Field>

            <Field label="Notes" htmlFor="challan-notes">
              <Textarea
                id="challan-notes"
                placeholder="Enter delivery notes..."
                {...register('notes')}
              />
            </Field>
          </FormSection>

          <div className="flex items-center justify-end gap-2 border-t border-hairline-soft pt-4">
            <Button type="submit" disabled={isSubmitting}>
              {submitLabel}
            </Button>
          </div>
        </CardContent>
      </Card>
    </form>
  )
}

export { ChallanForm }
