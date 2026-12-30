import { ipcMain } from 'electron'
import { IPC } from '@shared/ipc'
import type { ApiResult } from '@shared/settings'
import type { SettingsModule } from '../modules/settings/settings-module'
import { createSettingsHandlers } from './settings-handlers'
import { isTrustedIpcSender } from './trusted-sender'

const REJECTED: ApiResult<never> = {
  ok: false,
  error: { code: 'INTERNAL', message: 'The request was rejected.' }
}

/** Wires the settings module to sender-checked, explicitly named IPC channels. */
export function registerSettingsIpc(settings: SettingsModule): void {
  const handlers = createSettingsHandlers(settings)

  ipcMain.handle(IPC.settings.get, (event, ...args: unknown[]) => {
    if (!isTrustedIpcSender(event) || args.length !== 0) {
      return REJECTED
    }
    return handlers.get()
  })

  ipcMain.handle(IPC.settings.update, (event, ...args: unknown[]) => {
    if (!isTrustedIpcSender(event) || args.length !== 1) {
      return REJECTED
    }
    return handlers.update(args[0])
  })
}
