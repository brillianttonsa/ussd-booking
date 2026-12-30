import { beforeAll, describe, expect, it, vi } from 'vitest'
import { en } from './en'
import { sw } from './sw'

// The stores read these browser objects when they are loaded.
vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {} })
vi.stubGlobal('window', { addEventListener: () => {} })

describe('i18n', () => {
  let createI18n: (typeof import('./index'))['createI18n']
  let ApiError: (typeof import('../api/client'))['ApiError']
  beforeAll(async () => {
    ;({ createI18n } = await import('./index'))
    ;({ ApiError } = await import('../api/client'))
  })

  it('uses the same placeholders in both languages', () => {
    const names = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort()
    for (const key of Object.keys(en) as (keyof typeof en)[]) {
      expect(names(sw[key]), key).toEqual(names(en[key]))
    }
  })

  it('writes bags, dates and deadlines', () => {
    const english = createI18n('en')
    const swahili = createI18n('sw')
    expect(english.bags(1)).toBe('1 bag')
    expect(english.bags(20)).toBe('20 bags')
    expect(swahili.bags(2)).toBe('mifuko 2')
    expect(english.dateTime('2026-12-31T05:38:00Z')).toBe('31 Dec, 08:38')

    const now = Date.parse('2026-12-31T00:00:00Z')
    expect(english.timeLeft('2026-12-31T05:59:00Z', now)).toBe('5 h left')
    expect(swahili.timeLeft('2026-12-31T00:40:00Z', now)).toBe(
      'Dakika 40 zimebaki',
    )
    expect(english.timeLeft('2026-12-30T23:59:00Z', now)).toBe('Time is up')
  })

  it('explains errors in the chosen language', () => {
    const wrong = new ApiError(401, 'Wrong phone number or password')
    expect(createI18n('en').errorText(wrong)).toBe(wrong.message)
    expect(createI18n('sw').errorText(wrong)).toMatch(/nenosiri si sahihi/)
    expect(createI18n('en').errorText(new ApiError(502, ''))).toMatch(/server/)
  })
})
