import { join } from 'node:path'
import { app, BrowserWindow } from 'electron'
import { openDatabase } from './db/database'
import { runMigrations } from './db/migrate'
import { migrations } from './db/migrations'
import { registerIpc } from './ipc'
import { NotesRepository } from './modules/notes/notes.repository'
import { createMainWindow } from './window'

function bootstrap(): void {
  const db = openDatabase(join(app.getPath('userData'), 'app.db'))
  runMigrations(db, migrations)

  registerIpc({ notes: new NotesRepository(db) })
  createMainWindow()
}

void app.whenReady().then(() => {
  bootstrap()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow()
    }
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})
