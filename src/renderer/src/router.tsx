import { createHashRouter, Navigate } from 'react-router'
import { NotesPage } from './features/notes/NotesPage'

/**
 * Hash routing, because packaged builds load from file:// where history-API
 * routing breaks on reload.
 */
export const router = createHashRouter([
  { path: '/', element: <Navigate to="/notes" replace /> },
  { path: '/notes', element: <NotesPage /> }
])
