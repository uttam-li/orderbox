import { createHashRouter, Navigate } from 'react-router'

/**
 * Hash routing, because packaged builds load from file:// where history-API
 * routing breaks on reload. No business feature routes exist yet; the first
 * feature adds its page here.
 */
export const router = createHashRouter([
  {
    path: '/',
    element: (
      <main className="mx-auto flex min-h-screen w-full max-w-[720px] flex-col gap-6 px-8 py-10">
        <h1 className="border-b border-border pb-3 text-2xl font-extrabold tracking-[-0.6px]">
          Electron Desktop App
        </h1>
        <p className="text-sm text-muted-foreground">
          Database configuration is ready. Business features will appear here.
        </p>
      </main>
    )
  },
  { path: '*', element: <Navigate to="/" replace /> }
])
