import type { CreateNoteInput, Note } from '@shared/notes'
import type { AppDatabase } from '../../db/database'

interface NoteRow {
  id: number
  title: string
  body: string
  created_at: string
}

function toNote(row: NoteRow): Note {
  return {
    id: row.id,
    title: row.title,
    body: row.body,
    createdAt: row.created_at
  }
}

/**
 * The only place that knows the notes schema. Callers get plain domain objects.
 */
export class NotesRepository {
  constructor(private readonly db: AppDatabase) {}

  list(): Note[] {
    const rows = this.db
      .prepare('SELECT id, title, body, created_at FROM notes ORDER BY id DESC')
      .all() as unknown as NoteRow[]
    return rows.map(toNote)
  }

  create(input: CreateNoteInput): Note {
    const result = this.db
      .prepare('INSERT INTO notes (title, body) VALUES (?, ?)')
      .run(input.title, input.body ?? '')

    const row = this.db
      .prepare('SELECT id, title, body, created_at FROM notes WHERE id = ?')
      .get(Number(result.lastInsertRowid)) as unknown as NoteRow | undefined

    if (!row) {
      throw new Error('Note was inserted but could not be read back')
    }
    return toNote(row)
  }
}
