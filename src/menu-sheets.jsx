import React, { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Share2, Trash2 } from 'lucide-react'
import gsap from 'gsap'
import { products, extras } from './data'
import { AnimatedMoney, useReducedMotion } from './menu-motion'
import { isProductAvailable } from './menu-utils'

function CartLine({ item, product, price, t, local, language, change, onAdd, Stepper }) {
  const line = useRef(null)
  const closing = useRef(false)
  const tween = useRef(null)
  const reduced = useReducedMotion()
  useEffect(() => () => tween.current?.kill(), [])
  function setQuantity(quantity) {
    if (quantity > item.quantity) { onAdd(product, 1, item.selected); return }
    if (quantity > 0) { change(item.key, quantity); return }
    if (closing.current) return
    closing.current = true
    if (reduced || !line.current) { change(item.key, 0); return }
    tween.current = gsap.to(line.current, {
      height: 0, opacity: 0, paddingTop: 0, paddingBottom: 0, borderBottomWidth: 0,
      duration: 0.22, ease: 'power2.inOut', onComplete: () => change(item.key, 0)
    })
  }
  return <article className="menu-cart-item" ref={line}>
    <img src={'/images/' + product.image + '.jpg'} alt="" />
    <div className="menu-cart-item-info">
      <h3>{local(product.name)}</h3>
      {item.selected.length > 0 && <p>{extras.filter(e => item.selected.includes(e.id)).map(e => local(e.name)).join(', ')}</p>}
      <strong><AnimatedMoney value={price * item.quantity} language={language} /></strong>
    </div>
    <Stepper value={item.quantity} min={0} onChange={setQuantity} label={t('quantity')} canIncrease={isProductAvailable(product)} />
  </article>
}

export function MenuCartSheet({ onClose, onClear, onAdd, items, change, getPrice, t, local, language, Modal, Stepper }) {
  const total = items.reduce((sum, item) => {
    const product = products.find(p => p.id === item.id)
    return sum + (product ? getPrice(product, item.selected) * item.quantity : 0)
  }, 0)
  return <Modal onClose={onClose} label={t('cart')} className="menu-cart-sheet">
    <div className="modal-content">
      <h2>{t('cart')}</h2>
      {!items.length ? <p className="menu-cart-empty">{t('empty')}</p> :
        <div className="menu-cart-items">{items.map(item => {
          const product = products.find(p => p.id === item.id)
          return product && <CartLine key={item.key} item={item} product={product}
            price={getPrice(product, item.selected)} t={t} local={local} language={language} change={change} onAdd={onAdd} Stepper={Stepper} />
        })}</div>}
      <div className="menu-cart-total"><span>{t('total')}</span><strong><AnimatedMoney value={total} language={language} /></strong></div>
      <button className="menu-clear" aria-label={t('clearOrder')} disabled={!items.length} onClick={onClear}><Trash2 size={16} />{t('clearOrder')}</button>
      {items.length
        ? <Link className="button button-red full" to="/cart" onClick={onClose}>{t('checkoutCart')} <ArrowRight size={18} /></Link>
        : <button className="button button-red full" aria-label={t('checkoutCart')} disabled>{t('checkoutCart')}</button>}
    </div>
  </Modal>
}

export function MenuDetailsSheet({ product, t, local, Modal, onClose }) {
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
  return <Modal onClose={onClose} label={t('menuDetails')} className="menu-details-sheet">
    <div className="modal-content">
      <div className="menu-details-heading">
        <h2>{local(product.name)}</h2>
        <button className="menu-share" onClick={share} aria-label={t('share')}><Share2 size={19} /></button>
      </div>
      <p>{local(product.desc)}</p>
      {product.availableUntil && <p className="menu-served-until">{t('servedUntil').replace('{time}', product.availableUntil)}</p>}
      {message && <p role="status" className="menu-share-message">{message}</p>}
    </div>
  </Modal>
}

export function MenuLanguageSheet({ t, language, languages, onSelect, Modal, onClose }) {
  const names = { en: 'English', ru: 'Русский', uz: 'O‘zbekcha' }
  return <Modal onClose={onClose} label={t('menuLanguage')} className="menu-language-sheet">
    <div className="modal-content">
      <h2>{t('menuLanguage')}</h2>
      <div className="menu-language-options">
        {languages.map(lang => <button key={lang} className={language === lang ? 'active' : ''}
          lang={lang} aria-label={names[lang]} aria-pressed={language === lang} onClick={() => onSelect(lang)}>
          <span>{names[lang]}</span><b>{lang.toUpperCase()}</b>
        </button>)}
      </div>
    </div>
  </Modal>
}

