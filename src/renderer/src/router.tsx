import { createHashRouter, Navigate } from 'react-router'
import { ShellLayout } from './components/layout/shell-layout'
import { BoxModelDetailPage } from './features/box-model/box-model-detail-page'
import { BoxModelFormPage } from './features/box-model/box-model-form-page'
import { BoxModelListPage } from './features/box-model/box-model-list-page'
import { ChallanDetailPage } from './features/challan/challan-detail-page'
import { ChallanFormPage } from './features/challan/challan-form-page'
import { ChallanListPage } from './features/challan/challan-list-page'
import { CompanyDetailPage } from './features/company/company-detail-page'
import { CompanyFormPage } from './features/company/company-form-page'
import { CompanyListPage } from './features/company/company-list-page'
import { CreditDetailPage } from './features/credit/credit-detail-page'
import { CreditFormPage } from './features/credit/credit-form-page'
import { CreditListPage } from './features/credit/credit-list-page'
import { DashboardPage } from './features/dashboard/dashboard-page'
import { PurchaseOrderDetailPage } from './features/purchase-order/purchase-order-detail-page'
import { PurchaseOrderFormPage } from './features/purchase-order/purchase-order-form-page'
import { PurchaseOrderListPage } from './features/purchase-order/purchase-order-list-page'
import { SettingsPage } from './features/settings/settings-page'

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
      { path: 'purchase-order', element: <PurchaseOrderListPage /> },
      { path: 'purchase-order/new', element: <PurchaseOrderFormPage mode="create" /> },
      { path: 'purchase-order/:purchaseOrderId', element: <PurchaseOrderDetailPage /> },
      {
        path: 'purchase-order/:purchaseOrderId/edit',
        element: <PurchaseOrderFormPage mode="edit" />
      },
      { path: 'challan', element: <ChallanListPage /> },
      { path: 'challan/new', element: <ChallanFormPage mode="create" /> },
      { path: 'challan/:challanId', element: <ChallanDetailPage /> },
      { path: 'challan/:challanId/edit', element: <ChallanFormPage mode="edit" /> },
      { path: 'credit', element: <CreditListPage /> },
      { path: 'credit/new', element: <CreditFormPage mode="create" /> },
      { path: 'credit/:creditId', element: <CreditDetailPage /> },
      { path: 'credit/:creditId/edit', element: <CreditFormPage mode="edit" /> },
      { path: 'settings', element: <SettingsPage /> }
    ]
  },
  { path: '*', element: <Navigate to="/dashboard" replace /> }
])
