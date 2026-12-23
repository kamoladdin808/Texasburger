import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight, Banknote, Clock, Copy, CreditCard, MapPin, Phone, Store, Trash2, Truck
} from 'lucide-react'
import { findProduct, restaurantDetails } from './data'
import { cartLineDetails, cartLinePrice, isLineAvailable } from './cart-utils'
import { SheetTitle } from './dish-stage'
import { sheetLooks } from './menu-looks'
import { formatMoney as money } from './locale'
import { deliveryTexts } from './delivery-terms'
import {
  buildOrderMessage, clearOrders, createOrderNumber, loadOrders, orderTotal, telUrl, validateOrder
} from './order-utils'

async function copyText(text) {
  try {
    if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable')
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    const field = document.createElement('textarea')
    field.value = text
    field.setAttribute('readonly', '')
    field.style.position = 'fixed'
    field.style.opacity = '0'
    document.body.appendChild(field)
    const previous = document.activeElement
    field.select()
    let copied = false
    try { copied = document.execCommand('copy') } catch { /* copy is not available */ } finally { field.remove(); previous?.focus() }
    return copied
  }
}

function OrderSuccess({ t, language, order, copyState, onCopy, onClose }) {
  return <div className="order-success">
    <SheetTitle>{t('orderSuccessTitle')}</SheetTitle>
    <p className="sheet-desc">{t('orderSuccessText').replace('{number}', order.number)}</p>
    <div className="order-receipt">
      <div className="order-receipt-head"><strong>{order.number}</strong><b>{money(order.total, language)}</b></div>
      <ul>
        {order.items.map((item, index) => <li key={item.id + ':' + index}>
          <span>{item.quantity} × {item.name}{item.details && <small>{item.details}</small>}</span>
          <b>{money(item.price * item.quantity, language)}</b>
        </li>)}
      </ul>
      <dl>
        <div><dt>{t('checkoutName')}</dt><dd>{order.name}</dd></div>
        <div><dt>{t('checkoutPhone')}</dt><dd>{order.phone}</dd></div>
        <div><dt>{t('checkoutMethod')}</dt><dd>{t(order.method)}</dd></div>
        {order.method === 'delivery' && order.address && <div><dt>{t('address')}</dt><dd>{order.address}</dd></div>}
        <div><dt>{t('payment')}</dt><dd>{t(order.payment === 'card' ? 'paymentCard' : 'paymentCash')}</dd></div>
        {order.comment && <div><dt>{t('orderComment')}</dt><dd>{order.comment}</dd></div>}
      </dl>
    </div>
    <div className="order-actions">
      <a className="sheet-button" href={telUrl()}><Phone size={19} aria-hidden="true" />{t('orderCall')}</a>
      <button type="button" className="sheet-button is-line" onClick={onCopy}><Copy size={17} aria-hidden="true" />{t('orderCopy')}</button>
      <p className={'order-copy-status' + (copyState === 'failed' ? ' is-error' : '')} role="status">
        {copyState === 'copied' && t('orderCopied')}
        {copyState === 'failed' && t('orderCopyFailed')}
      </p>
    </div>
    <Link className="order-new-link" to="/menu" onClick={onClose}>{t('orderNew')} <ArrowRight size={17} aria-hidden="true" /></Link>
  </div>
}

