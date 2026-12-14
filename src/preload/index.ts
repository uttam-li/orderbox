import { contextBridge, ipcRenderer } from 'electron'
import { IPC, type Api } from '@shared/ipc'
import type { CreateNoteInput, Note } from '@shared/notes'

const api: Api = {
  notes: {
    list: () => ipcRenderer.invoke(IPC.notes.list) as Promise<Note[]>,
    create: (input: CreateNoteInput) => ipcRenderer.invoke(IPC.notes.create, input) as Promise<Note>
  }
}

contextBridge.exposeInMainWorld('api', api)
