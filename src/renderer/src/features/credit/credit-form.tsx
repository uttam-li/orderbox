import { useEffect } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { CREDIT_FIELD_MESSAGES, type CreditField, type CreditMode } from '@shared/credit'
import type { CompanyOption } from '@shared/company'
import { Button } from '@renderer/components/ui/button'
import { Card, CardContent } from '@renderer/components/ui/card'
import { DatePicker } from '@renderer/components/ui/date-picker'
import { Field } from '@renderer/components/ui/field'
import { FormSection } from '@renderer/components/ui/form-section'
import { Input } from '@renderer/components/ui/input'
import { RadioCardGroup } from '@renderer/components/ui/radio-group'
import { Select } from '@renderer/components/ui/select'
import { Textarea } from '@renderer/components/ui/textarea'
import { isBlank } from '@renderer/lib/validation'
import { cn } from '@renderer/lib/utils'
import {
  EMPTY_CREDIT_FORM_VALUES,
  validateCreditAmount,
  validateCreditDate,
  validateCreditMode,
  validateCreditNotes,
  validateCreditReferenceNumber,
  type CreditFormValues
} from './credit-form-values'

export type { CreditFormValues } from './credit-form-values'

export type CreditFormProps = {
  companies: CompanyOption[]
  defaultValues?: Partial<CreditFormValues>
  onSubmit: (values: CreditFormValues) => void | Promise<void>
  submitLabel?: string
  className?: string
  fieldErrors?: Partial<Record<CreditField, string>>
  formError?: string | null
  onCancel?: () => void
  cancelLabel?: string
}

const CREDIT_FIELDS: CreditField[] = [
  'companyId',
  'creditDate',
  'amount',
  'mode',
  'referenceNumber',
  'notes'
]

const MODE_OPTIONS: Array<{ value: CreditMode; label: string }> = [
  { value: 'bank', label: 'Bank' },
  { value: 'cash', label: 'Cash' }
]

/**
 * Credit form for one Company's payment. It owns form state and validation
 * only; persistence is the caller's job. Amounts travel as trimmed rupee
 * strings and are converted to canonical paise before crossing IPC.
 */
function CreditForm({
  companies,
  defaultValues,
  onSubmit,
  submitLabel = 'Save credit',
  className,
  fieldErrors,
  formError,
  onCancel,
  cancelLabel = 'Cancel'
}: CreditFormProps) {
  const {
    register,
    handleSubmit,
    control,
    setError,
    clearErrors,
    formState: { errors, isSubmitting }
  } = useForm<CreditFormValues>({
    defaultValues: { ...EMPTY_CREDIT_FORM_VALUES, ...defaultValues }
  })

  const mode = useWatch({ control, name: 'mode' })

  useEffect(() => {
    for (const field of CREDIT_FIELDS) {
      const message = fieldErrors?.[field]
      if (message) {
        setError(field, { type: 'server', message })
      } else {
        clearErrors(field)
      }
    }
  }, [fieldErrors, setError, clearErrors])

  const submit = handleSubmit((values) => {
    const trimmed: CreditFormValues = {
      companyId: values.companyId.trim(),
      creditDate: values.creditDate.trim(),
      amount: values.amount.trim(),
      mode: values.mode,
      referenceNumber: values.referenceNumber.trim(),
      notes: values.notes.trim()
    }
    return onSubmit(trimmed)
  })

  return (
    <form
      noValidate
      aria-label="Credit"
      onSubmit={(event) => void submit(event)}
      className={cn('mx-auto w-full max-w-2xl', className)}
    >
      <Card className="py-5">
        <CardContent className="flex flex-col gap-5">
          <FormSection title="Credit Details" description="Company, date, amount and payment mode">
            <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2">
              <Field
                label="Company"
                htmlFor="credit-company"
                error={errors.companyId?.message}
                required
              >
                <Controller
                  control={control}
                  name="companyId"
                  rules={{
                    validate: (value) => !isBlank(value) || CREDIT_FIELD_MESSAGES.companyId
                  }}
                  render={({ field, fieldState }) => (
                    <Select
                      {...field}
                      id="credit-company"
                      className="h-8"
                      aria-invalid={fieldState.error ? true : undefined}
                      aria-describedby={fieldState.error ? 'credit-company-error' : undefined}
                      aria-required="true"
                    >
                      <option value="">Select company...</option>
                      {companies.map((company) => (
                        <option key={company.id} value={String(company.id)}>
                          {company.name}
                        </option>
                      ))}
                    </Select>
                  )}
                />
              </Field>

              <Field
                label="Credit Date"
                htmlFor="credit-date"
                error={errors.creditDate?.message}
                required
              >
                <Controller
                  control={control}
                  name="creditDate"
                  rules={{ validate: validateCreditDate }}
                  render={({ field, fieldState }) => (
                    <DatePicker
                      id="credit-date"
                      className="h-8"
                      value={field.value}
                      onChange={field.onChange}
                      invalid={Boolean(fieldState.error)}
                      aria-describedby={fieldState.error ? 'credit-date-error' : undefined}
                    />
                  )}
                />
              </Field>
            </div>

            <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2">
              <Field label="Amount" htmlFor="credit-amount" error={errors.amount?.message} required>
                <div className="relative">
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm text-muted-foreground"
                  >
                    ₹
                  </span>
                  <Input
                    id="credit-amount"
                    inputMode="decimal"
                    placeholder="0.00"
                    className="h-8 pl-7"
                    aria-invalid={errors.amount ? true : undefined}
                    aria-describedby={errors.amount ? 'credit-amount-error' : undefined}
                    aria-required="true"
                    {...register('amount', { validate: validateCreditAmount })}
                  />
                </div>
              </Field>

              <Field
                label="Reference Number"
                htmlFor="credit-reference"
                error={errors.referenceNumber?.message}
              >
                <Input
                  id="credit-reference"
                  className="h-8"
                  placeholder="Transaction or receipt number"
                  aria-invalid={errors.referenceNumber ? true : undefined}
                  aria-describedby={errors.referenceNumber ? 'credit-reference-error' : undefined}
                  {...register('referenceNumber', { validate: validateCreditReferenceNumber })}
                />
              </Field>
            </div>

            <div className="flex flex-col gap-1.5">
              <RadioCardGroup
                legend="Mode"
                options={MODE_OPTIONS}
                selectedValue={mode}
                inputProps={register('mode', { validate: validateCreditMode })}
                layout="segments"
                size="compact"
                required
              />
              {errors.mode?.message && (
                <p id="credit-mode-error" role="alert" className="text-[12.5px] text-destructive">
                  {errors.mode.message}
                </p>
              )}
            </div>
          </FormSection>

          <FormSection title="Additional Details" description="Optional notes for this credit">
            <Field label="Notes" htmlFor="credit-notes" error={errors.notes?.message}>
              <Textarea
                id="credit-notes"
                placeholder="Enter payment notes..."
                aria-invalid={errors.notes ? true : undefined}
                aria-describedby={errors.notes ? 'credit-notes-error' : undefined}
                {...register('notes', { validate: validateCreditNotes })}
              />
            </Field>
          </FormSection>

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

export { CreditForm }
