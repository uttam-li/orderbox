export interface Note {
  id: number
  title: string
  body: string
  createdAt: string
}

export interface CreateNoteInput {
  title: string
  body?: string
}
