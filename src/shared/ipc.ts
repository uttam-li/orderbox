import type { CreateNoteInput, Note } from './notes'

/**
 * Every IPC channel name lives here so Main, Preload and Renderer cannot drift.
 */
export const IPC = {
  notes: {
    list: 'notes:list',
    create: 'notes:create'
  }
} as const

export interface NotesApi {
  list: () => Promise<Note[]>
  create: (input: CreateNoteInput) => Promise<Note>
}

export interface Api {
  notes: NotesApi
}
