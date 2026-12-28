import { createHashRouter, Navigate } from 'react-router'
import { ShellLayout } from './components/layout/shell-layout'
import { BoxModelDetailPage } from './features/box-model/box-model-detail-page'
import { BoxModelFormPage } from './features/box-model/box-model-form-page'
import { BoxModelListPage } from './features/box-model/box-model-list-page'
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
      { path: 'box-model', element: <BoxModelListPage /> },
      { path: 'box-model/new', element: <BoxModelFormPage mode="create" /> },
      { path: 'box-model/:boxModelId', element: <BoxModelDetailPage /> },
      { path: 'box-model/:boxModelId/edit', element: <BoxModelFormPage mode="edit" /> },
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
