import { useEffect } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import type { BoxModelOption } from '@shared/box-model'
import type { CompanyOption } from '@shared/company'
import { PURCHASE_ORDER_FIELD_MESSAGES, type PurchaseOrderField } from '@shared/purchase-order'
import { Button } from '@renderer/components/ui/button'
import { Card, CardContent } from '@renderer/components/ui/card'
import { DatePicker } from '@renderer/components/ui/date-picker'
import { Field } from '@renderer/components/ui/field'
import { FormSection } from '@renderer/components/ui/form-section'
import { Input } from '@renderer/components/ui/input'
import { Select } from '@renderer/components/ui/select'
import { isBlank } from '@renderer/lib/validation'
import { cn } from '@renderer/lib/utils'
import {
  EMPTY_PURCHASE_ORDER_FORM_VALUES,
  validateBoxOrder,
  validatePurchaseOrderDate,
  validatePurchaseOrderNumber,
  type PurchaseOrderFormValues
} from './purchase-order-form-values'

export type { PurchaseOrderFormValues } from './purchase-order-form-values'

export type PurchaseOrderFormProps = {
  companies: CompanyOption[]
  models: BoxModelOption[]
  defaultValues?: Partial<PurchaseOrderFormValues>
  onSubmit: (values: PurchaseOrderFormValues) => void | Promise<void>
  submitLabel?: string
  className?: string
  fieldErrors?: Partial<Record<PurchaseOrderField, string>>
  formError?: string | null
  onCancel?: () => void
  cancelLabel?: string
}

const PURCHASE_ORDER_FIELDS: PurchaseOrderField[] = [
  'poNumber',
  'poDate',
  'companyId',
  'modelId',
  'boxOrder'
]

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
  className,
  fieldErrors,
  formError,
  onCancel,
  cancelLabel = 'Cancel'
}: PurchaseOrderFormProps) {
  const {
    register,
    handleSubmit,
    control,
    setError,
    setValue,
    clearErrors,
    formState: { errors, isSubmitting }
  } = useForm<PurchaseOrderFormValues>({
    defaultValues: { ...EMPTY_PURCHASE_ORDER_FORM_VALUES, ...defaultValues }
  })

  const companyId = useWatch({ control, name: 'companyId' })
  const availableModels = models.filter((model) => String(model.companyId) === companyId)

  useEffect(() => {
    for (const field of PURCHASE_ORDER_FIELDS) {
      const message = fieldErrors?.[field]
      if (message) {
        setError(field, { type: 'server', message })
      } else {
        clearErrors(field)
      }
    }
  }, [fieldErrors, setError, clearErrors])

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
            title="Purchase Order Details"
            description="Number and date shown on the purchase order"
          >
            <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2">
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
                  {...register('poNumber', { validate: validatePurchaseOrderNumber })}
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
                  rules={{ validate: validatePurchaseOrderDate }}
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
            <div className="grid gap-x-4 gap-y-5 sm:grid-cols-3">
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
                    validate: (value) => !isBlank(value) || PURCHASE_ORDER_FIELD_MESSAGES.companyId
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
                        <option key={company.id} value={String(company.id)}>
                          {company.name}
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
                        return PURCHASE_ORDER_FIELD_MESSAGES.modelId
                      }
                      const selectedModel = models.find(
                        (model) => String(model.id) === value.trim()
                      )
                      return (
                        (selectedModel !== undefined &&
                          String(selectedModel.companyId) === formValues.companyId.trim()) ||
                        PURCHASE_ORDER_FIELD_MESSAGES.modelCompanyMismatch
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
                        <option key={model.id} value={String(model.id)}>
                          {model.modelName}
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

export { PurchaseOrderForm }
