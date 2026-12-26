import { createHashRouter, Navigate } from 'react-router'
import { ShellLayout } from './components/layout/shell-layout'
import { BoxModelPage } from './features/box-model/box-model-page'
import { SAMPLE_COMPANIES } from './features/box-model/sample-companies'
import { ChallanPage } from './features/challan/challan-page'
import { SAMPLE_CHALLAN_COMPANIES } from './features/challan/sample-companies'
import { CompanyDetailPage } from './features/company/company-detail-page'
import { CompanyFormPage } from './features/company/company-form-page'
import { CompanyListPage } from './features/company/company-list-page'
import { CreditPage } from './features/credit/credit-page'
import { SAMPLE_CREDIT_COMPANIES } from './features/credit/sample-companies'
import { DashboardPage } from './features/dashboard/dashboard-page'
import { PurchaseOrderPage } from './features/purchase-order/purchase-order-page'
import {
  SAMPLE_PURCHASE_ORDER_COMPANIES,
  SAMPLE_PURCHASE_ORDER_MODELS
} from './features/purchase-order/sample-order-options'

/**
 * Hash routing, because packaged builds load from file:// where history-API
 * routing breaks on reload. Feature routes are children of the shell layout.
 */
export const router = createHashRouter([
  {
    path: '/',
    element: <ShellLayout />,
    children: [
      { index: true, element: <Navigate to="/dashboard" replace /> },
      { path: 'dashboard', element: <DashboardPage /> },
      { path: 'company', element: <CompanyListPage /> },
      { path: 'company/new', element: <CompanyFormPage mode="create" /> },
      { path: 'company/:companyId', element: <CompanyDetailPage /> },
      { path: 'company/:companyId/edit', element: <CompanyFormPage mode="edit" /> },
      { path: 'box-model', element: <BoxModelPage companies={SAMPLE_COMPANIES} /> },
      {
        path: 'purchase-order',
        element: (
          <PurchaseOrderPage
            companies={SAMPLE_PURCHASE_ORDER_COMPANIES}
            models={SAMPLE_PURCHASE_ORDER_MODELS}
          />
        )
      },
      { path: 'challan', element: <ChallanPage companies={SAMPLE_CHALLAN_COMPANIES} /> },
      { path: 'credit', element: <CreditPage companies={SAMPLE_CREDIT_COMPANIES} /> }
    ]
  },
  { path: '*', element: <Navigate to="/dashboard" replace /> }
])
