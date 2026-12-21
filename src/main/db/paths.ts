import { join } from 'node:path'

export const DATABASE_FILENAME = 'app.db'
export const DATA_DIRECTORY_NAME = 'data'
export const BACKUP_DIRECTORY_NAME = 'backups'
export const PRE_MIGRATION_DIRECTORY_NAME = 'pre-migration'
export const CORRUPT_DIRECTORY_PREFIX = 'corrupt-'

export interface DatabasePaths {
  userDataDir: string
  dataDir: string
  databaseFile: string
  backupDir: string
  preMigrationBackupDir: string
}

/**
 * Every database artifact lives under one `data` subdirectory of userData, so
 * a support bundle is one folder to copy and Chromium's own userData
 * subdirectories (Cache, Local Storage, ...) can never collide with it.
 */
export function resolveDatabasePaths(userDataDir: string): DatabasePaths {
  const dataDir = join(userDataDir, DATA_DIRECTORY_NAME)
  const backupDir = join(dataDir, BACKUP_DIRECTORY_NAME)
  return {
    userDataDir,
    dataDir,
    databaseFile: join(dataDir, DATABASE_FILENAME),
    backupDir,
    preMigrationBackupDir: join(backupDir, PRE_MIGRATION_DIRECTORY_NAME)
  }
}

export interface UserDataDirInput {
  appDataDir: string
  appName: string
  isPackaged: boolean
  envOverride?: string | undefined
}

/**
 * Packaged builds use Electron's default userData. Development builds get a
 * sibling `<name>-dev` directory so experiments never touch a real packaged
 * database (and vice versa). `APP_USER_DATA_DIR` overrides both, for support
 * and smoke-testing a clean install.
 */
export function computeUserDataDir(input: UserDataDirInput): string {
  const envOverride = input.envOverride?.trim()
  if (envOverride) {
    return envOverride
  }
  return input.isPackaged
    ? join(input.appDataDir, input.appName)
    : join(input.appDataDir, `${input.appName}-dev`)
}
