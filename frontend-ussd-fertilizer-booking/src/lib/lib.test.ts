import { describe, expect, it } from 'vitest'
import { changedFields } from './changes'
import { compact, money, phone } from './format'
import { ticks } from './ticks'

describe('format', () => {
  it('writes money and phone numbers', () => {
    expect(money(144000)).toBe('TZS 144,000')
    expect(phone('+255754000111')).toBe('0754 000 111')
    expect([500, 20000, 1500000].map(compact)).toEqual(['500', '20K', '1.5M'])
  })
})

describe('ticks', () => {
  it('uses round steps that cover the highest value', () => {
    expect(ticks(130)).toEqual([0, 50, 100, 150])
    expect(ticks(800000)).toEqual([0, 200000, 400000, 600000, 800000])
  })

  it('never splits whole orders', () => {
    expect(ticks(0)).toEqual([0, 1])
    expect(ticks(2)).toEqual([0, 1, 2])
  })
})

describe('changedFields', () => {
  it('leaves out an untouched quantity', () => {
    const product = { name: 'UREA 50kg', quantity: 20, priceTzs: 72000 }
    expect(changedFields(product, { ...product, priceTzs: 74000 })).toEqual({
      priceTzs: 74000,
    })
    expect(changedFields(product, { ...product })).toEqual({})
  })
})
