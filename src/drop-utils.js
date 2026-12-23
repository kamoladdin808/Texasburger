import { weeklyDrop } from './data'

export function getDropParts(remainingMs) {
  const total = Math.max(0, Math.floor(remainingMs / 1000))
  return {
    days: Math.floor(total / 86400),
    hours: Math.floor((total % 86400) / 3600),
    minutes: Math.floor((total % 3600) / 60),
    seconds: total % 60
  }
}

export function getDropState(now = new Date(), drop = weeklyDrop) {
  const end = new Date(drop.endsAt).getTime()
  const time = now instanceof Date ? now.getTime() : new Date(now).getTime()
  const validEnd = Number.isFinite(end)
  const remainingMs = validEnd ? Math.max(0, end - time) : 0
  const ended = !validEnd || time >= end
  const stockTotal = Math.max(0, drop.stockTotal || 0)
  const stockLeft = Math.max(0, drop.stockLeft || 0)
  const soldOut = stockLeft <= 0
  return {
    active: !ended && !soldOut,
    ended,
    soldOut,
    remainingMs,
    parts: getDropParts(remainingMs),
    stockLeft,
    stockTotal
  }
}

// Portions that can still be added while the drop is active.
export function getDropHeadroom(state, inCart = 0) {
  if (!state?.active) return 0
  return Math.max(0, state.stockLeft - Math.max(0, Number(inCart) || 0))
}
