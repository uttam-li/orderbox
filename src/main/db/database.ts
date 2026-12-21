import Database from 'better-sqlite3'

export type AppDatabase = Database.Database

export const BUSY_TIMEOUT_MS = 5000
export const WAL_AUTOCHECKPOINT_PAGES = 1000

export interface OpenDatabaseOptions {
  busyTimeoutMs?: number
}

/**
 * Opens the one application database connection.
 *
 * Every PRAGMA below is written from sqlite.org guidance and then read back
 * and asserted, because SQLite silently ignores unknown or malformed PRAGMAs
 * instead of raising an error.
 *
 * Deliberately left at this build's defaults (see README "Design decisions"):
 * page_size, auto_vacuum, mmap_size, cache_size, temp_store, secure_delete.
 */
export function openDatabase(filePath: string, options: OpenDatabaseOptions = {}): AppDatabase {
  const busyTimeoutMs = options.busyTimeoutMs ?? BUSY_TIMEOUT_MS
  if (!Number.isInteger(busyTimeoutMs) || busyTimeoutMs < 0) {
    throw new Error(`busyTimeoutMs must be a non-negative integer, got ${busyTimeoutMs}`)
  }

  const db = new Database(filePath, { timeout: busyTimeoutMs })
  const isMemoryDatabase = filePath === ':memory:'

  try {
    if (!isMemoryDatabase) {
      assertPragma(db, 'journal_mode = WAL', 'wal', 'journal_mode')
    }
    db.pragma('foreign_keys = ON')
    assertPragma(db, 'foreign_keys', 1, 'foreign_keys')

    db.pragma(`busy_timeout = ${busyTimeoutMs}`)
    assertPragma(db, 'busy_timeout', busyTimeoutMs, 'busy_timeout')

    db.pragma('trusted_schema = OFF')
    assertPragma(db, 'trusted_schema', 0, 'trusted_schema')

    if (!isMemoryDatabase) {
      // FULL with WAL is fully durable (ACID); NORMAL would risk losing the
      // last committed transactions on a power loss.
      db.pragma('synchronous = FULL')
      assertPragma(db, 'synchronous', 2, 'synchronous')

      db.pragma(`wal_autocheckpoint = ${WAL_AUTOCHECKPOINT_PAGES}`)
      assertPragma(db, 'wal_autocheckpoint', WAL_AUTOCHECKPOINT_PAGES, 'wal_autocheckpoint')
    }
  } catch (error) {
    try {
      db.close()
    } catch {
      // The original error is the useful one.
    }
    throw error
  }

  return db
}

function assertPragma(
  db: AppDatabase,
  statement: string,
  expected: string | number,
  label: string
): void {
  const actual = db.pragma(statement, { simple: true }) as string | number
  if (actual !== expected) {
    throw new Error(`PRAGMA ${label} expected ${String(expected)}, got ${String(actual)}`)
  }
}
