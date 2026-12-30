import { basename } from 'node:path'
import type { DatabasePaths } from './db/paths'

export interface RecoveryNoticeInput {
  paths: DatabasePaths
  restoredBackupFile: string | undefined
}

export interface RecoveryNotice {
  title: string
  message: string
  detail: string
}

/**
 * Builds the user-facing notice shown when startup had to quarantine a corrupt
 * database. Recovery must never be silent: the user needs to know whether an
 * older backup was restored or a fresh empty database was started, and where
 * the quarantined files were kept.
 */
export function buildRecoveryNotice(database: RecoveryNoticeInput): RecoveryNotice {
  if (database.restoredBackupFile) {
    return {
      title: 'Database restored from backup',
      message: 'The database was damaged and had to be restored from a backup.',
      detail:
        `Restored backup: ${basename(database.restoredBackupFile)}\n` +
        `Damaged database files were moved to:\n${database.paths.backupDir}\n\n` +
        'Changes made after that backup are not present in the restored database.'
    }
  }

  return {
    title: 'Database started with no data',
    message: 'The database was damaged and no verified backup was available.',
    detail:
      `Damaged database files were moved to:\n${database.paths.backupDir}\n\n` +
      'A new empty database was started. Do not continue entering data if you need to recover the old database.'
  }
}
