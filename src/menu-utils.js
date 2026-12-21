import { formatMoney } from './locale'

﻿// Menu availability follows the restaurant's local time.
const restaurantClock = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Tashkent', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
})

export function isProductAvailable(product, now = new Date()) {
  if (!product.available) return false
  if (!product.availableUntil) return true
  const match = /^(\d{2}):(\d{2})$/.exec(product.availableUntil)
  if (!match) return true
  const hour = Number(match[1]), minute = Number(match[2])
  if (hour > 23 || minute > 59) return true
  const parts = Object.fromEntries(restaurantClock.formatToParts(now).map(p => [p.type, p.value]))
  return Number(parts.hour) * 60 + Number(parts.minute) < hour * 60 + minute
}

export const menuMoney = formatMoney

export const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

