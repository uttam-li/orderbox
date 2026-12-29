import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { ThemePreference } from '@shared/settings'
import { openDatabase, type AppDatabase } from '../../db/database'
import { runMigrations } from '../../db/migrate'
import { migrations } from '../../db/migrations'
import { SettingsModuleError } from './settings-input'
import { createSettingsModule, THEME_SETTING_KEY, type SettingsModule } from './settings-module'

function captureError(execute: () => void): SettingsModuleError {
  try {
    execute()
  } catch (error) {
    if (error instanceof SettingsModuleError) {
      return error
    }
    throw error
  }
  throw new Error('Expected a SettingsModuleError')
}

describe('settings module', () => {
  let db: AppDatabase
  let settings: SettingsModule

  beforeEach(() => {
    db = openDatabase(':memory:')
    runMigrations(db, migrations)
    settings = createSettingsModule(db)
  })

  afterEach(() => {
    db.close()
  })

  it('defaults to the System theme when no preference is stored', () => {
    expect(settings.get()).toEqual({ theme: 'system' })
  })

  it('falls back to System for unrecognised stored values and ignores other keys', () => {
    db.prepare('INSERT INTO settings (key, value) VALUES (?, ?)').run('theme', 'dark')
    db.prepare('INSERT INTO settings (key, value) VALUES (?, ?)').run(THEME_SETTING_KEY, 'neon')

    expect(settings.get()).toEqual({ theme: 'system' })
  })

  it.each<ThemePreference>(['light', 'dark', 'system'])(
    'persists and reads the %s preference',
    (theme) => {
      expect(settings.update({ theme })).toEqual({ theme })
      expect(settings.get()).toEqual({ theme })
      expect(db.prepare('SELECT value FROM settings WHERE key = ?').get(THEME_SETTING_KEY)).toEqual(
        { value: theme }
      )
    }
  )

  it('leaves unrelated business settings untouched', () => {
    db.prepare('INSERT INTO settings (key, value) VALUES (?, ?)').run('business.gstin', 'ABC')

    settings.update({ theme: 'dark' })

    expect(db.prepare('SELECT value FROM settings WHERE key = ?').get('business.gstin')).toEqual({
      value: 'ABC'
    })
  })

  it('rejects an unsupported theme with a field-aware error and keeps the old value', () => {
    const error = captureError(() => settings.update({ theme: 'sepia' }))

    expect(error.toApiError()).toEqual({
      code: 'INVALID_INPUT',
      message: 'Check the highlighted fields.',
      fieldErrors: { theme: 'Choose Light, Dark or System.' }
    })
    expect(settings.get()).toEqual({ theme: 'system' })
  })

  it('rejects unknown fields and non-object payloads', () => {
    expect(
      captureError(() => settings.update({ theme: 'dark', font: 'serif' })).toApiError()
    ).toEqual({
      code: 'INVALID_INPUT',
      message: 'The settings request contains unexpected fields.'
    })

    for (const payload of [null, undefined, 'dark', ['dark']]) {
      expect(captureError(() => settings.update(payload)).toApiError()).toEqual({
        code: 'INVALID_INPUT',
        message: 'The settings request is missing.'
      })
    }
  })
})
