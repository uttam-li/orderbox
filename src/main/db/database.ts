import Database from 'better-sqlite3'

export type AppDatabase = Database.Database

/**
 * Opens the application database. Callers decide the location; only tests use
 * an in-memory database.
 */
export function openDatabase(filePath: string): AppDatabase {
  const db = new Database(filePath)
  db.pragma('journal_mode = WAL')
  db.pragma('foreign_keys = ON')
  return db
}
