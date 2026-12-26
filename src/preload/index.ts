import { contextBridge, ipcRenderer } from 'electron'
import { IPC, type Api } from '@shared/ipc'

const api: Api = {
  companies: {
    list: (query) => ipcRenderer.invoke(IPC.companies.list, query),
    get: (id) => ipcRenderer.invoke(IPC.companies.get, id),
    create: (input) => ipcRenderer.invoke(IPC.companies.create, input),
    update: (input) => ipcRenderer.invoke(IPC.companies.update, input),
    delete: (id) => ipcRenderer.invoke(IPC.companies.delete, id)
  }
}

contextBridge.exposeInMainWorld('api', api)
