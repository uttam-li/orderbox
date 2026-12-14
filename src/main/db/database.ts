import { DatabaseSync } from 'node:sqlite'

export type AppDatabase = DatabaseSync

/**
 * Opens the application database. Callers decide the location; only tests use
 * an in-memory database.
 */
export function openDatabase(filePath: string): AppDatabase {
  const db = new DatabaseSync(filePath)
  db.exec('PRAGMA journal_mode = WAL')
  db.exec('PRAGMA foreign_keys = ON')
  return db
}
