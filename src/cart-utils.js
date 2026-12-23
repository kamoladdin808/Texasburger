import { extras, findBuilder, findProduct, weeklyDrop } from './data'
import { builderPrice, builderSummary } from './builder-utils'
import { getDropState } from './drop-utils'
import { isProductAvailable } from './menu-utils'

export function cartLineKey(id, selected = []) {
  return id + ':' + [...selected].sort().join(',')
}

export const MAX_QUANTITY = 99

// Whatever the browser kept (an old menu, a broken or hand-edited record) becomes a valid cart.
export function cleanCart(items) {
  const lines = new Map()
  let combos = Math.max(0, weeklyDrop.stockLeft || 0)
  for (const item of Array.isArray(items) ? items : []) {
    if (!findProduct(item?.id)) continue
    let quantity = Math.floor(Number(item.quantity))
    if (item.id === weeklyDrop.id) { quantity = Math.min(quantity, combos); combos -= Math.max(0, quantity || 0) }
    if (!(quantity > 0)) continue
    const selected = (Array.isArray(item.selected) ? item.selected : []).filter((one) => typeof one === 'string').sort()
    const key = cartLineKey(item.id, selected)
    lines.set(key, { key, id: item.id, quantity: Math.min(MAX_QUANTITY, quantity + (lines.get(key)?.quantity ?? 0)), selected })
  }
  return [...lines.values()]
}

// A dish can run out, and the weekly combo can end, while it waits in the cart.
export function isLineAvailable({ id }, now = new Date()) {
  const product = findProduct(id)
  return !!product && isProductAvailable(product, now) && (id !== weeklyDrop.id || getDropState(now).active)
}

export function cartLinePrice(id, selected = []) {
  const custom = findBuilder(id)
  if (custom) return builderPrice(selected, custom)
  const product = findProduct(id)
  if (!product) return 0
  const extrasTotal = extras
    .filter((extra) => selected.includes(extra.id))
    .reduce((sum, extra) => sum + extra.price, 0)
  return product.price + extrasTotal
}

// Short human-readable details for cart rows, including custom builds and drops.
export function cartLineDetails(item, t, local) {
  const custom = findBuilder(item.id)
  if (custom) return builderSummary(item.selected, custom).map(({ option }) => local(option.name))
  const details = extras.filter((extra) => item.selected.includes(extra.id)).map((extra) => local(extra.name))
  if (item.id === weeklyDrop.id) return [t('dropOfWeek'), ...details]
  return details
}
