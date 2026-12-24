import type { ReactNode } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { Button } from '@renderer/components/ui/button'
import { Card, CardContent } from '@renderer/components/ui/card'
import { DatePicker } from '@renderer/components/ui/date-picker'
import { Field } from '@renderer/components/ui/field'
import { Input } from '@renderer/components/ui/input'
import { Select } from '@renderer/components/ui/select'
import { parseIsoDate } from '@renderer/lib/date'
import { isBlank, isPositiveInteger } from '@renderer/lib/validation'
import { cn } from '@renderer/lib/utils'

export type PurchaseOrderCompanyOption = {
  id: string
  label: string
}

export type PurchaseOrderModelOption = {
  id: string
  companyId: string
  label: string
}

export type PurchaseOrderFormValues = {
  poNumber: string
  poDate: string
  companyId: string
  modelId: string
  boxOrder: string
}

export type PurchaseOrderFormProps = {
  companies: PurchaseOrderCompanyOption[]
  models: PurchaseOrderModelOption[]
  defaultValues?: Partial<PurchaseOrderFormValues>
  onSubmit: (values: PurchaseOrderFormValues) => void | Promise<void>
  submitLabel?: string
  className?: string
}

const EMPTY_VALUES: PurchaseOrderFormValues = {
  poNumber: '',
  poDate: '',
  companyId: '',
  modelId: '',
  boxOrder: ''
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

function validatePoNumber(value: string): true | string {
  if (isBlank(value)) {
    return 'Purchase order number is required'
  }
  return isPositiveInteger(value) || 'Enter a whole number greater than zero'
}

function validateBoxOrder(value: string): true | string {
  if (isBlank(value)) {
    return 'Box order is required'
  }
  return isPositiveInteger(value) || 'Enter a whole number greater than zero'
}

/**
 * Purchase Order form for one Company's order of a Box Model. It owns form
 * state and validation only; persistence, the model snapshot and PDF path are
 * the caller's job. Identifiers and quantities travel as trimmed strings so
 * they map directly to the purchase_orders columns.
 */
function PurchaseOrderForm({
  companies,
  models,
  defaultValues,
  onSubmit,
  submitLabel = 'Save purchase order',
  className
}: PurchaseOrderFormProps) {
  const {
    register,
    handleSubmit,
    control,
    setValue,
    clearErrors,
    formState: { errors, isSubmitting }
  } = useForm<PurchaseOrderFormValues>({
    defaultValues: { ...EMPTY_VALUES, ...defaultValues }
  })

  const companyId = useWatch({ control, name: 'companyId' })
  const availableModels = models.filter((model) => model.companyId === companyId)

  const submit = handleSubmit((values) => {
    const trimmed: PurchaseOrderFormValues = {
      poNumber: values.poNumber.trim(),
      poDate: values.poDate.trim(),
      companyId: values.companyId.trim(),
      modelId: values.modelId.trim(),
      boxOrder: values.boxOrder.trim()
    }
    return onSubmit(trimmed)
  })

  return (
    <form
      noValidate
      aria-label="Purchase order"
      onSubmit={(event) => void submit(event)}
      className={cn('mx-auto w-full max-w-2xl', className)}
    >
      <Card className="py-5">
        <CardContent className="flex flex-col gap-5">
          <FormSection
            first
            title="Purchase Order Details"
            description="Number and date shown on the purchase order"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                label="Purchase Order Number"
                htmlFor="purchase-order-number"
                error={errors.poNumber?.message}
                required
              >
                <Input
                  id="purchase-order-number"
                  inputMode="numeric"
                  placeholder="Enter number"
                  aria-invalid={errors.poNumber ? true : undefined}
                  aria-describedby={errors.poNumber ? 'purchase-order-number-error' : undefined}
                  aria-required="true"
                  {...register('poNumber', { validate: validatePoNumber })}
                />
              </Field>

              <Field
                label="Purchase Order Date"
                htmlFor="purchase-order-date"
                error={errors.poDate?.message}
                required
              >
                <Controller
                  control={control}
                  name="poDate"
                  rules={{
                    validate: (value) => {
                      if (isBlank(value)) {
                        return 'Select the purchase order date'
                      }
                      return parseIsoDate(value) !== undefined || 'Enter a valid date'
                    }
                  }}
                  render={({ field, fieldState }) => (
                    <DatePicker
                      id="purchase-order-date"
                      value={field.value}
                      onChange={field.onChange}
                      invalid={Boolean(fieldState.error)}
                      aria-describedby={fieldState.error ? 'purchase-order-date-error' : undefined}
                    />
                  )}
                />
              </Field>
            </div>
          </FormSection>

          <FormSection title="Order Details" description="Company, box model and quantity">
            <div className="grid gap-4 sm:grid-cols-3">
              <Field
                label="Company"
                htmlFor="purchase-order-company"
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
                      id="purchase-order-company"
                      aria-invalid={fieldState.error ? true : undefined}
                      aria-describedby={
                        fieldState.error ? 'purchase-order-company-error' : undefined
                      }
                      aria-required="true"
                      onChange={(event) => {
                        field.onChange(event)
                        setValue('modelId', '', { shouldDirty: true, shouldValidate: false })
                        clearErrors('modelId')
                      }}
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
                label="Box Model"
                htmlFor="purchase-order-model"
                error={errors.modelId?.message}
                required
              >
                <Controller
                  control={control}
                  name="modelId"
                  rules={{
                    validate: (value, formValues) => {
                      if (isBlank(value)) {
                        return 'Select a box model'
                      }
                      const selectedModel = models.find((model) => model.id === value.trim())
                      return (
                        (selectedModel !== undefined &&
                          selectedModel.companyId === formValues.companyId.trim()) ||
                        'Select a box model for this company'
                      )
                    }
                  }}
                  render={({ field, fieldState }) => (
                    <Select
                      {...field}
                      id="purchase-order-model"
                      disabled={!companyId}
                      aria-invalid={fieldState.error ? true : undefined}
                      aria-describedby={fieldState.error ? 'purchase-order-model-error' : undefined}
                      aria-required="true"
                    >
                      <option value="">
                        {companyId ? 'Select box model...' : 'Select company first'}
                      </option>
                      {availableModels.map((model) => (
                        <option key={model.id} value={model.id}>
                          {model.label}
                        </option>
                      ))}
                    </Select>
                  )}
                />
              </Field>

              <Field
                label="Box Order"
                htmlFor="box-order"
                hint="boxes"
                error={errors.boxOrder?.message}
                required
              >
                <Input
                  id="box-order"
                  inputMode="numeric"
                  placeholder="Enter quantity"
                  aria-invalid={errors.boxOrder ? true : undefined}
                  aria-describedby={errors.boxOrder ? 'box-order-error' : undefined}
                  aria-required="true"
                  {...register('boxOrder', { validate: validateBoxOrder })}
                />
              </Field>
            </div>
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

export { PurchaseOrderForm }
