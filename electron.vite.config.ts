import { realpathSync } from 'node:fs'
import { resolve } from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, externalizeDepsPlugin } from 'electron-vite'
import type { Plugin } from 'vite'

// Canonical casing keeps Windows module IDs identical between the renderer root
// and alias paths, so dependencies are bundled once.
const ROOT = realpathSync.native('.')

/**
 * The production HTML carries a strict CSP. In development the React refresh
 * preamble and Vite's HMR client need inline scripts and a websocket, so this
 * plugin swaps in a development-only policy instead.
 */
const devCsp: Plugin = {
  name: 'dev-csp',
  apply: 'serve',
  transformIndexHtml(html) {
    const devPolicy = [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline'",
      "style-src 'self' 'unsafe-inline'",
      "connect-src 'self' ws:",
      "img-src 'self' data:",
      "font-src 'self' data:"
    ].join('; ')
    return html.replace(
      /<meta\s+http-equiv="Content-Security-Policy"[^>]*>/,
      `<meta http-equiv="Content-Security-Policy" content="${devPolicy}" />`
    )
  }
}

export default defineConfig({
  main: {
    plugins: [externalizeDepsPlugin()],
    build: { emptyOutDir: true },
    resolve: {
      alias: {
        '@shared': resolve(ROOT, 'src/shared')
      }
    }
  },
  preload: {
    plugins: [externalizeDepsPlugin()],
    build: { emptyOutDir: true },
    resolve: {
      alias: {
        '@shared': resolve(ROOT, 'src/shared')
      }
    }
  },
  renderer: {
    root: resolve(ROOT, 'src/renderer'),
    build: { emptyOutDir: true },
    resolve: {
      alias: {
        '@renderer': resolve(ROOT, 'src/renderer/src'),
        '@shared': resolve(ROOT, 'src/shared')
      }
    },
    plugins: [react(), tailwindcss(), devCsp]
  }
})
