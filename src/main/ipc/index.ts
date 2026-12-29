import type { AppDatabase } from '../db/database'
import { registerBoxModelIpc } from './box-model'
import { registerChallanIpc } from './challan'
import { registerCompanyIpc } from './company'
import { registerCreditIpc } from './credit'
import { registerPurchaseOrderIpc } from './purchase-order'

/**
 * Registers every feature's IPC handlers. Each feature validates its own
 * payloads in Main and checks that the caller is the trusted app frame.
 */
export function registerIpc(db: AppDatabase): void {
  registerCompanyIpc(db)
  registerBoxModelIpc(db)
  registerPurchaseOrderIpc(db)
  registerChallanIpc(db)
  registerCreditIpc(db)
}
