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

export const migrations: Migration[] = Object.entries(files)
  .map(([path, sql]) => toMigration(path, sql))
  .sort((a, b) => a.version - b.version)

const versions = new Set<number>()
for (const migration of migrations) {
  if (versions.has(migration.version)) {
    throw new Error(`Duplicate migration version ${migration.version} (${migration.name})`)
  }
  versions.add(migration.version)
}
