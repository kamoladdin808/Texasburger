import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { CheckoutSheet, OrderHistory } from '../src/checkout'
import { copy } from '../src/copy'
import { weeklyDrop } from '../src/data'
import { addOrder, ORDER_HISTORY_KEY } from '../src/order-utils'

const t = key => copy[key]?.[1] ?? key
const local = values => values?.[1] ?? values?.[0]
const plain = text => String(text || '').replace(/\u00a0/g, ' ')
const Modal = ({ children, label }) => <div role="dialog" aria-label={label}>{children}</div>

const items = [
  { key: 'cheeseburger:', id: 'cheeseburger', quantity: 2, selected: [] }
]

afterEach(() => {
  localStorage.removeItem(ORDER_HISTORY_KEY)
})

describe('CheckoutSheet', () => {
  it('validates the form, places the order and offers to call the restaurant', () => {
    const onPlaced = vi.fn()
    const onClose = vi.fn()
    const { container } = render(<MemoryRouter>
      <CheckoutSheet t={t} local={local} language="ru" Modal={Modal} items={items} onClose={onClose} onPlaced={onPlaced} />
    </MemoryRouter>)

    expect(screen.getByRole('dialog', { name: t('checkoutTitle') })).toBeInTheDocument()
    expect(plain(container.querySelector('.checkout-total').textContent)).toContain('88 000 сум')

    fireEvent.click(screen.getByRole('button', { name: t('checkoutSubmit') }))
    expect(onPlaced).not.toHaveBeenCalled()
    expect(screen.getByText(t('errorName'))).toBeInTheDocument()
    expect(screen.getByText(t('errorPhone'))).toBeInTheDocument()
    expect(screen.getByText(t('errorAddress'))).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText(t('checkoutName')), { target: { value: 'Азиз' } })
    fireEvent.change(screen.getByLabelText(t('checkoutPhone')), { target: { value: '90 123 45 67' } })
    fireEvent.click(screen.getByRole('radio', { name: t('pickup') }))
    expect(screen.queryByText(t('errorAddress'))).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: t('checkoutSubmit') }))
    expect(onPlaced).toHaveBeenCalledTimes(1)
    const order = onPlaced.mock.calls[0][0]
    expect(order).toMatchObject({
      name: 'Азиз', phone: '+998 90 123 45 67', method: 'pickup', address: '', payment: 'cash', total: 88000
    })
    expect(order.number).toMatch(/^TB-\d{6}-\d{4}$/)
    expect(order.items).toEqual([
      { id: 'cheeseburger', name: 'Чизбургер', details: '', quantity: 2, price: 44000 }
    ])
    expect(order.createdAt).toBeTruthy()

    expect(screen.getByRole('heading', { name: t('orderSuccessTitle') })).toBeInTheDocument()
    expect(screen.getByText(t('orderSuccessText').replace('{number}', order.number))).toBeInTheDocument()
    expect(screen.getByRole('link', { name: t('orderCall') }).getAttribute('href')).toBe('tel:+998881878688')
    expect(onClose).not.toHaveBeenCalled()
  })

  it('refuses a combo that ended while the form was open', () => {
    const onPlaced = vi.fn()
    vi.useFakeTimers({ now: new Date(weeklyDrop.endsAt).getTime() + 1000 })
    try {
      render(<MemoryRouter>
        <CheckoutSheet t={t} local={local} language="ru" Modal={Modal} items={[{ key: 'weekly-drop:', id: 'weekly-drop', quantity: 1, selected: [] }]} onClose={vi.fn()} onPlaced={onPlaced} />
      </MemoryRouter>)
      fireEvent.change(screen.getByLabelText(t('checkoutName')), { target: { value: 'Азиз' } })
      fireEvent.change(screen.getByLabelText(t('checkoutPhone')), { target: { value: '901234567' } })
      fireEvent.click(screen.getByRole('radio', { name: t('pickup') }))
      fireEvent.click(screen.getByRole('button', { name: t('checkoutSubmit') }))
      expect(onPlaced).not.toHaveBeenCalled()
      expect(screen.getByRole('alert')).toHaveTextContent(t('cartBlocked'))
    } finally { vi.useRealTimers() }
  })

  it('shows the delivery address field and remembers the chosen payment method', () => {
    const onPlaced = vi.fn()
    const onClose = vi.fn()
    render(<MemoryRouter>
      <CheckoutSheet t={t} local={local} language="ru" Modal={Modal} items={items} onClose={onClose} onPlaced={onPlaced} />
    </MemoryRouter>)

    fireEvent.change(screen.getByLabelText(t('checkoutName')), { target: { value: 'Азиз' } })
    fireEvent.change(screen.getByLabelText(t('checkoutPhone')), { target: { value: '+998901234567' } })
    fireEvent.change(screen.getByLabelText(t('deliveryAddress')), { target: { value: 'ул. Аль-Хорезми, 12' } })
    fireEvent.click(screen.getByRole('radio', { name: t('paymentCard') }))
    fireEvent.change(screen.getByLabelText(new RegExp(t('orderComment'))), { target: { value: 'Без лука' } })
    fireEvent.click(screen.getByRole('button', { name: t('checkoutSubmit') }))

    expect(onPlaced).toHaveBeenCalledTimes(1)
    expect(onPlaced.mock.calls[0][0]).toMatchObject({
      method: 'delivery', address: 'ул. Аль-Хорезми, 12', payment: 'card', comment: 'Без лука'
    })
  })
})

describe('OrderHistory', () => {
  it('lists saved orders and clears the history', () => {
    addOrder({
      number: 'TB-221226-4821', createdAt: '2026-12-22T12:00:00.000Z', name: 'Азиз',
      phone: '+998 90 123 45 67', method: 'delivery', address: 'ул. Аль-Хорезми, 12', comment: '',
      payment: 'cash', items: [{ id: 'cheeseburger', name: 'Чизбургер', details: '', quantity: 1, price: 44000 }], total: 44000
    })
    const { container } = render(<MemoryRouter><OrderHistory t={t} language="ru" refresh={0} /></MemoryRouter>)
    expect(screen.getByRole('heading', { name: t('orderHistory') })).toBeInTheDocument()
    expect(container.querySelector('.order-history-card')).toHaveTextContent('TB-221226-4821')
    expect(container.querySelector('.order-history-card')).toHaveTextContent('Чизбургер')
    expect(plain(container.querySelector('.order-history-card').textContent)).toContain('44 000 сум')

    fireEvent.click(screen.getByRole('button', { name: t('orderHistoryClear') }))
    expect(screen.getByText(t('orderHistoryEmpty'))).toBeInTheDocument()
    expect(container.querySelector('.order-history-card')).toBeNull()
  })
})
