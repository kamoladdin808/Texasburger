import { describe, expect, it } from 'vitest'
import { weeklyDrop } from '../src/data'
import { getDropHeadroom, getDropParts, getDropState } from '../src/drop-utils'

describe('drop helpers', () => {
  it('splits milliseconds into whole day/hour/minute/second parts', () => {
    expect(getDropParts(0)).toEqual({ days: 0, hours: 0, minutes: 0, seconds: 0 })
    expect(getDropParts(-5000)).toEqual({ days: 0, hours: 0, minutes: 0, seconds: 0 })
    expect(getDropParts(90061000)).toEqual({ days: 1, hours: 1, minutes: 1, seconds: 1 })
    expect(getDropParts(86399999)).toEqual({ days: 0, hours: 23, minutes: 59, seconds: 59 })
  })

  it('reports the active weekly drop with remaining time and stock', () => {
    const state = getDropState(new Date('2026-12-22T12:00:00+05:00'))
    expect(state.active).toBe(true)
    expect(state.ended).toBe(false)
    expect(state.soldOut).toBe(false)
    // 2026-12-22 12:00 to 2027-01-31 23:59 in Tashkent (UTC+5).
    expect(state.remainingMs).toBe(3499140000)
    expect(state.parts).toEqual({ days: 40, hours: 11, minutes: 59, seconds: 0 })
    expect(state.stockLeft).toBe(weeklyDrop.stockLeft)
    expect(state.stockTotal).toBe(weeklyDrop.stockTotal)
  })

  it('accepts ISO strings and timestamps as the current time', () => {
    const iso = getDropState('2027-01-31T18:59:00Z') // 23:59 in Tashkent
    const stamp = getDropState(Date.parse('2027-01-31T18:59:00Z'))
    expect(iso).toEqual(stamp)
    expect(iso.ended).toBe(true)
    expect(iso.active).toBe(false)
    expect(iso.remainingMs).toBe(0)
    expect(iso.parts).toEqual({ days: 0, hours: 0, minutes: 0, seconds: 0 })
  })

  it('treats a depleted stock as inactive even before the deadline', () => {
    const drop = { endsAt: '2026-12-22T12:00:00+05:00', stockTotal: 5, stockLeft: 0 }
    const state = getDropState(new Date('2026-12-22T11:59:00+05:00'), drop)
    expect(state.active).toBe(false)
    expect(state.soldOut).toBe(true)
    expect(state.ended).toBe(false)
    expect(state.remainingMs).toBe(60000)
    expect(state.parts.minutes).toBe(1)
  })

  it('computes how many portions can still be added to the cart', () => {
    const active = getDropState(new Date('2026-12-22T12:00:00+05:00'))
    expect(getDropHeadroom(active)).toBe(weeklyDrop.stockLeft)
    expect(getDropHeadroom(active, 3)).toBe(weeklyDrop.stockLeft - 3)
    expect(getDropHeadroom(active, weeklyDrop.stockLeft)).toBe(0)
    expect(getDropHeadroom(active, weeklyDrop.stockLeft + 5)).toBe(0)
    expect(getDropHeadroom(active, -2)).toBe(weeklyDrop.stockLeft)

    const ended = getDropState(new Date('2027-02-01T00:00:00+05:00'))
    expect(getDropHeadroom(ended)).toBe(0)
    expect(getDropHeadroom({ active: false, stockLeft: 10 }, 0)).toBe(0)
    expect(getDropHeadroom({ active: true, stockLeft: 4 }, 1)).toBe(3)
  })

  it('clamps negative stock and invalid deadlines to a safe ended state', () => {
    const depleted = getDropState(new Date('2026-12-22T12:00:00+05:00'), {
      endsAt: '2026-12-23T12:00:00+05:00', stockTotal: 10, stockLeft: -3
    })
    expect(depleted.stockLeft).toBe(0)
    expect(depleted.soldOut).toBe(true)
    expect(depleted.active).toBe(false)
    expect(depleted.ended).toBe(false)

    const invalid = getDropState(new Date('2026-12-22T12:00:00+05:00'), {
      endsAt: 'not-a-date', stockTotal: 10, stockLeft: 4
    })
    expect(invalid).toMatchObject({ active: false, ended: true, soldOut: false, remainingMs: 0, stockLeft: 4 })
  })
})
