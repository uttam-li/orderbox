import { ipcMain } from 'electron'
import { IPC } from '@shared/ipc'
import type { CreateNoteInput } from '@shared/notes'
import type { NotesRepository } from '../modules/notes/notes.repository'

/**
 * IPC payloads arrive from the renderer, so they are untrusted `unknown` values.
 */
function parseCreateNoteInput(value: unknown): CreateNoteInput {
  if (typeof value !== 'object' || value === null) {
    throw new Error('Note input must be an object')
  }

  const { title, body } = value as Record<string, unknown>
  if (typeof title !== 'string' || title.trim().length === 0) {
    throw new Error('Note title is required')
  }
  if (body !== undefined && typeof body !== 'string') {
    throw new Error('Note body must be a string')
  }

  return body === undefined ? { title: title.trim() } : { title: title.trim(), body }
}

export function registerNotesIpc(notes: NotesRepository): void {
  ipcMain.handle(IPC.notes.list, () => notes.list())
  ipcMain.handle(IPC.notes.create, (_event, input: unknown) =>
    notes.create(parseCreateNoteInput(input))
  )
}
