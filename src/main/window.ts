import { join } from 'node:path'
import { BrowserWindow, shell } from 'electron'
import { isSafeExternalUrl, isTrustedAppUrl } from './security/urls'

function openExternalSafely(url: string): void {
  if (isSafeExternalUrl(url)) {
    void shell.openExternal(url)
  }
}

export function createMainWindow(): BrowserWindow {
  const window = new BrowserWindow({
    width: 1200,
    height: 800,
    show: false,
    title: 'Electron Desktop App',
    backgroundColor: '#eeefe9',
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  })

  window.once('ready-to-show', () => {
    window.show()
  })

  const rendererUrl = process.env['ELECTRON_RENDERER_URL']

  // Keep the window on our own document; anything else goes to the OS browser.
  window.webContents.on('will-navigate', (event, url) => {
    if (isTrustedAppUrl(url)) {
      return
    }
    event.preventDefault()
    openExternalSafely(url)
  })

  window.webContents.setWindowOpenHandler(({ url }) => {
    openExternalSafely(url)
    return { action: 'deny' }
  })

  if (rendererUrl) {
    void window.loadURL(rendererUrl)
    window.webContents.openDevTools({ mode: 'detach' })
  } else {
    void window.loadFile(join(__dirname, '../renderer/index.html'))
  }

  return window
}