export function CheckoutSheet({ t, local, language, Modal, items, onClose, onPlaced }) {
  const [fields, setFields] = useState({ name: '', phone: '', method: 'delivery', address: '', comment: '', payment: 'cash' })
  const [errors, setErrors] = useState({ name: false, phone: false, address: false })
  const [order, setOrder] = useState(null)
  const [copyState, setCopyState] = useState('')
  const [blocked, setBlocked] = useState(false)
  const content = useRef(null)
  // The form was scrolled down to its button; the receipt is read from the top.
  useEffect(() => { if (order) content.current?.closest('.modal-panel')?.scrollTo?.({ top: 0, behavior: 'instant' }) }, [order])

  const lines = useMemo(() => items.map((item) => {
    const product = findProduct(item.id)
    if (!product) return null
    return {
      id: item.id, name: local(product.name), details: cartLineDetails(item, t, local).join(', '),
      quantity: item.quantity, price: cartLinePrice(item.id, item.selected)
    }
  }).filter(Boolean), [items, t, local])
  const total = orderTotal(lines)
  const terms = deliveryTexts(t, language)

  function update(field, value) {
    setFields((old) => ({ ...old, [field]: value }))
    if (field === 'name' || field === 'phone' || field === 'address') {
      setErrors((old) => (old[field] ? { ...old, [field]: false } : old))
    }
    if (field === 'method' && value === 'pickup') setErrors((old) => ({ ...old, address: false }))
  }

  function submit(event) {
    event.preventDefault()
    const result = validateOrder(fields)
    setErrors(result.errors)
    // The combo can end or a dish run out while the form is being filled in.
    const closed = !items.length || !items.every((item) => isLineAvailable(item))
    setBlocked(closed)
    if (!result.valid || closed) return
    const created = {
      number: createOrderNumber(),
      createdAt: new Date().toISOString(),
      name: result.name,
      phone: result.phone,
      method: result.method,
      address: result.address,
      comment: result.comment,
      payment: fields.payment === 'card' ? 'card' : 'cash',
      items: lines,
      total
    }
    setOrder(created)
    setCopyState('')
    onPlaced(created)
  }

  async function copyOrder() {
    if (!order) return
    setCopyState((await copyText(buildOrderMessage(order))) ? 'copied' : 'failed')
  }

  const address = local(restaurantDetails.address)
  const hours = local(restaurantDetails.hours)

  return <Modal onClose={onClose} label={t('checkoutTitle')} look={order ? sheetLooks.done : sheetLooks.checkout} className="checkout-sheet">
    <div className="modal-content checkout-content" ref={content}>
      {order
        ? <OrderSuccess t={t} language={language} order={order} copyState={copyState} onCopy={copyOrder} onClose={onClose} />
        : <>
          <SheetTitle>{t('checkoutTitle')}</SheetTitle>
          <p className="sheet-desc">{t('checkoutIntro')}</p>
          <form className="checkout-form" onSubmit={submit} noValidate>
            <div className="checkout-field">
              <label htmlFor="checkout-name">{t('checkoutName')}</label>
              <input id="checkout-name" name="name" maxLength={60} autoComplete="name" value={fields.name}
                onChange={(event) => update('name', event.target.value)} placeholder={t('checkoutNamePlaceholder')}
                aria-invalid={errors.name} aria-describedby={errors.name ? 'checkout-name-error' : undefined} />
              {errors.name && <p className="checkout-error" id="checkout-name-error" role="alert">{t('errorName')}</p>}
            </div>
            <div className="checkout-field">
              <label htmlFor="checkout-phone">{t('checkoutPhone')}</label>
              <input id="checkout-phone" name="phone" maxLength={24} type="tel" inputMode="tel" autoComplete="tel" value={fields.phone}
                onChange={(event) => update('phone', event.target.value)} placeholder={t('checkoutPhonePlaceholder')}
                aria-invalid={errors.phone} aria-describedby={errors.phone ? 'checkout-phone-error' : undefined} />
              {errors.phone && <p className="checkout-error" id="checkout-phone-error" role="alert">{t('errorPhone')}</p>}
            </div>
            <fieldset className="checkout-field checkout-choice-group">
              <legend>{t('checkoutMethod')}</legend>
              <div className="checkout-choice-row">
                <label className={fields.method === 'delivery' ? 'is-checked' : ''}>
                  <input type="radio" name="method" value="delivery" checked={fields.method === 'delivery'} onChange={() => update('method', 'delivery')} />
                  <Truck size={17} aria-hidden="true" /><span>{t('delivery')}</span>
                </label>
                <label className={fields.method === 'pickup' ? 'is-checked' : ''}>
                  <input type="radio" name="method" value="pickup" checked={fields.method === 'pickup'} onChange={() => update('method', 'pickup')} />
                  <Store size={17} aria-hidden="true" /><span>{t('pickup')}</span>
                </label>
              </div>
            </fieldset>
            {fields.method === 'delivery'
              ? <>
                <div className="checkout-field">
                  <label htmlFor="checkout-address">{t('deliveryAddress')}</label>
                  <input id="checkout-address" name="address" maxLength={200} autoComplete="street-address" value={fields.address}
                    onChange={(event) => update('address', event.target.value)} placeholder={t('deliveryAddressPlaceholder')}
                    aria-invalid={errors.address} aria-describedby={errors.address ? 'checkout-address-error' : undefined} />
                  {errors.address && <p className="checkout-error" id="checkout-address-error" role="alert">{t('errorAddress')}</p>}
                </div>
                <p className="checkout-hint"><Clock size={15} aria-hidden="true" /><span>{terms.time}. {terms.price} {t('deliverySeparate')}</span></p>
              </>
              : <p className="checkout-hint"><MapPin size={15} aria-hidden="true" />{t('pickupNote').replace('{address}', address).replace('{hours}', hours)}</p>}
            <fieldset className="checkout-field checkout-choice-group">
              <legend>{t('payment')}</legend>
              <div className="checkout-choice-row checkout-choice-stack">
                <label className={fields.payment === 'cash' ? 'is-checked' : ''}>
                  <input type="radio" name="payment" value="cash" checked={fields.payment === 'cash'} onChange={() => update('payment', 'cash')} />
                  <Banknote size={17} aria-hidden="true" /><span>{t('paymentCash')}</span>
                </label>
                <label className={fields.payment === 'card' ? 'is-checked' : ''}>
                  <input type="radio" name="payment" value="card" checked={fields.payment === 'card'} onChange={() => update('payment', 'card')} />
                  <CreditCard size={17} aria-hidden="true" /><span>{t('paymentCard')}</span>
                </label>
              </div>
            </fieldset>
            <div className="checkout-field">
              <label htmlFor="checkout-comment">{t('orderComment')} <small>({t('optional')})</small></label>
              <textarea id="checkout-comment" name="comment" maxLength={400} rows={2} value={fields.comment}
                onChange={(event) => update('comment', event.target.value)} placeholder={t('orderCommentPlaceholder')} />
            </div>
            <div className="checkout-summary">
              <span className="checkout-summary-title">{t('orderItems')}</span>
              <ul>
                {lines.map((line, index) => <li key={line.id + ':' + index}>
                  <span>{line.quantity} × {line.name}{line.details && <small>{line.details}</small>}</span>
                  <b>{money(line.price * line.quantity, language)}</b>
                </li>)}
              </ul>
              <div className="checkout-total"><span>{t('total')}</span><strong>{money(total, language)}</strong></div>
            </div>
            {blocked && <p className="checkout-error" role="alert">{t('cartBlocked')}</p>}
            <button type="submit" className="sheet-button"><span>{t('checkoutSubmit')}</span><ArrowRight size={22} aria-hidden="true" /></button>
            <p className="checkout-note">{t('checkoutNote')}</p>
          </form>
        </>}
    </div>
  </Modal>
}

