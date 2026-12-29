import { ipcMain } from 'electron'
import { IPC } from '@shared/ipc'
import type { ApiResult } from '@shared/purchase-order'
import type { AppDatabase } from '../db/database'
import { createPurchaseOrderModule } from '../modules/purchase-order/purchase-order-module'
import { createPurchaseOrderHandlers } from './purchase-order-handlers'
import { isTrustedIpcSender } from './trusted-sender'

const REJECTED: ApiResult<never> = {
  ok: false,
  error: { code: 'INTERNAL', message: 'The request was rejected.' }
}

/** Wires the purchase order module to explicitly named, sender-checked IPC channels. */
export function registerPurchaseOrderIpc(db: AppDatabase): void {
  const handlers = createPurchaseOrderHandlers(createPurchaseOrderModule(db))

  const handle = (channel: string, run: (input: unknown) => ApiResult<unknown>): void => {
    ipcMain.handle(channel, (event, ...args: unknown[]) => {
      if (!isTrustedIpcSender(event) || args.length !== 1) {
        return REJECTED
      }
      return run(args[0])
    })
  }

  handle(IPC.purchaseOrders.list, handlers.list)
  handle(IPC.purchaseOrders.get, handlers.get)
  handle(IPC.purchaseOrders.create, handlers.create)
  handle(IPC.purchaseOrders.update, handlers.update)
  handle(IPC.purchaseOrders.delete, handlers.delete)
}
