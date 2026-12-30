import { ipcMain } from 'electron'
import type { ApiResult } from '@shared/box-model'
import { IPC } from '@shared/ipc'
import type { AppDatabase } from '../db/database'
import { createBoxModelModule } from '../modules/box-model/box-model-module'
import { createBoxModelHandlers } from './box-model-handlers'
import { isTrustedIpcSender } from './trusted-sender'

const REJECTED: ApiResult<never> = {
  ok: false,
  error: { code: 'INTERNAL', message: 'The request was rejected.' }
}

/** Wires the box model module to explicitly named, sender-checked IPC channels. */
export function registerBoxModelIpc(db: AppDatabase): void {
  const handlers = createBoxModelHandlers(createBoxModelModule(db))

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

  handle(IPC.boxModels.list, handlers.list)
  handleNoInput(IPC.boxModels.options, handlers.options)
  handle(IPC.boxModels.get, handlers.get)
  handle(IPC.boxModels.create, handlers.create)
  handle(IPC.boxModels.update, handlers.update)
  handle(IPC.boxModels.delete, handlers.delete)
}
