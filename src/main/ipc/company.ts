import { ipcMain } from 'electron'
import type { ApiResult } from '@shared/company'
import { IPC } from '@shared/ipc'
import type { AppDatabase } from '../db/database'
import { createCompanyModule } from '../modules/company/company-module'
import { createCompanyHandlers } from './company-handlers'
import { isTrustedIpcSender } from './trusted-sender'

const REJECTED: ApiResult<never> = {
  ok: false,
  error: { code: 'INTERNAL', message: 'The request was rejected.' }
}

/** Wires the company module to explicitly named, sender-checked IPC channels. */
export function registerCompanyIpc(db: AppDatabase): void {
  const handlers = createCompanyHandlers(createCompanyModule(db))

  const handle = (channel: string, run: (input: unknown) => ApiResult<unknown>): void => {
    ipcMain.handle(channel, (event, ...args: unknown[]) => {
      if (!isTrustedIpcSender(event) || args.length !== 1) {
        return REJECTED
      }
      return run(args[0])
    })
  }

  const handleNoInput = (channel: string, run: () => ApiResult<unknown>): void => {
    ipcMain.handle(channel, (event, ...args: unknown[]) => {
      if (!isTrustedIpcSender(event) || args.length !== 0) {
        return REJECTED
      }
      return run()
    })
  }

  handle(IPC.companies.list, handlers.list)
  handleNoInput(IPC.companies.options, handlers.options)
  handle(IPC.companies.get, handlers.get)
  handle(IPC.companies.create, handlers.create)
  handle(IPC.companies.update, handlers.update)
  handle(IPC.companies.delete, handlers.delete)
}
