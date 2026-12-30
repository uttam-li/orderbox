import { useEffect } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { CHALLAN_FIELD_MESSAGES, type ChallanField } from '@shared/challan'
import type { CompanyOption } from '@shared/company'
import { Button } from '@renderer/components/ui/button'
import { Card, CardContent } from '@renderer/components/ui/card'
import { DatePicker } from '@renderer/components/ui/date-picker'
import { Field } from '@renderer/components/ui/field'
import { FormSection } from '@renderer/components/ui/form-section'
import { Input } from '@renderer/components/ui/input'
import { Select } from '@renderer/components/ui/select'
import { Textarea } from '@renderer/components/ui/textarea'
import { isBlank } from '@renderer/lib/validation'
import { cn } from '@renderer/lib/utils'
import {
  EMPTY_CHALLAN_FORM_VALUES,
  validateChallanDate,
  validateChallanNotes,
  validateChallanNumber,
  type ChallanFormValues
} from './challan-form-values'

export type { ChallanFormValues } from './challan-form-values'

export type ChallanFormProps = {
  companies: CompanyOption[]
  defaultValues?: Partial<ChallanFormValues>
  onSubmit: (values: ChallanFormValues) => void | Promise<void>
  submitLabel?: string
  className?: string
  fieldErrors?: Partial<Record<ChallanField, string>>
  formError?: string | null
  onCancel?: () => void
  cancelLabel?: string
}

const CHALLAN_FIELDS: ChallanField[] = ['challanNumber', 'challanDate', 'companyId', 'notes']

/**
 * Challan form for one Company's dispatch. It owns form state and validation
 * only; persistence, the stock snapshot and PDF path are the caller's job.
 * Identifiers and numbers travel as trimmed strings so they map directly to
 * the challans columns.
 */
function ChallanForm({
  companies,
  defaultValues,
  onSubmit,
  submitLabel = 'Save challan',
  className,
  fieldErrors,
  formError,
  onCancel,
  cancelLabel = 'Cancel'
}: ChallanFormProps) {
  const {
    register,
    handleSubmit,
    control,
    setError,
    clearErrors,
    formState: { errors, isSubmitting }
  } = useForm<ChallanFormValues>({
    defaultValues: { ...EMPTY_CHALLAN_FORM_VALUES, ...defaultValues }
  })

  useEffect(() => {
    for (const field of CHALLAN_FIELDS) {
      const message = fieldErrors?.[field]
      if (message) {
        setError(field, { type: 'server', message })
      } else {
        clearErrors(field)
      }
    }
  }, [fieldErrors, setError, clearErrors])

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
            title="Challan Details"
            description="Number and date shown on the delivery challan"
          >
            <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2">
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
                  rules={{ validate: validateChallanDate }}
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
                  validate: (value) => !isBlank(value) || CHALLAN_FIELD_MESSAGES.companyId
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
                      <option key={company.id} value={String(company.id)}>
                        {company.name}
                      </option>
                    ))}
                  </Select>
                )}
              />
            </Field>

            <Field label="Notes" htmlFor="challan-notes" error={errors.notes?.message}>
              <Textarea
                id="challan-notes"
                placeholder="Enter delivery notes..."
                aria-invalid={errors.notes ? true : undefined}
                aria-describedby={errors.notes ? 'challan-notes-error' : undefined}
                {...register('notes', { validate: validateChallanNotes })}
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

export { ChallanForm }
