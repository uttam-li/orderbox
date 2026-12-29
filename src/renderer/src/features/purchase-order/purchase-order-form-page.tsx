import { useState, type ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { ArrowLeft } from 'lucide-react'
import { useNavigate, useParams } from 'react-router'
import type { BoxModelOption } from '@shared/box-model'
import type { CompanyOption } from '@shared/company'
import type {
  CreatePurchaseOrderInput,
  PurchaseOrderField,
  UpdatePurchaseOrderInput
} from '@shared/purchase-order'
import { Button } from '@renderer/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@renderer/components/ui/card'
import { getBoxModelRequestError } from '../box-model/box-model-api'
import { boxModelKeys, useBoxModelOptions } from '../box-model/box-model-queries'
import { getCompanyRequestError } from '../company/company-api'
import { companyKeys, useCompanyOptions } from '../company/company-queries'
import { getPurchaseOrderRequestError } from './purchase-order-api'
import { PurchaseOrderForm } from './purchase-order-form'
import {
  formValuesToPurchaseOrderInput,
  purchaseOrderToFormValues,
  type PurchaseOrderFormValues
} from './purchase-order-form-values'
import {
  purchaseOrderKeys,
  useCreatePurchaseOrder,
  usePurchaseOrder,
  useUpdatePurchaseOrder
} from './purchase-order-queries'
import { parsePurchaseOrderIdParam } from './purchase-order-route'

export type PurchaseOrderFormPageProps = { mode: 'create' } | { mode: 'edit' }

function LoadingBlock({ label }: { label: string }) {
  return (
    <div role="status" className="flex flex-col gap-3">
      <span className="sr-only">{label}</span>
      <div className="h-12 animate-pulse rounded-md bg-secondary/70" />
      <div className="h-72 animate-pulse rounded-md bg-secondary/50" />
    </div>
  )
}

type LoadErrorCardProps = {
  title: string
  message: string
  onRetry?: (() => void) | undefined
}

function LoadErrorCard({ title, message, onRetry }: LoadErrorCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col items-start gap-3">
        <p className="text-[13px] text-muted-foreground">{message}</p>
        {onRetry && (
          <Button type="button" variant="outline" onClick={onRetry}>
            Try again
          </Button>
        )}
      </CardContent>
    </Card>
  )
}

/**
 * Route container for both new and edit purchase order forms. Form fields stay
 * owned by PurchaseOrderForm; this page loads options and detail, persists the
 * typed input and maps Main field errors back onto the form.
 */
