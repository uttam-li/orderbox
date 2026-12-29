import { useState, type ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { ArrowLeft } from 'lucide-react'
import { useNavigate, useParams } from 'react-router'
import type { ChallanField, CreateChallanInput, UpdateChallanInput } from '@shared/challan'
import type { CompanyOption } from '@shared/company'
import { Button } from '@renderer/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@renderer/components/ui/card'
import { getCompanyRequestError } from '../company/company-api'
import { companyKeys, useCompanyOptions } from '../company/company-queries'
import { getChallanRequestError } from './challan-api'
import { ChallanForm } from './challan-form'
import {
  challanToFormValues,
  formValuesToChallanInput,
  type ChallanFormValues
} from './challan-form-values'
import { challanKeys, useChallan, useCreateChallan, useUpdateChallan } from './challan-queries'
import { parseChallanIdParam } from './challan-route'

export type ChallanFormPageProps = { mode: 'create' } | { mode: 'edit' }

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
 * Route container for both new and edit challan forms. Form fields stay owned
 * by ChallanForm; this page loads company options and detail, persists the
 * typed input and maps Main field errors back onto the form.
 */
function ChallanFormPage({ mode }: ChallanFormPageProps) {
  const params = useParams()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const id = mode === 'edit' ? parseChallanIdParam(params['challanId']) : null
  const challanQuery = useChallan(id ?? 0, mode === 'edit' && id !== null)
  const companiesQuery = useCompanyOptions()
  const createChallan = useCreateChallan()
  const updateChallan = useUpdateChallan()
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<ChallanField, string>>>({})
  const [formError, setFormError] = useState<string | null>(null)

  const backToList = (): void => void navigate('/challan')
  const backToChallan = (): void => {
    if (id !== null) {
      void navigate(`/challan/${id}`)
    } else {
      backToList()
    }
  }

  const submit = async (values: ChallanFormValues): Promise<void> => {
    setFieldErrors({})
    setFormError(null)

    const parsed = formValuesToChallanInput(values)
    if (!parsed.ok) {
      setFieldErrors(parsed.fieldErrors)
      return
    }

    try {
      if (mode === 'create') {
        const input: CreateChallanInput = parsed.value
        const saved = await createChallan.mutateAsync(input)
        void navigate(`/challan/${saved.id}`, {
          replace: true,
          state: { notice: 'Challan added.' }
        })
      } else {
        if (id === null) {
          setFormError('The challan address is not valid.')
          return
        }
        const input: UpdateChallanInput = { id, ...parsed.value }
        const saved = await updateChallan.mutateAsync(input)
        void navigate(`/challan/${saved.id}`, {
          replace: true,
          state: { notice: 'Challan saved.' }
        })
      }
    } catch (error) {
      const requestError = getChallanRequestError(error)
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
      if (requestError.code === 'NOT_FOUND' && mode === 'edit' && id !== null) {
        void queryClient.invalidateQueries({ queryKey: challanKeys.detail(id) })
      }
    }
  }

  const cancel = mode === 'create' ? backToList : backToChallan
  const editChallan = mode === 'edit' && challanQuery.data ? challanQuery.data : undefined

  let companies: CompanyOption[] = companiesQuery.data ?? []
  if (editChallan && !companies.some((company) => company.id === editChallan.companyId)) {
    companies = [...companies, { id: editChallan.companyId, name: editChallan.companyName }]
  }

  let body: ReactNode
  if (mode === 'create') {
    if (companiesQuery.isPending) {
      body = <LoadingBlock label="Loading challan form" />
    } else if (companiesQuery.isError) {
      body = (
        <LoadErrorCard
          title="Companies could not be loaded"
          message={getCompanyRequestError(companiesQuery.error).message}
          onRetry={() => void companiesQuery.refetch()}
        />
      )
    } else {
      body = (
        <ChallanForm
          companies={companies}
          onSubmit={submit}
          submitLabel="Save challan"
          fieldErrors={fieldErrors}
          formError={formError}
          onCancel={() => backToList()}
        />
      )
    }
  } else if (id === null) {
    body = <LoadErrorCard title="Challan not found" message="The challan address is not valid." />
  } else if (challanQuery.isPending || companiesQuery.isPending) {
    body = <LoadingBlock label="Loading challan" />
  } else if (challanQuery.isError) {
    const error = getChallanRequestError(challanQuery.error)
    const notFound = error.code === 'NOT_FOUND'
    body = (
      <LoadErrorCard
        title={notFound ? 'Challan not found' : 'Challan could not be loaded'}
        message={error.message}
        onRetry={notFound ? undefined : () => void challanQuery.refetch()}
      />
    )
  } else if (companiesQuery.isError) {
    body = (
      <LoadErrorCard
        title="Companies could not be loaded"
        message={getCompanyRequestError(companiesQuery.error).message}
        onRetry={() => void companiesQuery.refetch()}
      />
    )
  } else {
    const challan = challanQuery.data
    body = (
      <ChallanForm
        key={challan.id}
        companies={companies}
        defaultValues={challanToFormValues(challan)}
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
          {mode === 'create' ? 'Challans' : 'Challan details'}
        </Button>
      </div>
      <div className="flex flex-col gap-1">
        <h1 className="text-xl font-semibold tracking-tight">
          {mode === 'create' ? 'Add challan' : 'Edit challan'}
        </h1>
        <p className="text-sm text-muted-foreground">
          {mode === 'create'
            ? 'Record a delivery challan for a company dispatch.'
            : 'Update the challan details. Its stock tracking entry is preserved.'}
        </p>
      </div>
      {body}
    </div>
  )
}

export { ChallanFormPage }
