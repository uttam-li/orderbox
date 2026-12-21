import { contextBridge } from 'electron'
import type { Api } from '@shared/ipc'

// No business features expose an API yet; preload stays an empty typed bridge
// until the first feature is added (see src/shared/ipc.ts).
const api: Api = {}

contextBridge.exposeInMainWorld('api', api)
