import { ApiError } from '../api/client'
import { createStore } from '../lib/store'
import type { TextKey } from './en'
import { en } from './en'
import { sw, swErrors } from './sw'

export type Language = 'en' | 'sw'

const LOCALES = { en: 'en-GB', sw: 'sw-TZ' }

export const languageStore = createStore<Language>('mbolea.language', (saved) =>
  saved === 'sw' ? 'sw' : 'en',
)

/** Texts, dates and errors in one language. Separate from React for tests. */
export function createI18n(language: Language) {
  const texts = language === 'sw' ? sw : en

  /** The text for a key, with {placeholders} filled in. */
  function t(key: TextKey, values: Record<string, string | number> = {}) {
    return texts[key].replace(/\{(\w+)\}/g, (placeholder, name: string) =>
      name in values ? String(values[name]) : placeholder,
    )
  }

  /** A date in Tanzanian time, the same clock the farmer sees. */
  function date(iso: string, options: Intl.DateTimeFormatOptions) {
    return new Intl.DateTimeFormat(LOCALES[language], {
      timeZone: 'Africa/Dar_es_Salaam',
      ...options,
    }).format(new Date(iso))
  }

  return {
    language,
    t,
    /** "1 bag", "3 bags" */
    bags: (count: number) =>
      t(count === 1 ? 'common.bag' : 'common.bags', {
        count: count.toLocaleString('en-US'),
      }),
    /** "31 Dec" */
    day: (iso: string) => date(iso, { day: 'numeric', month: 'short' }),
    /** "31 Dec, 08:38" */
    dateTime: (iso: string) =>
      date(iso, {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23',
      }),
    /** "31/12/2026, 08:38" */
    fullDate: (iso: string) =>
      date(iso, {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23',
      }),
    /** Time until a deadline: "5 h left", "40 min left", "Time is up". */
    timeLeft: (iso: string, now = Date.now()) => {
      const minutes = Math.floor((Date.parse(iso) - now) / 60_000)
      if (minutes < 0) return t('orders.timeUp')
      return minutes < 60
        ? t('orders.minutesLeft', { count: minutes })
        : t('orders.hoursLeft', { count: Math.floor(minutes / 60) })
    },
    /** An error in words the seller understands. */
    errorText: (error: Error) => {
      if (!(error instanceof ApiError)) return t('error.server')
      if (error.status === 0) return t('error.offline')
      if (error.status === 429) return t('error.tooMany')
      if (error.status >= 500 || !error.message) return t('error.server')
      if (language === 'en') return error.message
      return swErrors[error.message] ?? t('error.invalid')
    },
  }
}

const languages = { en: createI18n('en'), sw: createI18n('sw') }

/** The texts of the chosen language; changes when the seller switches. */
export const useI18n = () => languages[languageStore.use()]
