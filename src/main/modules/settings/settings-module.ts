import { DEFAULT_THEME_PREFERENCE, isThemePreference } from '@shared/settings'
import type { AppSettings } from '@shared/settings'
import type { AppDatabase } from '../../db/database'
import { parseUpdateSettingsInput } from './settings-input'

/**
 * Namespaced so renderer preferences never collide with business settings that
 * use the same key-value table.
 */
export const THEME_SETTING_KEY = 'ui.theme'

export type SettingsModule = {
  get: () => AppSettings
  update: (input: unknown) => AppSettings
}

type SettingRow = {
  value: unknown
}

/**
 * Stores renderer preferences in the existing settings table. Missing or
 * unrecognised values fall back to the default rather than failing startup.
 */
export function createSettingsModule(db: AppDatabase): SettingsModule {
  const readTheme = db.prepare('SELECT value FROM settings WHERE key = ?')
  const writeTheme = db.prepare(
    `INSERT INTO settings (key, value) VALUES (?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`
  )

  function get(): AppSettings {
    const row = readTheme.get(THEME_SETTING_KEY) as SettingRow | undefined
    return {
      theme:
        row !== undefined && isThemePreference(row.value) ? row.value : DEFAULT_THEME_PREFERENCE
    }
  }

  return {
    get,
    update(input) {
      const { theme } = parseUpdateSettingsInput(input)
      writeTheme.run(THEME_SETTING_KEY, theme)
      return { theme }
    }
  }
}