const dateLocales = { ru: 'ru-RU', en: 'en-GB', uz: 'uz-Latn-UZ' }

function formatOrderDate(value, language) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  try {
    return new Intl.DateTimeFormat(dateLocales[language] ?? 'ru-RU', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }).format(date)
  } catch {
    return date.toLocaleString()
  }
}

export function OrderHistory({ t, language, refresh = 0 }) {
  const [orders, setOrders] = useState(() => loadOrders())
  useEffect(() => { setOrders(loadOrders()) }, [refresh])

  function clearHistory() {
    clearOrders()
    setOrders([])
  }

  return <section className="order-history" aria-label={t('orderHistory')}>
    <div className="order-history-head">
      <div>
        <h2 className="heavy">{t('orderHistory')}</h2>
        <p>{orders.length ? t('orderHistoryNote') : t('orderHistoryEmpty')}</p>
      </div>
      {orders.length > 0 && <button type="button" className="order-history-clear" onClick={clearHistory}><Trash2 size={15} aria-hidden="true" />{t('orderHistoryClear')}</button>}
    </div>
    {orders.length > 0 && <div className="order-history-list">
      {orders.map((order) => <article className="order-history-card" key={order.number}>
        <header>
          <div><strong>{order.number}</strong><small>{formatOrderDate(order.createdAt, language)}</small></div>
          <b>{money(order.total, language)}</b>
        </header>
        <p className="order-history-items">{order.items.map((item) => item.quantity + ' × ' + item.name).join(', ')}</p>
        <p className="order-history-meta">
          {t(order.method)}{order.method === 'delivery' && order.address ? ' · ' + order.address : ''} · {t(order.payment === 'card' ? 'paymentCard' : 'paymentCash')} · {t('orderStatusPlaced')}
        </p>
        <footer>
          <a href={telUrl()}><Phone size={15} aria-hidden="true" />{t('call')}</a>
        </footer>
      </article>)}
    </div>}
  </section>
}
