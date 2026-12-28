import { useState, type ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { ArrowLeft } from 'lucide-react'
import { useNavigate, useParams } from 'react-router'
import type { BoxModelField, CreateBoxModelInput, UpdateBoxModelInput } from '@shared/box-model'
import type { CompanyOption } from '@shared/company'
import { Button } from '@renderer/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@renderer/components/ui/card'
import { getCompanyRequestError } from '../company/company-api'
import { companyKeys, useCompanyOptions } from '../company/company-queries'
import { getBoxModelRequestError } from './box-model-api'
import { BoxModelForm } from './box-model-form'
import {
  boxModelToFormValues,
  formValuesToBoxModelSpec,
  parseBoxModelCompanyId,
  type BoxModelFormValues
} from './box-model-form-values'
import {
  boxModelKeys,
  useBoxModel,
  useCreateBoxModel,
  useUpdateBoxModel
} from './box-model-queries'
import { parseBoxModelIdParam } from './box-model-route'

export type BoxModelFormPageProps = { mode: 'create' } | { mode: 'edit' }

/** Route container for both new and edit box model forms. */
function BoxModelFormPage({ mode }: BoxModelFormPageProps) {
  const params = useParams()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const id = mode === 'edit' ? parseBoxModelIdParam(params['boxModelId']) : null
  const modelQuery = useBoxModel(id ?? 0, mode === 'edit' && id !== null)
  const companiesQuery = useCompanyOptions()
  const createBoxModel = useCreateBoxModel()
  const updateBoxModel = useUpdateBoxModel()
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<BoxModelField, string>>>({})
  const [formError, setFormError] = useState<string | null>(null)

  const backToList = (): void => void navigate('/box-model')
  const backToModel = (): void => {
    if (id !== null) {
      void navigate(`/box-model/${id}`)
    } else {
      backToList()
    }
  }

  const submit = async (values: BoxModelFormValues): Promise<void> => {
    setFieldErrors({})
    setFormError(null)

    const parsed = formValuesToBoxModelSpec(values)
    const nextErrors: Partial<Record<BoxModelField, string>> = parsed.ok
      ? {}
      : { ...parsed.fieldErrors }

    let companyId: number | null = null
    if (mode === 'create') {
      companyId = parseBoxModelCompanyId(values.companyId)
      if (companyId === null) {
        nextErrors.companyId = 'Select a company'
      }
    }

    if (Object.keys(nextErrors).length > 0 || !parsed.ok) {
      setFieldErrors(nextErrors)
      return
    }

    try {
      if (mode === 'create') {
        const input: CreateBoxModelInput = {
          companyId: companyId as number,
          ...parsed.value
        }
        const saved = await createBoxModel.mutateAsync(input)
        void navigate(`/box-model/${saved.id}`, {
          replace: true,
          state: { notice: 'Box model added.' }
        })
      } else {
        if (id === null) {
          setFormError('The box model address is not valid.')
          return
        }
        const input: UpdateBoxModelInput = { id, ...parsed.value }
        const saved = await updateBoxModel.mutateAsync(input)
        void navigate(`/box-model/${saved.id}`, {
          replace: true,
          state: { notice: 'Box model saved.' }
        })
      }
    } catch (error) {
      const requestError = getBoxModelRequestError(error)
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
        void queryClient.invalidateQueries({ queryKey: boxModelKeys.detail(id) })
      }
    }
  }

  const cancel = mode === 'create' ? backToList : backToModel

  const editModel = mode === 'edit' && modelQuery.data ? modelQuery.data : undefined
  let companies: CompanyOption[] = companiesQuery.data ?? []
  if (editModel && !companies.some((company) => company.id === editModel.companyId)) {
    companies = [...companies, { id: editModel.companyId, name: editModel.companyName }]
  }

  let body: ReactNode
  if (mode === 'create' && companiesQuery.isPending) {
    body = (
      <div role="status" className="flex flex-col gap-3">
        <span className="sr-only">Loading companies</span>
        <div className="h-12 animate-pulse rounded-md bg-secondary/70" />
        <div className="h-72 animate-pulse rounded-md bg-secondary/50" />
      </div>
    )
  } else if (mode === 'create' && companiesQuery.isError) {
    const error = getCompanyRequestError(companiesQuery.error)
    body = (
      <Card>
        <CardHeader>
          <CardTitle>Companies could not be loaded</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col items-start gap-3">
          <p className="text-[13px] text-muted-foreground">{error.message}</p>
          <Button type="button" variant="outline" onClick={() => void companiesQuery.refetch()}>
            Try again
          </Button>
        </CardContent>
      </Card>
    )
  } else if (mode === 'create') {
    body = (
      <BoxModelForm
        companies={companies}
        onSubmit={submit}
        submitLabel="Save box model"
        fieldErrors={fieldErrors}
        formError={formError}
        onCancel={() => backToList()}
      />
    )
  } else if (id === null) {
    body = (
      <Card>
        <CardHeader>
          <CardTitle>Box model not found</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-[13px] text-muted-foreground">The box model address is not valid.</p>
        </CardContent>
      </Card>
    )
  } else if (modelQuery.isPending) {
    body = (
      <div role="status" className="flex flex-col gap-3">
        <span className="sr-only">Loading box model</span>
        <div className="h-12 animate-pulse rounded-md bg-secondary/70" />
        <div className="h-72 animate-pulse rounded-md bg-secondary/50" />
      </div>
    )
  } else if (modelQuery.isError) {
    const error = getBoxModelRequestError(modelQuery.error)
    body = (
      <Card>
        <CardHeader>
          <CardTitle>
            {error.code === 'NOT_FOUND' ? 'Box model not found' : 'Box model could not be loaded'}
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col items-start gap-3">
          <p className="text-[13px] text-muted-foreground">{error.message}</p>
          {error.code !== 'NOT_FOUND' && (
            <Button type="button" variant="outline" onClick={() => void modelQuery.refetch()}>
              Try again
            </Button>
          )}
        </CardContent>
      </Card>
    )
  } else {
    const model = modelQuery.data
    body = (
      <BoxModelForm
        key={`${model.id}-${model.updatedAt}`}
        companies={companies}
        defaultValues={boxModelToFormValues(model)}
        onSubmit={submit}
        submitLabel="Save changes"
        fieldErrors={fieldErrors}
        formError={formError}
        companyLocked
        onCancel={cancel}
      />
    )
  }

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-5 px-4 py-5 md:px-8">
      <div>
        <Button type="button" variant="ghost" size="sm" onClick={cancel}>
          <ArrowLeft aria-hidden="true" />
          {mode === 'create' ? 'Box Models' : 'Box model details'}
        </Button>
      </div>
      <div className="flex flex-col gap-1">
        <h1 className="text-xl font-semibold tracking-tight">
          {mode === 'create' ? 'Add box model' : 'Edit box model'}
        </h1>
        <p className="text-sm text-muted-foreground">
          {mode === 'create'
            ? 'Box dimensions, paper, pricing and calculation settings for a company.'
            : 'Update the box specification. The company cannot be changed.'}
        </p>
      </div>
      {body}
    </div>
  )
}

export { BoxModelFormPage }
