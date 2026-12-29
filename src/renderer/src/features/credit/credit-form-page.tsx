import { useState, type ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { ArrowLeft } from 'lucide-react'
import { useNavigate, useParams } from 'react-router'
import type { CreditField, CreateCreditInput, UpdateCreditInput } from '@shared/credit'
import type { CompanyOption } from '@shared/company'
import { Button } from '@renderer/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@renderer/components/ui/card'
import { getCompanyRequestError } from '../company/company-api'
import { companyKeys, useCompanyOptions } from '../company/company-queries'
import { getCreditRequestError } from './credit-api'
import { CreditForm } from './credit-form'
import {
  creditToFormValues,
  formValuesToCreditInput,
  type CreditFormValues
} from './credit-form-values'
import { creditKeys, useCreateCredit, useCredit, useUpdateCredit } from './credit-queries'
import { parseCreditIdParam } from './credit-route'

export type CreditFormPageProps = { mode: 'create' } | { mode: 'edit' }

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
 * Route container for both new and edit credit forms. Form fields stay owned
 * by CreditForm; this page loads company options and detail, persists the
 * typed input and maps Main field errors back onto the form.
 */
function CreditFormPage({ mode }: CreditFormPageProps) {
  const params = useParams()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const id = mode === 'edit' ? parseCreditIdParam(params['creditId']) : null
  const creditQuery = useCredit(id ?? 0, mode === 'edit' && id !== null)
  const companiesQuery = useCompanyOptions()
  const createCredit = useCreateCredit()
  const updateCredit = useUpdateCredit()
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<CreditField, string>>>({})
  const [formError, setFormError] = useState<string | null>(null)

  const backToList = (): void => void navigate('/credit')
  const backToCredit = (): void => {
    if (id !== null) {
      void navigate(`/credit/${id}`)
    } else {
      backToList()
    }
  }

  const submit = async (values: CreditFormValues): Promise<void> => {
    setFieldErrors({})
    setFormError(null)

    const parsed = formValuesToCreditInput(values)
    if (!parsed.ok) {
      setFieldErrors(parsed.fieldErrors)
      return
    }

    try {
      if (mode === 'create') {
        const input: CreateCreditInput = parsed.value
        const saved = await createCredit.mutateAsync(input)
        void navigate(`/credit/${saved.id}`, {
          replace: true,
          state: { notice: 'Credit added.' }
        })
      } else {
        if (id === null) {
          setFormError('The credit address is not valid.')
          return
        }
        const input: UpdateCreditInput = { id, ...parsed.value }
        const saved = await updateCredit.mutateAsync(input)
        void navigate(`/credit/${saved.id}`, {
          replace: true,
          state: { notice: 'Credit saved.' }
        })
      }
    } catch (error) {
      const requestError = getCreditRequestError(error)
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
        void queryClient.invalidateQueries({ queryKey: creditKeys.detail(id) })
      }
    }
  }

  const cancel = mode === 'create' ? backToList : backToCredit
  const editCredit = mode === 'edit' && creditQuery.data ? creditQuery.data : undefined

  let companies: CompanyOption[] = companiesQuery.data ?? []
  if (editCredit && !companies.some((company) => company.id === editCredit.companyId)) {
    companies = [...companies, { id: editCredit.companyId, name: editCredit.companyName }]
  }

  let body: ReactNode
  if (mode === 'create') {
    if (companiesQuery.isPending) {
      body = <LoadingBlock label="Loading credit form" />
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
        <CreditForm
          companies={companies}
          onSubmit={submit}
          submitLabel="Save credit"
          fieldErrors={fieldErrors}
          formError={formError}
          onCancel={backToList}
        />
      )
    }
  } else if (id === null) {
    body = <LoadErrorCard title="Credit not found" message="The credit address is not valid." />
  } else if (creditQuery.isPending || companiesQuery.isPending) {
    body = <LoadingBlock label="Loading credit" />
  } else if (creditQuery.isError) {
    const error = getCreditRequestError(creditQuery.error)
    const notFound = error.code === 'NOT_FOUND'
    body = (
      <LoadErrorCard
        title={notFound ? 'Credit not found' : 'Credit could not be loaded'}
        message={error.message}
        onRetry={notFound ? undefined : () => void creditQuery.refetch()}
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
    const credit = creditQuery.data
    body = (
      <CreditForm
        key={credit.id}
        companies={companies}
        defaultValues={creditToFormValues(credit)}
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
          {mode === 'create' ? 'Credits' : 'Credit details'}
        </Button>
      </div>
      <div className="flex flex-col gap-1">
        <h1 className="text-xl font-semibold tracking-tight">
          {mode === 'create' ? 'Add credit' : 'Edit credit'}
        </h1>
        <p className="text-sm text-muted-foreground">
          {mode === 'create'
            ? 'Record a payment received from a company.'
            : 'Update the payment details recorded for this company.'}
        </p>
      </div>
      {body}
    </div>
  )
}

export { CreditFormPage }
