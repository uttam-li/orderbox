import { useState, type ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { ArrowLeft } from 'lucide-react'
import { useNavigate, useParams } from 'react-router'
import type { CompanyField, CreateCompanyInput, UpdateCompanyInput } from '@shared/company'
import { Button } from '@renderer/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@renderer/components/ui/card'
import { getCompanyRequestError } from './company-api'
import { CompanyForm } from './company-form'
import {
  companyToFormValues,
  formValuesToOpeningBalance,
  type CompanyFormValues
} from './company-form-values'
import { companyKeys, useCompany, useCreateCompany, useUpdateCompany } from './company-queries'
import { parseCompanyIdParam } from './company-route'

export type CompanyFormPageProps = { mode: 'create' } | { mode: 'edit' }

/** Route container for both new and edit company forms. */
function CompanyFormPage({ mode }: CompanyFormPageProps) {
  const params = useParams()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const id = mode === 'edit' ? parseCompanyIdParam(params['companyId']) : null
  const companyQuery = useCompany(id ?? 0, mode === 'edit' && id !== null)
  const createCompany = useCreateCompany()
  const updateCompany = useUpdateCompany()
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<CompanyField, string>>>({})
  const [formError, setFormError] = useState<string | null>(null)

  const backToList = (): void => void navigate('/company')
  const backToCompany = (): void => {
    if (id !== null) {
      void navigate(`/company/${id}`)
    } else {
      backToList()
    }
  }

  const submit = async (values: CompanyFormValues): Promise<void> => {
    setFieldErrors({})
    setFormError(null)

    const opening = formValuesToOpeningBalance(values)
    if (!opening.ok) {
      setFieldErrors({ openingBalance: opening.message })
      return
    }

    try {
      if (mode === 'create') {
        const input: CreateCompanyInput = { name: values.name, openingBalance: opening.value }
        const saved = await createCompany.mutateAsync(input)
        void navigate(`/company/${saved.id}`, {
          replace: true,
          state: { notice: 'Company added.' }
        })
      } else {
        if (id === null) {
          setFormError('The company address is not valid.')
          return
        }
        const input: UpdateCompanyInput = {
          id,
          name: values.name,
          openingBalance: opening.value
        }
        const saved = await updateCompany.mutateAsync(input)
        void navigate(`/company/${saved.id}`, {
          replace: true,
          state: { notice: 'Company saved.' }
        })
      }
    } catch (error) {
      const requestError = getCompanyRequestError(error)
      if (requestError.fieldErrors) {
        setFieldErrors(requestError.fieldErrors)
        setFormError(null)
      } else {
        setFieldErrors({})
        setFormError(requestError.message)
      }
      if (requestError.code === 'OPENING_BALANCE_LOCKED' && id !== null) {
        void queryClient.invalidateQueries({ queryKey: companyKeys.detail(id) })
      }
    }
  }

  const cancel = mode === 'create' ? backToList : backToCompany

  let body: ReactNode
  if (mode === 'create') {
    body = (
      <CompanyForm
        onSubmit={submit}
        submitLabel="Save company"
        fieldErrors={fieldErrors}
        formError={formError}
        onCancel={() => backToList()}
      />
    )
  } else if (id === null) {
    body = (
      <Card>
        <CardHeader>
          <CardTitle>Company not found</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-[13px] text-muted-foreground">The company address is not valid.</p>
        </CardContent>
      </Card>
    )
  } else if (companyQuery.isPending) {
    body = (
      <div role="status" className="flex flex-col gap-3">
        <span className="sr-only">Loading company</span>
        <div className="h-12 animate-pulse rounded-md bg-secondary/70" />
        <div className="h-72 animate-pulse rounded-md bg-secondary/50" />
      </div>
    )
  } else if (companyQuery.isError) {
    const error = getCompanyRequestError(companyQuery.error)
    body = (
      <Card>
        <CardHeader>
          <CardTitle>
            {error.code === 'NOT_FOUND' ? 'Company not found' : 'Company could not be loaded'}
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col items-start gap-3">
          <p className="text-[13px] text-muted-foreground">{error.message}</p>
          {error.code !== 'NOT_FOUND' && (
            <Button type="button" variant="outline" onClick={() => void companyQuery.refetch()}>
              Try again
            </Button>
          )}
        </CardContent>
      </Card>
    )
  } else {
    const company = companyQuery.data
    body = (
      <CompanyForm
        key={`${company.id}-${company.updatedAt}-${String(company.capabilities.canEditOpeningBalance)}`}
        defaultValues={companyToFormValues(company)}
        onSubmit={submit}
        submitLabel="Save changes"
        fieldErrors={fieldErrors}
        formError={formError}
        openingBalanceLocked={!company.capabilities.canEditOpeningBalance}
        onCancel={cancel}
      />
    )
  }

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-5 px-4 py-5 md:px-8">
      <div>
        <Button type="button" variant="ghost" size="sm" onClick={cancel}>
          <ArrowLeft aria-hidden="true" />
          {mode === 'create' ? 'Companies' : 'Company details'}
        </Button>
      </div>
      <div className="flex flex-col gap-1">
        <h1 className="text-xl font-semibold tracking-tight">
          {mode === 'create' ? 'Add company' : 'Edit company'}
        </h1>
        <p className="text-sm text-muted-foreground">
          {mode === 'create'
            ? 'Company details and an optional opening balance.'
            : 'Update the company name and, while allowed, its opening balance.'}
        </p>
      </div>
      {body}
    </div>
  )
}

export { CompanyFormPage }