function PurchaseOrderFormPage({ mode }: PurchaseOrderFormPageProps) {
  const params = useParams()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const id = mode === 'edit' ? parsePurchaseOrderIdParam(params['purchaseOrderId']) : null
  const purchaseOrderQuery = usePurchaseOrder(id ?? 0, mode === 'edit' && id !== null)
  const companiesQuery = useCompanyOptions()
  const modelsQuery = useBoxModelOptions()
  const createPurchaseOrder = useCreatePurchaseOrder()
  const updatePurchaseOrder = useUpdatePurchaseOrder()
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<PurchaseOrderField, string>>>({})
  const [formError, setFormError] = useState<string | null>(null)

  const backToList = (): void => void navigate('/purchase-order')
  const backToPurchaseOrder = (): void => {
    if (id !== null) {
      void navigate(`/purchase-order/${id}`)
    } else {
      backToList()
    }
  }

  const submit = async (values: PurchaseOrderFormValues): Promise<void> => {
    setFieldErrors({})
    setFormError(null)

    const parsed = formValuesToPurchaseOrderInput(values)
    if (!parsed.ok) {
      setFieldErrors(parsed.fieldErrors)
      return
    }

    try {
      if (mode === 'create') {
        const input: CreatePurchaseOrderInput = parsed.value
        const saved = await createPurchaseOrder.mutateAsync(input)
        void navigate(`/purchase-order/${saved.id}`, {
          replace: true,
          state: { notice: 'Purchase order added.' }
        })
      } else {
        if (id === null) {
          setFormError('The purchase order address is not valid.')
          return
        }
        const input: UpdatePurchaseOrderInput = { id, ...parsed.value }
        const saved = await updatePurchaseOrder.mutateAsync(input)
        void navigate(`/purchase-order/${saved.id}`, {
          replace: true,
          state: { notice: 'Purchase order saved.' }
        })
      }
    } catch (error) {
      const requestError = getPurchaseOrderRequestError(error)
      if (requestError.fieldErrors) {
        setFieldErrors(requestError.fieldErrors)
        setFormError(null)
      } else {
        setFieldErrors({})
        setFormError(requestError.message)
      }
      if (requestError.code === 'COMPANY_NOT_FOUND') {
        void queryClient.invalidateQueries({ queryKey: companyKeys.options() })
      }
      if (requestError.code === 'MODEL_NOT_FOUND') {
        void queryClient.invalidateQueries({ queryKey: boxModelKeys.options() })
      }
      if (requestError.code === 'NOT_FOUND' && mode === 'edit' && id !== null) {
        void queryClient.invalidateQueries({ queryKey: purchaseOrderKeys.detail(id) })
      }
    }
  }

  const cancel = mode === 'create' ? backToList : backToPurchaseOrder
  const editOrder = mode === 'edit' && purchaseOrderQuery.data ? purchaseOrderQuery.data : undefined

  let companies: CompanyOption[] = companiesQuery.data ?? []
  if (editOrder && !companies.some((company) => company.id === editOrder.companyId)) {
    companies = [...companies, { id: editOrder.companyId, name: editOrder.companyName }]
  }

  let models: BoxModelOption[] = modelsQuery.data ?? []
  if (editOrder && !models.some((model) => model.id === editOrder.modelId)) {
    models = [
      ...models,
      {
        id: editOrder.modelId,
        companyId: editOrder.companyId,
        modelName: editOrder.modelName
      }
    ]
  }

  let body: ReactNode
  if (mode === 'create') {
    if (companiesQuery.isPending || modelsQuery.isPending) {
      body = <LoadingBlock label="Loading purchase order form" />
    } else if (companiesQuery.isError) {
      body = (
        <LoadErrorCard
          title="Companies could not be loaded"
          message={getCompanyRequestError(companiesQuery.error).message}
          onRetry={() => void companiesQuery.refetch()}
        />
      )
    } else if (modelsQuery.isError) {
      body = (
        <LoadErrorCard
          title="Box models could not be loaded"
          message={getBoxModelRequestError(modelsQuery.error).message}
          onRetry={() => void modelsQuery.refetch()}
        />
      )
    } else {
      body = (
        <PurchaseOrderForm
          companies={companies}
          models={models}
          onSubmit={submit}
          submitLabel="Save purchase order"
          fieldErrors={fieldErrors}
          formError={formError}
          onCancel={() => backToList()}
        />
      )
    }
  } else if (id === null) {
    body = (
      <LoadErrorCard
        title="Purchase order not found"
        message="The purchase order address is not valid."
      />
    )
  } else if (purchaseOrderQuery.isPending || companiesQuery.isPending || modelsQuery.isPending) {
    body = <LoadingBlock label="Loading purchase order" />
  } else if (purchaseOrderQuery.isError) {
    const error = getPurchaseOrderRequestError(purchaseOrderQuery.error)
    const notFound = error.code === 'NOT_FOUND'
    body = (
      <LoadErrorCard
        title={notFound ? 'Purchase order not found' : 'Purchase order could not be loaded'}
        message={error.message}
        onRetry={notFound ? undefined : () => void purchaseOrderQuery.refetch()}
      />
    )
  } else {
    const purchaseOrder = purchaseOrderQuery.data
    body = (
      <PurchaseOrderForm
        key={purchaseOrder.id}
        companies={companies}
        models={models}
        defaultValues={purchaseOrderToFormValues(purchaseOrder)}
        onSubmit={submit}
        submitLabel="Save changes"
        fieldErrors={fieldErrors}
        formError={formError}
        onCancel={cancel}
      />
    )
  }

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-5 px-4 py-5 md:px-8">
      <div>
        <Button type="button" variant="ghost" size="sm" onClick={cancel}>
          <ArrowLeft aria-hidden="true" />
          {mode === 'create' ? 'Purchase Orders' : 'Purchase order details'}
        </Button>
      </div>
      <div className="flex flex-col gap-1">
        <h1 className="text-xl font-semibold tracking-tight">
          {mode === 'create' ? 'Add purchase order' : 'Edit purchase order'}
        </h1>
        <p className="text-sm text-muted-foreground">
          {mode === 'create'
            ? 'Record a company order for a box model and its quantity.'
            : 'Update the purchase order details. Existing specification snapshots are preserved.'}
        </p>
      </div>
      {body}
    </div>
  )
}

export { PurchaseOrderFormPage }
