import { beforeEach, describe, expect, it } from 'vitest'
import { openDatabase, type AppDatabase } from '../../db/database'
import { runMigrations } from '../../db/migrate'
import { migrations } from '../../db/migrations'
import { NotesRepository } from './notes.repository'

function createTestDatabase(): AppDatabase {
  const db = openDatabase(':memory:')
  runMigrations(db, migrations)
  return db
}

describe('NotesRepository', () => {
  let db: AppDatabase
  let notes: NotesRepository

  beforeEach(() => {
    db = createTestDatabase()
    notes = new NotesRepository(db)
  })

  it('starts empty', () => {
    expect(notes.list()).toEqual([])
  })

  it('creates a note and returns the stored row', () => {
    const created = notes.create({ title: 'First note', body: 'Hello' })

    expect(created.title).toBe('First note')
    expect(created.body).toBe('Hello')
    expect(created.id).toBeGreaterThan(0)
    expect(created.createdAt).toBeTruthy()
  })

  it('defaults the body to an empty string', () => {
    const created = notes.create({ title: 'No body' })

    expect(created.body).toBe('')
  })

  it('lists the newest note first', () => {
    const first = notes.create({ title: 'First' })
    const second = notes.create({ title: 'Second' })

    expect(notes.list().map((note) => note.id)).toEqual([second.id, first.id])
  })

  it('reads back notes created through another repository instance', () => {
    notes.create({ title: 'Persisted' })

    expect(new NotesRepository(db).list()).toHaveLength(1)
  })
})
