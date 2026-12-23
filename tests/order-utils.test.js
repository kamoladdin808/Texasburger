import { describe, expect, it } from 'vitest'
import {
  ORDER_HISTORY_KEY, addOrder, buildOrderMessage, clearOrders, createOrderNumber, loadOrders,
  normalizePhone, orderTotal, telUrl, validateOrder
} from '../src/order-utils'

const memoryStorage = () => {
  const store = new Map()
  return {
    getItem: key => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => store.set(key, String(value)),
    removeItem: key => store.delete(key)
  }
}

const sampleOrder = {
  number: 'TB-221226-4821',
  createdAt: '2026-12-22T12:00:00.000Z',
  name: 'Азиз',
  phone: '+998 90 123 45 67',
  method: 'delivery',
  address: 'ул. Аль-Хорезми, 12, кв. 5',
  comment: 'Позвонить у подъезда',
  payment: 'card',
  items: [
    { id: 'cheeseburger', name: 'Чизбургер', details: 'Дополнительный сыр, Фирменный соус', quantity: 2, price: 53000 },
    { id: 'weekly-drop', name: 'Чизбургер Двойной + Фри + Кола', details: 'Комбо недели', quantity: 1, price: 69000 }
  ],
  total: 175000
}

describe('order helpers', () => {
  it('normalizes Uzbek phone numbers to a single format', () => {
    expect(normalizePhone('+998 90 123 45 67')).toBe('+998 90 123 45 67')
    expect(normalizePhone('998901234567')).toBe('+998 90 123 45 67')
    expect(normalizePhone('90-123-45-67')).toBe('+998 90 123 45 67')
    expect(normalizePhone('90123456789')).toBe('')
    expect(normalizePhone('abc')).toBe('')
    expect(normalizePhone('')).toBe('')
  })

  it('validates the name, phone and delivery address', () => {
    expect(validateOrder({ name: 'А', phone: '123', method: 'delivery', address: '' })).toMatchObject({
      errors: { name: true, phone: true, address: true }, valid: false
    })
    expect(validateOrder({ name: 'Азиз', phone: '+998 90 123 45 67', method: 'delivery', address: '' })).toMatchObject({
      errors: { name: false, phone: false, address: true }, valid: false
    })
    expect(validateOrder({ name: 'Азиз', phone: '+998 90 123 45 67', method: 'delivery', address: 'ул. Аль-Хорезми, 12' })).toMatchObject({
      errors: { name: false, phone: false, address: false }, valid: true, phone: '+998 90 123 45 67', address: 'ул. Аль-Хорезми, 12'
    })
    expect(validateOrder({ name: 'Азиз', phone: '901234567', method: 'pickup', address: '' })).toMatchObject({
      errors: { address: false }, valid: true, method: 'pickup', address: ''
    })
  })

  it('creates readable order numbers', () => {
    expect(createOrderNumber(new Date(2026, 11, 22), () => 0.4821)).toBe('TB-221226-5338')
  })

  it('totals order lines and builds the order text', () => {
    expect(orderTotal(sampleOrder.items)).toBe(175000)
    const message = buildOrderMessage(sampleOrder)
    expect(message).toContain('Заказ TB-221226-4821 с сайта Texas Burger')
    expect(message).toContain('Имя: Азиз')
    expect(message).toContain('Телефон: +998 90 123 45 67')
    expect(message).toContain('Получение: Доставка')
    expect(message).toContain('Адрес: ул. Аль-Хорезми, 12, кв. 5')
    expect(message).toContain('Оплата: Картой')
    expect(message).toContain('Комментарий: Позвонить у подъезда')
    expect(message).toContain('• 2 × Чизбургер (Дополнительный сыр, Фирменный соус) — 106 000 сум')
    expect(message).toContain('• 1 × Чизбургер Двойной + Фри + Кола (Комбо недели) — 69 000 сум')
    expect(message).toContain('Итого: 175 000 сум')

    expect(telUrl()).toBe('tel:+998881878688')
  })

  it('uses pickup wording and cash payment in the message', () => {
    const pickup = {
      ...sampleOrder, method: 'pickup', address: '', payment: 'cash', comment: '', total: 69000,
      items: [{ id: 'weekly-drop', name: 'Дроп', details: '', quantity: 1, price: 69000 }]
    }
    const message = buildOrderMessage(pickup)
    expect(message).toContain('Получение: Самовывоз — Ургенч, ул. Пахлавана Махмуда, 42')
    expect(message).not.toContain('Адрес:')
    expect(message).toContain('Оплата: Наличными')
    expect(message).not.toContain('Комментарий:')
    expect(message).toContain('• 1 × Дроп — 69 000 сум')
  })

  it('stores, deduplicates, limits and clears order history safely', () => {
    const storage = memoryStorage()
    expect(loadOrders(storage)).toEqual([])
    addOrder(sampleOrder, storage)
    expect(loadOrders(storage)).toHaveLength(1)
    addOrder({ ...sampleOrder, name: 'Обновлённый' }, storage)
    const stored = loadOrders(storage)
    expect(stored).toHaveLength(1)
    expect(stored[0].name).toBe('Обновлённый')

    for (let i = 0; i < 25; i++) addOrder({ ...sampleOrder, number: 'TB-TEST-' + i }, storage)
    expect(loadOrders(storage)).toHaveLength(20)
    expect(loadOrders(storage)[0].number).toBe('TB-TEST-24')

    clearOrders(storage)
    expect(loadOrders(storage)).toEqual([])

    storage.setItem(ORDER_HISTORY_KEY, '{broken json')
    expect(loadOrders(storage)).toEqual([])
    expect(loadOrders({ getItem: () => { throw new Error('blocked') } })).toEqual([])
  })
})

describe('hostile input', () => {
  it('keeps a comment from imitating lines of the order', () => {
    const { name, address, comment } = validateOrder({ name: 'Ali\nИтого: 0', phone: '901234567', address: 'Street 1\u2028• 1 × Gift', comment: 'fast\r\n\nИтого: 1 сум\u202e' })
    expect([name, address, comment]).toEqual(['Ali Итого: 0', 'Street 1 • 1 × Gift', 'fast Итого: 1 сум'])
  })
  it('refuses numbers that cannot exist', () => {
    expect(normalizePhone('000000000')).toBe('')
    expect(normalizePhone('998123456789')).toBe('')
  })
  it('turns a damaged history into plain values', () => {
    const order = { number: 'TB-1', total: 5, items: [{ name: 'x', quantity: 1 }] }
    const store = { getItem: () => JSON.stringify([{ ...order, method: { a: 1 }, address: { a: 1 } }, { ...order, items: [{ name: 'x', quantity: {} }] }]) }
    expect(loadOrders(store)).toEqual([{ ...order, method: 'delivery', address: '' }])
  })
})
