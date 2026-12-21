export interface Migration {
  version: number
  name: string
  sql: string
}

/**
 * SQL migrations are inlined at build time, so the packaged app needs no
 * access to the source tree.
 */
const files = import.meta.glob('./migrations/*.sql', {
  query: '?raw',
  import: 'default',
  eager: true
}) as Record<string, string>

function toMigration(path: string, sql: string): Migration {
  const name = path.split('/').pop() ?? path
  const version = Number.parseInt(name.split('-')[0] ?? '', 10)
  if (!Number.isInteger(version)) {
    throw new Error(`Migration "${name}" must start with a numeric version`)
  }
  return { version, name, sql }
}

/**
 * Versions must be positive, unique, ascending, and contiguous from 1. A gap
 * would silently skip a schema change on upgrade, which is how divergent
 * databases are born.
 */
export function validateMigrations(migrations: readonly Migration[]): void {
  const versions = new Set<number>()

  for (const [index, migration] of migrations.entries()) {
    if (!Number.isInteger(migration.version) || migration.version < 1) {
      throw new Error(`Migration "${migration.name}" has invalid version ${migration.version}`)
    }
    if (versions.has(migration.version)) {
      throw new Error(`Duplicate migration version ${migration.version} (${migration.name})`)
    }
    versions.add(migration.version)

    const expected = index + 1
    if (migration.version !== expected) {
      throw new Error(
        `Migration versions must be contiguous starting at 1; expected version ${expected} ` +
          `but found ${migration.version} (${migration.name})`
      )
    }
  }
}

export const migrations: Migration[] = Object.entries(files)
  .map(([path, sql]) => toMigration(path, sql))
  .sort((a, b) => a.version - b.version)

validateMigrations(migrations)
