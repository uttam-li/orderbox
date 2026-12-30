import { ipcMain } from 'electron'
import type { ApiResult } from '@shared/challan'
import { IPC } from '@shared/ipc'
import type { AppDatabase } from '../db/database'
import { createChallanModule } from '../modules/challan/challan-module'
import { createChallanHandlers } from './challan-handlers'
import { isTrustedIpcSender } from './trusted-sender'

const REJECTED: ApiResult<never> = {
  ok: false,
  error: { code: 'INTERNAL', message: 'The request was rejected.' }
}

/** Wires the challan module to explicitly named, sender-checked IPC channels. */
export function registerChallanIpc(db: AppDatabase): void {
  const handlers = createChallanHandlers(createChallanModule(db))

  const handle = (channel: string, run: (input: unknown) => ApiResult<unknown>): void => {
    ipcMain.handle(channel, (event, ...args: unknown[]) => {
      if (!isTrustedIpcSender(event) || args.length !== 1) {
        return REJECTED
      }
      return run(args[0])
    })
  }

  handle(IPC.challans.list, handlers.list)
  handle(IPC.challans.get, handlers.get)
  handle(IPC.challans.create, handlers.create)
  handle(IPC.challans.update, handlers.update)
  handle(IPC.challans.delete, handlers.delete)
}
