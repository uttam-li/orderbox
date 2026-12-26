import type { AppDatabase } from '../db/database'
import { registerCompanyIpc } from './company'

/**
 * Registers every feature's IPC handlers. Each feature validates its own
 * payloads in Main and checks that the caller is the trusted app frame.
 */
export function registerIpc(db: AppDatabase): void {
  registerCompanyIpc(db)
}
