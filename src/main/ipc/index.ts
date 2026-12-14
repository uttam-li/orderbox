import type { NotesRepository } from '../modules/notes/notes.repository'
import { registerNotesIpc } from './notes'

export interface IpcDependencies {
  notes: NotesRepository
}

export function registerIpc(dependencies: IpcDependencies): void {
  registerNotesIpc(dependencies.notes)
}
