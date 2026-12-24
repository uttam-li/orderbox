import type { ReactNode } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { Button } from '@renderer/components/ui/button'
import { Card, CardContent } from '@renderer/components/ui/card'
import { DatePicker } from '@renderer/components/ui/date-picker'
import { Field } from '@renderer/components/ui/field'
import { Input } from '@renderer/components/ui/input'
import { RadioCardGroup } from '@renderer/components/ui/radio-group'
import { Select } from '@renderer/components/ui/select'
import { Textarea } from '@renderer/components/ui/textarea'
import { parseIsoDate } from '@renderer/lib/date'
import { isBlank, isMoneyAmount } from '@renderer/lib/validation'
import { cn } from '@renderer/lib/utils'

export type CreditCompanyOption = {
  id: string
  label: string
}

export type CreditMode = 'bank' | 'cash'

export type CreditFormValues = {
  companyId: string
  creditDate: string
  amount: string
  mode: CreditMode
  referenceNumber: string
  notes: string
}

export type CreditFormProps = {
  companies: CreditCompanyOption[]
  defaultValues?: Partial<CreditFormValues>
  onSubmit: (values: CreditFormValues) => void | Promise<void>
  submitLabel?: string
  className?: string
}

const EMPTY_VALUES: CreditFormValues = {
  companyId: '',
  creditDate: '',
  amount: '',
  mode: 'bank',
  referenceNumber: '',
  notes: ''
}

const MODE_OPTIONS = [
  { value: 'bank', label: 'Bank' },
  { value: 'cash', label: 'Cash' }
]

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

function validateAmount(value: string): true | string {
  if (isBlank(value)) {
    return 'Amount is required'
  }
  if (!isMoneyAmount(value)) {
    return 'Enter an amount like 1250 or 1250.50'
  }
  return Number(value.trim()) > 0 || 'Amount must be greater than zero'
}

/**
 * Credit form for one Company's payment. It owns form state and validation
 * only; persistence is the caller's job. Amounts travel as trimmed decimal
 * strings, matching the existing money inputs, and are converted when the
 * caller writes to the legacy credits.amount column.
 */
function CreditForm({
  companies,
  defaultValues,
  onSubmit,
  submitLabel = 'Save credit',
  className
}: CreditFormProps) {
  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting }
  } = useForm<CreditFormValues>({
    defaultValues: { ...EMPTY_VALUES, ...defaultValues }
  })

  const mode = useWatch({ control, name: 'mode' })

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
          <FormSection
            first
            title="Credit Details"
            description="Company, date, amount and payment mode"
          >
            <div className="grid gap-4 sm:grid-cols-2">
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
                    validate: (value) => value.trim() !== '' || 'Select a company'
                  }}
                  render={({ field, fieldState }) => (
                    <Select
                      {...field}
                      id="credit-company"
                      aria-invalid={fieldState.error ? true : undefined}
                      aria-describedby={fieldState.error ? 'credit-company-error' : undefined}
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

              <Field
                label="Credit Date"
                htmlFor="credit-date"
                error={errors.creditDate?.message}
                required
              >
                <Controller
                  control={control}
                  name="creditDate"
                  rules={{
                    validate: (value) => {
                      if (isBlank(value)) {
                        return 'Select the credit date'
                      }
                      return parseIsoDate(value) !== undefined || 'Enter a valid date'
                    }
                  }}
                  render={({ field, fieldState }) => (
                    <DatePicker
                      id="credit-date"
                      value={field.value}
                      onChange={field.onChange}
                      invalid={Boolean(fieldState.error)}
                      aria-describedby={fieldState.error ? 'credit-date-error' : undefined}
                    />
                  )}
                />
              </Field>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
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
                    className="pl-7"
                    aria-invalid={errors.amount ? true : undefined}
                    aria-describedby={errors.amount ? 'credit-amount-error' : undefined}
                    aria-required="true"
                    {...register('amount', { validate: validateAmount })}
                  />
                </div>
              </Field>

              <Field label="Reference Number" htmlFor="credit-reference">
                <Input
                  id="credit-reference"
                  placeholder="Transaction or receipt number"
                  {...register('referenceNumber')}
                />
              </Field>
            </div>

            <RadioCardGroup
              legend="Mode"
              options={MODE_OPTIONS}
              selectedValue={mode}
              inputProps={register('mode')}
              layout="segments"
              required
            />
          </FormSection>

          <FormSection title="Additional Details" description="Optional notes for this credit">
            <Field label="Notes" htmlFor="credit-notes">
              <Textarea
                id="credit-notes"
                placeholder="Enter payment notes..."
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

export { CreditForm }
