import { ipcMain } from 'electron'
import type { ApiResult } from '@shared/credit'
import { IPC } from '@shared/ipc'
import type { AppDatabase } from '../db/database'
import { createCreditModule } from '../modules/credit/credit-module'
import { createCreditHandlers } from './credit-handlers'
import { isTrustedIpcSender } from './trusted-sender'

const REJECTED: ApiResult<never> = {
  ok: false,
  error: { code: 'INTERNAL', message: 'The request was rejected.' }
}

/** Wires the credit module to explicitly named, sender-checked IPC channels. */
export function registerCreditIpc(db: AppDatabase): void {
  const handlers = createCreditHandlers(createCreditModule(db))

  const handle = (channel: string, run: (input: unknown) => ApiResult<unknown>): void => {
    ipcMain.handle(channel, (event, ...args: unknown[]) => {
      if (!isTrustedIpcSender(event) || args.length !== 1) {
        return REJECTED
      }
      return run(args[0])
    })
  }

  handle(IPC.credits.list, handlers.list)
  handle(IPC.credits.get, handlers.get)
  handle(IPC.credits.create, handlers.create)
  handle(IPC.credits.update, handlers.update)
  handle(IPC.credits.delete, handlers.delete)
}
