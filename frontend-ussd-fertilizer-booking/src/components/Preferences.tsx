import type { Language } from '../i18n'
import { languageStore, useI18n } from '../i18n'
import { themeStore } from '../lib/theme'
import { Icon } from './Icon'

/** Language and theme switches. The choice is remembered on this device. */
export function Preferences() {
  const { t, language } = useI18n()
  const theme = themeStore.use()
  const other = theme === 'dark' ? 'light' : 'dark'

  return (
    <div className="flex items-center gap-2">
      <select
        aria-label={t('language.label')}
        value={language}
        onChange={(event) => languageStore.set(event.target.value as Language)}
        className="h-10 rounded-xl border border-line bg-card px-2 text-sm font-semibold text-ink"
      >
        <option value="en">English</option>
        <option value="sw">Kiswahili</option>
      </select>
      <button
        type="button"
        aria-label={t(`theme.${other}`)}
        title={t(`theme.${other}`)}
        onClick={() => themeStore.set(other)}
        className="grid size-10 place-items-center rounded-xl border border-line bg-card text-ink hover:bg-soft"
      >
        <Icon name={theme === 'dark' ? 'sun' : 'moon'} />
      </button>
    </div>
  )
}
