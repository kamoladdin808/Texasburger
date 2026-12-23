import React, { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Check, Share2, X } from 'lucide-react'
import gsap from 'gsap'
import { findProduct, weeklyDrop } from './data'
import { AnimatedMoney, useReducedMotion } from './menu-motion'
import { isProductAvailable } from './menu-utils'
import { cartLineDetails, isLineAvailable } from './cart-utils'
import { getDropHeadroom, getDropState } from './drop-utils'
import { DishView, SheetTitle, linePicture } from './dish-stage'
import { sheetLooks } from './menu-looks'

export function CartLine({ item, product, price, t, local, language, change, onAdd, Stepper }) {
  const line = useRef(null)
  const closing = useRef(false)
  const tween = useRef(null)
  const reduced = useReducedMotion()
  const details = cartLineDetails(item, t, local), available = isLineAvailable(item)
  const canIncrease = isProductAvailable(product) &&
    (product.id !== weeklyDrop.id || item.quantity < getDropHeadroom(getDropState()))
  useEffect(() => () => tween.current?.kill(), [])
  function setQuantity(quantity) {
    if (quantity > item.quantity && onAdd) { onAdd(product, 1, item.selected); return }
    if (quantity > 0) { change(item.key, quantity); return }
    if (closing.current) return
    closing.current = true
    if (reduced || !line.current) { change(item.key, 0); return }
    tween.current = gsap.to(line.current, {
      height: 0, opacity: 0, paddingTop: 0, paddingBottom: 0, borderBottomWidth: 0,
      duration: 0.22, ease: 'power2.inOut', onComplete: () => change(item.key, 0)
    })
  }
  return <article className={'menu-cart-item' + (available ? '' : ' is-out')} ref={line}>
    <img src={linePicture(item)} alt="" />
    <div className="menu-cart-item-info">
      <h3>{local(product.name)}</h3>
      {details.length > 0 && <p>{details.join(', ')}</p>}
      <strong>{!available && t('unavailable') + ' · '}<AnimatedMoney value={price * item.quantity} language={language} /></strong>
    </div>
    <button type="button" className="menu-cart-remove" aria-label={t('remove') + ': ' + local(product.name)} onClick={() => setQuantity(0)}><X size={20} aria-hidden="true" /></button>
    <Stepper value={item.quantity} min={0} onChange={setQuantity} label={t('quantity')} canIncrease={canIncrease} />
  </article>
}

export function MenuCartSheet({ onClose, onClear, onAdd, items, change, getPrice, t, local, language, Modal, Stepper }) {
  const total = items.reduce((sum, item) => {
    const product = findProduct(item.id)
    return sum + (product ? getPrice(product, item.selected) * item.quantity : 0)
  }, 0)
  if (!items.length) return <Modal onClose={onClose} label={t('cart')} look={sheetLooks.empty} className="menu-cart-sheet is-empty">
    <DishView dishes={[{ id: 'double-cheeseburger' }]} />
    <div className="modal-content">
      <SheetTitle>{t('empty')}</SheetTitle>
      <p className="sheet-desc">{t('emptyText')}</p>
    </div>
    <div className="sheet-foot"><button type="button" className="sheet-button" onClick={onClose}><span>{t('explore')}</span><ArrowRight size={22} aria-hidden="true" /></button></div>
  </Modal>
  return <Modal onClose={onClose} label={t('cart')} look={sheetLooks.cart} className="menu-cart-sheet">
    <div className="modal-content">
      <SheetTitle>{t('cart')}</SheetTitle>
      <div className="menu-cart-items">{items.map(item => {
        const product = findProduct(item.id)
        return product && <CartLine key={item.key} item={item} product={product}
          price={getPrice(product, item.selected)} t={t} local={local} language={language} change={change} onAdd={onAdd} Stepper={Stepper} />
      })}</div>
      <button type="button" className="menu-clear" onClick={onClear}>{t('clearOrder')}</button>
    </div>
    <div className="sheet-foot">
      <div className="menu-cart-total"><span>{t('total')}</span><strong><AnimatedMoney value={total} language={language} /></strong></div>
      <Link className="sheet-button" to="/cart" onClick={onClose}><span>{t('checkoutCart')}</span></Link>
    </div>
  </Modal>
}

export function ShareDish({ product, t, local, compact = false }) {
  const [message, setMessage] = useState('')
  async function share() {
    const url = new URL('/menu', window.location.origin)
    url.searchParams.set('category', product.category)
    url.searchParams.set('dish', product.id)
    if (navigator.share) {
      try { await navigator.share({ title: local(product.name), url: url.href }); return }
      catch (error) { if (error.name === 'AbortError') return }
    }
    try {
      if (!navigator.clipboard?.writeText) throw Error('Clipboard unavailable')
      await navigator.clipboard.writeText(url.href)
      setMessage(t('linkCopied'))
    } catch {
      const field = document.createElement('textarea')
      field.value = url.href
      field.style.position = 'fixed'
      field.style.opacity = '0'
      document.body.appendChild(field)
      const previous = document.activeElement
      field.select()
      let copied = false
      try { copied = document.execCommand('copy') } catch {} finally { field.remove(); previous?.focus() }
      setMessage(t(copied ? 'linkCopied' : 'copyFailed'))
    }
  }
  return <p className="dish-share"><button type="button" onClick={share} aria-label={t('share')}><Share2 size={compact ? 19 : 16} aria-hidden="true" />{!compact && t('share')}</button>
    {message && <span role="status">{message}</span>}</p>
}

export function MenuLanguageSheet({ t, language, languages, onSelect, Modal, onClose }) {
  const names = { en: 'English', ru: 'Русский', uz: 'O‘zbekcha' }
  return <Modal onClose={onClose} label={t('menuLanguage')} look={sheetLooks.language} className="menu-language-sheet">
    <div className="modal-content">
      <p className="sheet-lead">{t('menuLanguage')}</p>
      <div className="menu-language-options">
        {languages.map(lang => <button key={lang} className={language === lang ? 'active' : ''}
          lang={lang} aria-label={names[lang]} aria-pressed={language === lang} onClick={() => onSelect(lang)}>
          <span className="heavy">{names[lang]}</span>{language === lang && <Check size={34} strokeWidth={3} aria-hidden="true" />}
        </button>)}
      </div>
    </div>
  </Modal>
}

