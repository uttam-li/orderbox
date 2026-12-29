import { mkdirSync } from 'node:fs'
import { app, BrowserWindow, dialog, nativeTheme } from 'electron'
import { DEFAULT_THEME_PREFERENCE, type ThemePreference } from '@shared/settings'
import { initializeDatabase, type InitializedDatabase } from './db/lifecycle'
import { migrations } from './db/migrations'
import { computeUserDataDir } from './db/paths'
import { registerIpc } from './ipc'
import { createSettingsModule, type SettingsModule } from './modules/settings/settings-module'
import { buildRecoveryNotice } from './recovery-notice'
import { windowBackgroundColor } from './settings-theme'
import { createMainWindow } from './window'

/**
 * userData is resolved and locked before `ready`: the single-instance lock is
 * scoped to it, and the dev/prod split must be in place before any database
 * path is derived.
 */
function resolveUserDataDir(): string {
  const userDataDir = computeUserDataDir({
    appDataDir: app.getPath('appData'),
    appName: app.getName(),
    isPackaged: app.isPackaged,
    envOverride: process.env['APP_USER_DATA_DIR']
  })
  mkdirSync(userDataDir, { recursive: true })
  app.setPath('userData', userDataDir)
  return userDataDir
}

const userDataDir = resolveUserDataDir()
const hasSingleInstanceLock = app.requestSingleInstanceLock()
if (!hasSingleInstanceLock) {
  app.quit()
}

let database: InitializedDatabase | undefined
let settings: SettingsModule | undefined

async function showRecoveryNotice(database: InitializedDatabase): Promise<void> {
  const notice = buildRecoveryNotice(database)
  try {
    await dialog.showMessageBox({
      type: 'warning',
      title: notice.title,
      message: notice.message,
      detail: notice.detail,
      buttons: ['Continue'],
      defaultId: 0,
      noLink: true
    })
  } catch {
    dialog.showErrorBox(notice.title, `${notice.message}\n\n${notice.detail}`)
  }
}

async function bootstrap(): Promise<void> {
  database = await initializeDatabase(userDataDir, migrations)

  if (database.recoveredFromCorruption) {
    console.warn(
      `[db] Database was corrupt on startup and was quarantined under ${database.paths.backupDir}. ` +
        (database.restoredBackupFile
          ? `Restored from backup ${database.restoredBackupFile}.`
          : 'No verified backup was available; started with a fresh database.')
    )
  }

  settings = createSettingsModule(database.db)
  let initialTheme: ThemePreference = DEFAULT_THEME_PREFERENCE
  try {
    initialTheme = settings.get().theme
  } catch (error) {
    console.warn('[settings] Could not read the theme preference; using System.', error)
  }

  // Native title/menu chrome is deliberately left on Electron's default
  // appearance; only the renderer's canvas follows the saved preference.
  registerIpc(database.db, { settings })
  if (database.recoveredFromCorruption) {
    await showRecoveryNotice(database)
  }
  openMainWindow(initialTheme)
}

function openMainWindow(theme?: ThemePreference): void {
  let preference = theme
  if (preference === undefined) {
    try {
      preference = settings?.get().theme ?? DEFAULT_THEME_PREFERENCE
    } catch (error) {
      console.warn('[settings] Could not read the theme preference; using System.', error)
      preference = DEFAULT_THEME_PREFERENCE
    }
  }
  createMainWindow({
    theme: preference,
    backgroundColor: windowBackgroundColor(preference, nativeTheme.shouldUseDarkColors)
  })
}

app.on('second-instance', () => {
  const [window] = BrowserWindow.getAllWindows()
  if (window) {
    if (window.isMinimized()) {
      window.restore()
    }
    window.focus()
  }
})

app.on('before-quit', () => {
  database?.close()
  database = undefined
  settings = undefined
})

void app.whenReady().then(async () => {
  if (!hasSingleInstanceLock) {
    return
  }

  try {
    await bootstrap()
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'An unexpected database error occurred.'
    dialog.showErrorBox('Database could not be opened', message)
    app.quit()
    return
  }

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      openMainWindow()
    }
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})
