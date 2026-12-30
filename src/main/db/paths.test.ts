import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { computeUserDataDir, resolveDatabasePaths } from './paths'

describe('resolveDatabasePaths', () => {
  it('places every database artifact under one data subdirectory', () => {
    const paths = resolveDatabasePaths(join('base', 'userData'))

    expect(paths.dataDir).toBe(join('base', 'userData', 'data'))
    expect(paths.databaseFile).toBe(join('base', 'userData', 'data', 'app.db'))
    expect(paths.backupDir).toBe(join('base', 'userData', 'data', 'backups'))
    expect(paths.preMigrationBackupDir).toBe(
      join('base', 'userData', 'data', 'backups', 'pre-migration')
    )
  })
})

describe('computeUserDataDir', () => {
  const base = { appDataDir: join('base', 'appData'), appName: 'my-app' }

  it('uses the app name folder for packaged builds', () => {
    expect(computeUserDataDir({ ...base, isPackaged: true })).toBe(
      join('base', 'appData', 'my-app')
    )
  })

  it('isolates development builds in a -dev sibling folder', () => {
    expect(computeUserDataDir({ ...base, isPackaged: false })).toBe(
      join('base', 'appData', 'my-app-dev')
    )
  })

  it('lets the environment override win in both modes', () => {
    const override = join('elsewhere', 'user-data')
    expect(computeUserDataDir({ ...base, isPackaged: true, envOverride: override })).toBe(override)
    expect(computeUserDataDir({ ...base, isPackaged: false, envOverride: override })).toBe(override)
  })

  it('ignores a blank environment override', () => {
    expect(computeUserDataDir({ ...base, isPackaged: true, envOverride: '   ' })).toBe(
      join('base', 'appData', 'my-app')
    )
  })
})
