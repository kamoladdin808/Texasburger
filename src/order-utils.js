import { restaurantDetails } from './data'

export const ORDER_HISTORY_KEY = 'texas-orders-v1'
const MAX_HISTORY = 20

// Accepts "+998 90 123 45 67", "998901234567" or a 9-digit local number.
export function normalizePhone(value) {
  const digits = String(value ?? '').replace(/\D/g, '')
  let local = ''
  if (digits.length === 9) local = digits
  else if (digits.length === 12 && digits.startsWith('998')) local = digits.slice(3)
  if (!/^[2-9]\d{8}$/.test(local)) return '' // no code in the country starts with 0 or 1
  return '+998 ' + local.slice(0, 2) + ' ' + local.slice(2, 5) + ' ' + local.slice(5, 7) + ' ' + local.slice(7, 9)
}

// One line without invisible characters: a comment must not be able to imitate lines of the order.
const oneLine = (value) => String(value ?? '').replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}\s]+/gu, ' ').trim()

// Returns error flags (true = invalid) plus cleaned field values.
export function validateOrder(fields = {}) {
  const name = oneLine(fields.name)
  const phone = normalizePhone(fields.phone)
  const method = fields.method === 'pickup' ? 'pickup' : 'delivery'
  const address = oneLine(fields.address)
  const errors = {
    name: name.length < 2,
    phone: !phone,
    address: method === 'delivery' && address.length < 4
  }
  return { errors, valid: !errors.name && !errors.phone && !errors.address, name, phone, method, address: method === 'delivery' ? address : '', comment: oneLine(fields.comment) }
}

export function orderTotal(items = []) {
  return items.reduce((sum, item) => sum + item.price * item.quantity, 0)
}

export function createOrderNumber(now = new Date(), random = Math.random) {
  const pad = (value) => String(value).padStart(2, '0')
  const date = pad(now.getDate()) + pad(now.getMonth() + 1) + String(now.getFullYear()).slice(-2)
  const suffix = String(1000 + Math.floor(random() * 9000))
  return 'TB-' + date + '-' + suffix
}

function sum(value) {
  return Math.round(value).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' сум'
}

// Order as plain text for the restaurant (the staff speak Russian).
export function buildOrderMessage(order) {
  const lines = [
    'Заказ ' + order.number + ' с сайта Texas Burger',
    'Имя: ' + order.name,
    'Телефон: ' + order.phone
  ]
  if (order.method === 'pickup') lines.push('Получение: Самовывоз — ' + restaurantDetails.address[1])
  else lines.push('Получение: Доставка')
  if (order.method === 'delivery' && order.address) lines.push('Адрес: ' + order.address)
  lines.push('Оплата: ' + (order.payment === 'card' ? 'Картой' : 'Наличными'))
  if (order.comment) lines.push('Комментарий: ' + order.comment)
  lines.push('', 'Состав заказа:')
  for (const item of order.items) {
    const details = item.details ? ' (' + item.details + ')' : ''
    lines.push('• ' + item.quantity + ' × ' + item.name + details + ' — ' + sum(item.price * item.quantity))
  }
  lines.push('', 'Итого: ' + sum(order.total))
  return lines.join('\n')
}

export function telUrl() {
  return 'tel:' + restaurantDetails.phoneDigits
}

function resolveStorage(storage) {
  if (storage) return storage
  try { return globalThis.localStorage ?? null } catch { return null }
}

export function loadOrders(storage) {
  const store = resolveStorage(storage)
  if (!store) return []
  try {
    const parsed = JSON.parse(store.getItem(ORDER_HISTORY_KEY) || '[]')
    if (!Array.isArray(parsed)) return []
    // The record may be old, broken or edited by hand: only plain values reach the page.
    return parsed.filter((order) => order && typeof order.number === 'string' && Number.isFinite(order.total) &&
      Array.isArray(order.items) && order.items.every((item) => item && typeof item.name === 'string' && Number.isFinite(item.quantity)))
      .map((order) => ({ ...order, method: order.method === 'pickup' ? 'pickup' : 'delivery', address: typeof order.address === 'string' ? order.address : '' }))
  } catch {
    return []
  }
}

export function addOrder(order, storage) {
  const store = resolveStorage(storage)
  const next = [order, ...loadOrders(store).filter((item) => item.number !== order.number)].slice(0, MAX_HISTORY)
  try { store?.setItem(ORDER_HISTORY_KEY, JSON.stringify(next)) } catch { /* storage full or disabled */ }
  return next
}

export function clearOrders(storage) {
  const store = resolveStorage(storage)
  try { store?.removeItem(ORDER_HISTORY_KEY) } catch { /* storage disabled */ }
}
