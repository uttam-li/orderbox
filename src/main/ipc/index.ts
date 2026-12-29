import type { AppDatabase } from '../db/database'
import type { SettingsModule } from '../modules/settings/settings-module'
import { registerBoxModelIpc } from './box-model'
import { registerChallanIpc } from './challan'
import { registerCompanyIpc } from './company'
import { registerCreditIpc } from './credit'
import { registerPurchaseOrderIpc } from './purchase-order'
import { registerSettingsIpc } from './settings'

export type IpcDependencies = {
  settings: SettingsModule
}

/**
 * Registers every feature's IPC handlers. Each feature validates its own
 * payloads in Main and checks that the caller is the trusted app frame.
 */
export function registerIpc(db: AppDatabase, dependencies: IpcDependencies): void {
  registerCompanyIpc(db)
  registerBoxModelIpc(db)
  registerPurchaseOrderIpc(db)
  registerChallanIpc(db)
  registerCreditIpc(db)
  registerSettingsIpc(dependencies.settings)
}
