import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { openDatabase, type AppDatabase } from '../db/database'
import { runMigrations } from '../db/migrate'
import { migrations } from '../db/migrations'
import { createSettingsModule } from '../modules/settings/settings-module'
import { createSettingsHandlers } from './settings-handlers'

describe('settings IPC handlers', () => {
  let db: AppDatabase
  let handlers: ReturnType<typeof createSettingsHandlers>

  beforeEach(() => {
    db = openDatabase(':memory:')
    runMigrations(db, migrations)
    handlers = createSettingsHandlers(createSettingsModule(db), { error: vi.fn() })
  })

  afterEach(() => {
    db.close()
  })

  it('returns the stored settings, starting with System', () => {
    expect(handlers.get()).toEqual({ ok: true, data: { theme: 'system' } })
  })

  it('persists an update and returns the saved settings', () => {
    expect(handlers.update({ theme: 'dark' })).toEqual({ ok: true, data: { theme: 'dark' } })
    expect(handlers.get()).toEqual({ ok: true, data: { theme: 'dark' } })

    expect(handlers.update({ theme: 'light' })).toEqual({ ok: true, data: { theme: 'light' } })
    expect(handlers.get()).toEqual({ ok: true, data: { theme: 'light' } })
  })

  it('returns validation errors without saving anything', () => {
    expect(handlers.update({ theme: 'sepia' })).toEqual({
      ok: false,
      error: {
        code: 'INVALID_INPUT',
        message: 'Check the highlighted fields.',
        fieldErrors: { theme: 'Choose Light, Dark or System.' }
      }
    })
    expect(handlers.update({ theme: 'dark', extra: true })).toMatchObject({
      ok: false,
      error: { code: 'INVALID_INPUT' }
    })
    expect(handlers.get()).toEqual({ ok: true, data: { theme: 'system' } })
  })

  it('hides unexpected errors and logs them', () => {
    const logger = { error: vi.fn() }
    const failure = new Error('SQLITE secret detail and path')
    const broken = createSettingsHandlers(
      {
        get() {
          throw failure
        },
        update() {
          throw failure
        }
      },
      logger
    )

    expect(broken.get()).toEqual({
      ok: false,
      error: {
        code: 'INTERNAL',
        message: 'The settings request could not be completed. Try again.'
      }
    })
    expect(broken.update({ theme: 'dark' })).toEqual({
      ok: false,
      error: {
        code: 'INTERNAL',
        message: 'The settings request could not be completed. Try again.'
      }
    })
    expect(logger.error).toHaveBeenCalledWith('[settings] get failed', failure)
    expect(logger.error).toHaveBeenCalledWith('[settings] update failed', failure)
  })
})
