import { contextBridge, ipcRenderer } from 'electron'
import { IPC, type Api } from '@shared/ipc'
import { readInitialThemeArgument } from '@shared/settings'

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
    options: () => ipcRenderer.invoke(IPC.boxModels.options),
    get: (id) => ipcRenderer.invoke(IPC.boxModels.get, id),
    create: (input) => ipcRenderer.invoke(IPC.boxModels.create, input),
    update: (input) => ipcRenderer.invoke(IPC.boxModels.update, input),
    delete: (id) => ipcRenderer.invoke(IPC.boxModels.delete, id)
  },
  purchaseOrders: {
    list: (query) => ipcRenderer.invoke(IPC.purchaseOrders.list, query),
    get: (id) => ipcRenderer.invoke(IPC.purchaseOrders.get, id),
    create: (input) => ipcRenderer.invoke(IPC.purchaseOrders.create, input),
    update: (input) => ipcRenderer.invoke(IPC.purchaseOrders.update, input),
    delete: (id) => ipcRenderer.invoke(IPC.purchaseOrders.delete, id)
  },
  challans: {
    list: (query) => ipcRenderer.invoke(IPC.challans.list, query),
    get: (id) => ipcRenderer.invoke(IPC.challans.get, id),
    create: (input) => ipcRenderer.invoke(IPC.challans.create, input),
    update: (input) => ipcRenderer.invoke(IPC.challans.update, input),
    delete: (id) => ipcRenderer.invoke(IPC.challans.delete, id)
  },
  credits: {
    list: (query) => ipcRenderer.invoke(IPC.credits.list, query),
    get: (id) => ipcRenderer.invoke(IPC.credits.get, id),
    create: (input) => ipcRenderer.invoke(IPC.credits.create, input),
    update: (input) => ipcRenderer.invoke(IPC.credits.update, input),
    delete: (id) => ipcRenderer.invoke(IPC.credits.delete, id)
  },
  settings: {
    initialTheme: readInitialThemeArgument(process.argv),
    get: () => ipcRenderer.invoke(IPC.settings.get),
    update: (input) => ipcRenderer.invoke(IPC.settings.update, input)
  }
}

contextBridge.exposeInMainWorld('api', api)
