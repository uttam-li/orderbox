import { Controller, useForm, useWatch } from 'react-hook-form'
import { Button } from '@renderer/components/ui/button'
import { Card, CardContent } from '@renderer/components/ui/card'
import { DatePicker } from '@renderer/components/ui/date-picker'
import { Field } from '@renderer/components/ui/field'
import { Input } from '@renderer/components/ui/input'
import { RadioCardGroup } from '@renderer/components/ui/radio-group'
import { isBlank, isMoneyAmount } from '@renderer/lib/validation'
import { cn } from '@renderer/lib/utils'

export type CompanyFormValues = {
  name: string
  openingBalance: string
  direction: 'owed' | 'advance'
  openingDate: string
}

export type CompanyFormProps = {
  defaultValues?: Partial<CompanyFormValues>
  onSubmit: (values: CompanyFormValues) => void | Promise<void>
  submitLabel?: string
  className?: string
}

const EMPTY_VALUES: CompanyFormValues = {
  name: '',
  openingBalance: '',
  direction: 'owed',
  openingDate: ''
}

const DIRECTIONS: Array<{
  value: CompanyFormValues['direction']
  label: string
  description: string
}> = [
  { value: 'owed', label: 'Owed', description: 'The company owes you.' },
  { value: 'advance', label: 'Advance', description: 'You hold their advance.' }
]

/**
 * Company master form. It only manages form state and validation; persistence
 * is the caller's job, so the same form serves the Storybook UI and the real
 * renderer.
 */
function CompanyForm({
  defaultValues,
  onSubmit,
  submitLabel = 'Save company',
  className
}: CompanyFormProps) {
  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting }
  } = useForm<CompanyFormValues>({
    defaultValues: { ...EMPTY_VALUES, ...defaultValues }
  })

  const direction = useWatch({ control, name: 'direction' })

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
      className={cn('mx-auto w-full max-w-xl', className)}
    >
      <Card className="py-5">
        <CardContent className="flex flex-col gap-5">
          <Field label="Company name" htmlFor="company-name" error={errors.name?.message}>
            <Input
              id="company-name"
              placeholder="Northwind Packaging"
              autoComplete="organization"
              aria-invalid={errors.name ? true : undefined}
              aria-describedby={errors.name ? 'company-name-error' : undefined}
              {...register('name', {
                required: 'Company name is required',
                maxLength: { value: 120, message: 'Keep the name under 120 characters' },
                validate: (value) => value.trim().length > 0 || 'Company name is required'
              })}
            />
          </Field>

          <div className="flex flex-col gap-4 border-t border-hairline-soft pt-5">
            <div className="flex flex-col gap-0.5">
              <h3 className="text-[13px] font-semibold text-foreground">Opening balance</h3>
              <p className="text-[12px] text-muted-foreground">
                Optional. Leave it blank when the company starts at zero.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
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
                        if (Number(value.trim()) <= 0) {
                          return 'Amount must be greater than zero'
                        }
                        return true
                      }
                    })}
                  />
                </div>
              </Field>

              <Field label="As of" htmlFor="opening-date">
                <Controller
                  control={control}
                  name="openingDate"
                  render={({ field }) => (
                    <DatePicker id="opening-date" value={field.value} onChange={field.onChange} />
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
            />
          </div>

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

export { CompanyForm }
