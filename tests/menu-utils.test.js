import { describe, expect, it } from 'vitest'
import { isProductAvailable } from '../src/menu-utils'

describe('isProductAvailable', () => {
  it('returns false for an unavailable product', () => {
    expect(isProductAvailable({ available: false })).toBe(false)
  })

  it('returns true when no cutoff is configured', () => {
    expect(isProductAvailable({ available: true, availableUntil: '' })).toBe(true)
  })

  it('uses Tashkent local time for a cutoff', () => {
    // 08:59 UTC is 13:59 in Asia/Tashkent (UTC+5).
    expect(isProductAvailable({ available: true, availableUntil: '14:00' }, new Date('2026-01-01T08:59:00Z'))).toBe(true)
    expect(isProductAvailable({ available: true, availableUntil: '14:00' }, new Date('2026-01-01T09:00:00Z'))).toBe(false)
  })

  it('ignores malformed or out-of-range cutoffs', () => {
    expect(isProductAvailable({ available: true, availableUntil: 'soon' })).toBe(true)
    expect(isProductAvailable({ available: true, availableUntil: '25:00' })).toBe(true)
  })
})
