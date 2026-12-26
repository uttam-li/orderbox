import type { CompanyDetail, OpeningBalanceDto } from '@shared/company'
import { paiseToRupees, parseRupeesToPaise } from '@shared/money'

export type CompanyFormValues = {
  name: string
  openingBalance: string
  direction: 'owed' | 'advance'
  openingDate: string
}

export const EMPTY_COMPANY_FORM_VALUES: CompanyFormValues = {
  name: '',
  openingBalance: '',
  direction: 'owed',
  openingDate: ''
}

export function companyToFormValues(company: CompanyDetail): CompanyFormValues {
  const opening = company.openingBalance
  return {
    name: company.name,
    openingBalance: opening ? paiseToRupees(opening.amountPaise) : '',
    direction: opening?.direction ?? 'owed',
    openingDate: opening?.openingDate ?? ''
  }
}

export type OpeningBalanceEdit =
  { ok: true; value: OpeningBalanceDto | null } | { ok: false; message: string }

/** Turns the rupee text from the form into the paise contract, never via a float. */
export function formValuesToOpeningBalance(values: CompanyFormValues): OpeningBalanceEdit {
  const typed = values.openingBalance.trim()
  if (typed === '') {
    return { ok: true, value: null }
  }

  const amountPaise = parseRupeesToPaise(typed)
  if (!amountPaise) {
    return { ok: false, message: 'Enter an amount like 1250 or 1250.50 within the allowed limit.' }
  }

  return {
    ok: true,
    value: {
      amountPaise,
      direction: values.direction,
      openingDate: values.openingDate === '' ? null : values.openingDate
    }
  }
}
