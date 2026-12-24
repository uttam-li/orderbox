import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { resolveDatabasePaths } from './db/paths'
import { buildRecoveryNotice } from './recovery-notice'

describe('buildRecoveryNotice', () => {
  const paths = resolveDatabasePaths(join('temp', 'user-data'))

  it('explains that a backup was restored and where the damaged files went', () => {
    const restoredBackupFile = join(paths.preMigrationBackupDir, 'app-v1-2026-01-01.db')

    const notice = buildRecoveryNotice({ paths, restoredBackupFile })

    expect(notice.title).toMatch(/restored/i)
    expect(notice.message).toMatch(/damaged/i)
    expect(notice.detail).toContain('app-v1-2026-01-01.db')
    expect(notice.detail).toContain(paths.backupDir)
    expect(notice.detail).toMatch(/Changes made after that backup/)
  })

  it('warns that a fresh empty database was started when no backup exists', () => {
    const notice = buildRecoveryNotice({ paths, restoredBackupFile: undefined })

    expect(notice.title).toMatch(/no data/i)
    expect(notice.message).toContain('no verified backup')
    expect(notice.detail).toContain(paths.backupDir)
    expect(notice.detail).toContain('new empty database')
  })
})
