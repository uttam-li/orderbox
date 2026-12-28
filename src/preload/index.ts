import { contextBridge, ipcRenderer } from 'electron'
import { IPC, type Api } from '@shared/ipc'

const api: Api = {
  companies: {
    list: (query) => ipcRenderer.invoke(IPC.companies.list, query),
    options: () => ipcRenderer.invoke(IPC.companies.options),
    get: (id) => ipcRenderer.invoke(IPC.companies.get, id),
    create: (input) => ipcRenderer.invoke(IPC.companies.create, input),
    update: (input) => ipcRenderer.invoke(IPC.companies.update, input),
    delete: (id) => ipcRenderer.invoke(IPC.companies.delete, id)
  },
  boxModels: {
    list: (query) => ipcRenderer.invoke(IPC.boxModels.list, query),
    get: (id) => ipcRenderer.invoke(IPC.boxModels.get, id),
    create: (input) => ipcRenderer.invoke(IPC.boxModels.create, input),
    update: (input) => ipcRenderer.invoke(IPC.boxModels.update, input),
    delete: (id) => ipcRenderer.invoke(IPC.boxModels.delete, id)
  }
}

contextBridge.exposeInMainWorld('api', api)
