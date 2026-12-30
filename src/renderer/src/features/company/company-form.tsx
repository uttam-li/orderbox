import { useEffect } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import type { CompanyField } from '@shared/company'
import { parseRupeesToPaise } from '@shared/money'
import { Button } from '@renderer/components/ui/button'
import { Card, CardContent } from '@renderer/components/ui/card'
import { DatePicker } from '@renderer/components/ui/date-picker'
import { Field } from '@renderer/components/ui/field'
import { FormSection } from '@renderer/components/ui/form-section'
import { Input } from '@renderer/components/ui/input'
import { RadioCardGroup } from '@renderer/components/ui/radio-group'
import { parseIsoDate } from '@renderer/lib/date'
import { isBlank, isMoneyAmount } from '@renderer/lib/validation'
import { cn } from '@renderer/lib/utils'
import { EMPTY_COMPANY_FORM_VALUES, type CompanyFormValues } from './company-form-values'

export type { CompanyFormValues } from './company-form-values'

export type CompanyFormProps = {
  defaultValues?: Partial<CompanyFormValues>
  onSubmit: (values: CompanyFormValues) => void | Promise<void>
  submitLabel?: string
  className?: string
  fieldErrors?: Partial<Record<CompanyField, string>>
  formError?: string | null
  openingBalanceLocked?: boolean
  onCancel?: () => void
  cancelLabel?: string
}

const DIRECTIONS: Array<{
  value: CompanyFormValues['direction']
  label: string
  description: string
}> = [
  { value: 'owed', label: 'Owed', description: 'The company owes you.' },
  { value: 'advance', label: 'Advance', description: 'You hold their advance.' }
]

const COMPANY_FIELDS: CompanyField[] = ['name', 'openingBalance', 'direction', 'openingDate']

/**
 * Company master form. It owns form state and user-facing validation only;
 * Main remains the authority and its field errors are applied here.
 */
function CompanyForm({
  defaultValues,
  onSubmit,
  submitLabel = 'Save company',
  className,
  fieldErrors,
  formError,
  openingBalanceLocked = false,
  onCancel,
  cancelLabel = 'Cancel'
}: CompanyFormProps) {
  const {
    register,
    handleSubmit,
    control,
    setError,
    clearErrors,
    getValues,
    setValue,
    formState: { errors, isSubmitting }
  } = useForm<CompanyFormValues>({
    defaultValues: { ...EMPTY_COMPANY_FORM_VALUES, ...defaultValues }
  })

  const direction = useWatch({ control, name: 'direction' })
  const openingBalance = useWatch({ control, name: 'openingBalance' })
  const openingDate = useWatch({ control, name: 'openingDate' })

  useEffect(() => {
    for (const field of COMPANY_FIELDS) {
      const message = fieldErrors?.[field]
      if (message) {
        setError(field, { type: 'server', message })
      } else {
        clearErrors(field)
      }
    }
  }, [fieldErrors, setError, clearErrors])

  useEffect(() => {
    if (!openingBalanceLocked && isBlank(openingBalance) && openingDate !== '') {
      setValue('openingDate', '', { shouldValidate: false })
    }
  }, [openingBalance, openingDate, openingBalanceLocked, setValue])

  const submit = handleSubmit((values) =>
    onSubmit({
      ...values,
      name: values.name.trim(),
      openingBalance: values.openingBalance.trim()
    })
  )

  return (
    <form
      noValidate
      aria-label="Company"
      onSubmit={(event) => void submit(event)}
      className={cn('mx-auto w-full max-w-2xl', className)}
    >
      <Card className="py-5">
        <CardContent className="flex flex-col gap-5">
          <FormSection title="Company Details">
            <Field label="Company name" htmlFor="company-name" error={errors.name?.message}>
              <Input
                id="company-name"
                placeholder="Northwind Packaging"
                autoComplete="organization"
                maxLength={120}
                aria-invalid={errors.name ? true : undefined}
                aria-describedby={errors.name ? 'company-name-error' : undefined}
                {...register('name', {
                  required: 'Company name is required',
                  maxLength: { value: 120, message: 'Keep the name under 120 characters' },
                  validate: (value) => value.trim().length > 0 || 'Company name is required'
                })}
              />
            </Field>
          </FormSection>

          <FormSection
            title="Opening Balance"
            description={
              openingBalanceLocked
                ? 'Locked because this company already has purchase orders, challans or credits.'
                : 'Optional. Leave it blank when the company starts at zero.'
            }
          >
            <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2">
              <Field
                label="Amount"
                htmlFor="opening-balance"
                error={errors.openingBalance?.message}
              >
                <div className="relative">
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm text-muted-foreground"
                  >
                    ₹
                  </span>
                  <Input
                    id="opening-balance"
                    inputMode="decimal"
                    placeholder="0.00"
                    className="pl-7"
                    disabled={openingBalanceLocked}
                    aria-invalid={errors.openingBalance ? true : undefined}
                    aria-describedby={errors.openingBalance ? 'opening-balance-error' : undefined}
                    {...register('openingBalance', {
                      validate: (value) => {
                        if (isBlank(value)) {
                          return true
                        }
                        if (!isMoneyAmount(value)) {
                          return 'Enter an amount like 1250 or 1250.50'
                        }
                        if (!parseRupeesToPaise(value)) {
                          return 'Amount must be greater than zero and within the allowed limit'
                        }
                        return true
                      }
                    })}
                  />
                </div>
              </Field>

              <Field label="As of" htmlFor="opening-date" error={errors.openingDate?.message}>
                <Controller
                  control={control}
                  name="openingDate"
                  rules={{
                    validate: (value) => {
                      if (value === '') {
                        return true
                      }
                      if (!parseIsoDate(value)) {
                        return 'Enter a real date'
                      }
                      if (isBlank(getValues('openingBalance'))) {
                        return 'Enter an opening balance amount first'
                      }
                      return true
                    }
                  }}
                  render={({ field }) => (
                    <DatePicker
                      id="opening-date"
                      value={field.value}
                      onChange={field.onChange}
                      disabled={openingBalanceLocked}
                      {...(errors.openingDate
                        ? { invalid: true, 'aria-describedby': 'opening-date-error' }
                        : {})}
                    />
                  )}
                />
              </Field>
            </div>

            <RadioCardGroup
              legend="Direction"
              options={DIRECTIONS}
              selectedValue={direction}
              inputProps={register('direction')}
              layout="cards"
              disabled={openingBalanceLocked}
            />
            {errors.direction?.message && (
              <p id="direction-error" className="text-[12.5px] text-destructive">
                {errors.direction.message}
              </p>
            )}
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

export { CompanyForm }
