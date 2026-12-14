import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

/**
 * The URL of the app's own renderer document: the Vite dev server during
 * development, the bundled index.html otherwise.
 */
export function appUrl(): string {
  const rendererUrl = process.env['ELECTRON_RENDERER_URL']
  if (rendererUrl) {
    return rendererUrl
  }
  return pathToFileURL(join(__dirname, '../renderer/index.html')).toString()
}

/**
 * Whether `candidate` belongs to the same document as `trusted`. Origins must
 * match exactly for http(s); file URLs must point at the exact same file.
 */
export function isTrustedUrl(candidate: string, trusted: string): boolean {
  let url: URL
  let app: URL
  try {
    url = new URL(candidate)
    app = new URL(trusted)
  } catch {
    return false
  }

  if (app.protocol === 'http:' || app.protocol === 'https:') {
    return url.origin === app.origin
  }
  return url.protocol === app.protocol && url.pathname === app.pathname
}

export function isTrustedAppUrl(candidate: string): boolean {
  return isTrustedUrl(candidate, appUrl())
}

/**
 * Only web and mail links may leave the app; file:, smb: or custom protocols
 * could otherwise launch local programs through the operating system.
 */
export function isSafeExternalUrl(candidate: string): boolean {
  try {
    const url = new URL(candidate)
    return url.protocol === 'http:' || url.protocol === 'https:' || url.protocol === 'mailto:'
  } catch {
    return false
  }
}
