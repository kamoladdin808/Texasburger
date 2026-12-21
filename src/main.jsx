import { startPreloader } from './preloader'
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Link, NavLink, Route, Routes, useLocation, useSearchParams } from 'react-router-dom'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { ArrowDownRight, ArrowLeft, ArrowRight, Check, ChevronRight, Clock, Globe, House, Info, Instagram, LayoutGrid, MapPin, Minus, Phone, Plus, ShoppingBag, Star, Trash2, X, UtensilsCrossed, ZoomIn } from 'lucide-react'
import { categories, products, extras, restaurantDetails } from './data'
import { formatMoney as money } from './locale'
import { copy, languages, languageIndex } from './copy'
import './style.css'
import './experience.css'
import './studio.css'
import { FoodGallery } from './gallery'
import { MotionDirector, DinerHero, DinerRibbon, FeatureCard } from './experience'
import { LiveMenu } from './live-menu'
import './live-menu.css'
import './bottom-nav.css'
import './footer.css'
import './home-interactions.css'
import { MenuCartSheet, MenuLanguageSheet } from './menu-sheets'
import { MenuFlight } from './menu-motion'
import { isProductAvailable, prefersReducedMotion } from './menu-utils'

const useLanguage = create(persist((set) => ({
  language: 'ru', setLanguage: (language) => set({ language })
}), { name: 'texas-language' }))
function useText() {
  const language = useLanguage((s) => s.language)
  const index = languageIndex[language] ?? 0
  return { language, t: (key) => copy[key]?.[index] ?? key, local: (values) => values[index] ?? values[0] }
}
const useCart = create(persist((set) => ({
  items: [],
  add: (id, quantity, selected = []) => set((state) => {
    const sorted = [...selected].sort()
    const key = id + ':' + sorted.join(',')
    const existing = state.items.find((item) => item.key === key)
    return { items: existing
      ? state.items.map((item) => item.key === key ? { ...item, quantity: item.quantity + quantity } : item)
      : [...state.items, { key, id, quantity, selected: sorted }] }
  }),
  change: (key, quantity) => set((state) => ({
    items: quantity <= 0 ? state.items.filter((item) => item.key !== key)
      : state.items.map((item) => item.key === key ? { ...item, quantity } : item)
  })),
  remove: (key) => set((state) => ({ items: state.items.filter((item) => item.key !== key) })),
  clear: () => set({ items: [] })
}), { name: 'texas-cart-v1' }))
const localizedDetail = (value, local) => Array.isArray(value) ? local(value) : value
const itemPrice = (product, selected) => product.price + extras.filter((e) => selected.includes(e.id)).reduce((sum, e) => sum + e.price, 0)
const img = (name) => '/images/' + name + '.jpg'
const nav = [['/', 'home'], ['/menu', 'menu'], ['/about', 'about'], ['/contact', 'contact']]

function Brand({ light = false }) {
  const { t } = useText()
  return <Link to="/" className={'brand ' + (light ? 'brand-light' : '')} aria-label={'Texas Burger — ' + t('home')}>
    <span className="brand-star" aria-hidden="true">★</span>
    <span className="brand-type"><strong>TEXAS</strong><small><i />BURGER<i /></small></span>
  </Link>
}
function Languages({ onChange }) {
  const { language, t } = useText()
  const setLanguage = useLanguage((s) => s.setLanguage)
  return <div className="languages" aria-label={t('language')}>
    {languages.map((lang) => <button key={lang} onClick={() => { setLanguage(lang); onChange?.(lang) }} lang={lang} aria-label={{ en: 'English', ru: 'Русский', uz: 'O‘zbekcha' }[lang]} aria-pressed={language === lang} className={language === lang ? 'selected' : ''}>{lang.toUpperCase()}</button>)}
  </div>
}
function Header() {
  const { t, language } = useText()
  const { pathname } = useLocation()
  const showCart = !/^\/(?:about|contact)\/?$/.test(pathname)
  const count = useCart((s) => s.items.reduce((n, item) => n + item.quantity, 0))
  const setLanguage = useLanguage(s => s.setLanguage)
  const [languageOpen, setLanguageOpen] = useState(false)
  return <>
    <header className="site-header">
      <div className="header-inner wrap">
        <Brand />
        <nav className="main-nav" aria-label={t('navigation')}>
          {nav.map(([path, label]) => <NavLink key={path} to={path} end={path === '/'}
            className={({ isActive }) => (label === 'menu' ? 'nav-menu ' : '') + (isActive ? 'active' : '')}>
            {label === 'menu' && <LayoutGrid size={16} />} {t(label)}
          </NavLink>)}
        </nav>
        <div className="header-actions">
          <div className="desktop-languages"><Languages /></div>
          <button className="mobile-language-button" type="button" aria-label={t('menuLanguage') + ', ' + language.toUpperCase()}
            aria-haspopup="dialog" onClick={() => setLanguageOpen(true)}>
            <Globe size={17} aria-hidden="true" /><span>{language.toUpperCase()}</span>
          </button>
          {showCart && <Link className="cart-link" to="/cart" aria-label={t('cart') + ', ' + count}>
            <ShoppingBag size={20} strokeWidth={1.8} /><span className="cart-label">{t('cart')}</span><b key={count} className="cart-count">{count}</b>
          </Link>}
        </div>
      </div>
    </header>
    {languageOpen && <MenuLanguageSheet t={t} language={language} languages={languages} Modal={Modal}
      onClose={() => setLanguageOpen(false)} onSelect={lang => { setLanguage(lang); setLanguageOpen(false) }} />}
  </>
}
const navIcons = { home: House, menu: LayoutGrid, about: Info, contact: MapPin }
function BottomNav() {
  const { t } = useText()
  const { pathname } = useLocation()
  const navRef = useRef(null)
  const selectionRef = useRef(null)
  const positioned = useRef(false)

  useLayoutEffect(() => {
    const element = navRef.current, selection = selectionRef.current
    if (!element || !selection) return
    const placeSelection = animate => {
      const active = element.querySelector('.bottom-nav-link.is-active:not(.bottom-nav-primary) .bottom-nav-icon')
      const link = active?.closest('.bottom-nav-link')
      if (!active?.offsetWidth || !element.offsetWidth || !link) {
        gsap.set(selection, { opacity: 0 })
        positioned.current = false
        return
      }
      const props = {
        x: link.offsetLeft + active.offsetLeft, y: link.offsetTop + active.offsetTop,
        width: active.offsetWidth, height: active.offsetHeight, opacity: 1
      }
      if (animate && positioned.current && !prefersReducedMotion()) {
        gsap.to(selection, { ...props, duration: .35, ease: 'power2.out', overwrite: true })
      } else {
        gsap.set(selection, props)
      }
      positioned.current = true
    }
    placeSelection(true)
    const resize = () => placeSelection(false)
    window.addEventListener('resize', resize)
    return () => {
      window.removeEventListener('resize', resize)
      gsap.killTweensOf(selection)
    }
  }, [pathname])

  return <nav className="bottom-nav" ref={navRef} aria-label={t('navigation')}>
    <svg className="bottom-nav-surface" viewBox="0 0 360 72" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <path vectorEffect="non-scaling-stroke" d="M25 .5 H128 C143 .5 148 5 155 18 C162 32 170 39 180 39 C190 39 198 32 205 18 C212 5 217 .5 232 .5 H335 Q359.5 .5 359.5 25 V47 Q359.5 71.5 335 71.5 H25 Q.5 71.5 .5 47 V25 Q.5 .5 25 .5Z" />
    </svg>
    <span className="bottom-nav-selection" ref={selectionRef} aria-hidden="true" />
    {nav.map(([path, label]) => {
      const Icon = navIcons[label]
      return <NavLink key={path} to={path} end={path === '/'}
        className={({ isActive }) => 'bottom-nav-link bottom-nav-' + label + (label === 'menu' ? ' bottom-nav-primary' : '') + (isActive ? ' is-active' : '')}>
        <span className="bottom-nav-icon"><Icon size={21} strokeWidth={1.8} aria-hidden="true" /></span>
        <span className="bottom-nav-label">{t(label)}</span>
      </NavLink>
    })}
  </nav>
}

function SocialLinks() {
  const { t } = useText()
  const channels = [['Instagram', restaurantDetails.instagram], ['Telegram', restaurantDetails.telegram]]
  return <div className="social-links">{channels.map(([name, url]) => url
    ? <a key={name} href={url} target="_blank" rel="noreferrer">{name}</a>
    : <span key={name}>{name}</span>)}
    {!channels.some(([, url]) => url) && <small>{t('pending')}</small>}
  </div>
}
function Footer() {
  const { t, local } = useText()
  const address = localizedDetail(restaurantDetails.address, local)
  const phone = restaurantDetails.phone
  return <footer className="site-footer">
    <div className="wrap footer-layout">
      <div className="footer-brand">
        <Brand light />
        <p className="footer-location">{t('eyebrow')}</p>
        <div className="footer-social">
          <h2>{t('social')}</h2>
          <SocialLinks />
        </div>
      </div>
      <div className="footer-contact">
        <h2>{t('contact')}</h2>
        <div className="footer-contact-item">
          <MapPin size={20} aria-hidden="true" />
          <div><strong>{t('address')}</strong><p>{address || t('pending')}</p></div>
        </div>
        <div className="footer-contact-item">
          <Phone size={19} aria-hidden="true" />
          <div><strong>{t('phone')}</strong><p>{phone
            ? <a href={'tel:' + phone.replace(/[^\d+]/g, '')}>{phone}</a>
            : t('pending')}</p></div>
        </div>
      </div>
    </div>
    <div className="wrap footer-bottom">
      <span className="footer-copyright">© {new Date().getFullYear()} {t('copyright')}</span>
    </div>
  </footer>
}
function ScrollReset() {
  const { pathname } = useLocation()
  const { language, t } = useText()
  useEffect(() => { window.scrollTo({ top: 0, behavior: 'instant' }) }, [pathname])
  useLayoutEffect(() => {
    document.documentElement.lang = language
    const pages = {
      '/': ['home', 'heroText'], '/menu': ['menu', 'menuSub'],
      '/about': ['about', 'storyText'], '/contact': ['contact', 'contactText'], '/cart': ['cart', 'cartMeta']
    }
    const [title, description] = pages[pathname.replace(/\/$/, '') || '/'] ?? ['notFound', 'notFoundText']
    document.title = 'Texas Burger · ' + t(title)
    document.querySelector('meta[name="description"]')?.setAttribute('content', t(description))
  }, [language, pathname])
  return null
}
function Eyebrow({ children, light = false }) {
  return <div className={'eyebrow ' + (light ? 'eyebrow-light' : '')}><span aria-hidden="true">★</span>{children}<i /></div>
}
function Stamp() {
  return <div className="stamp" aria-hidden="true"><span>TEXAS</span><b>★</b><small>BURGER</small></div>
}
function SectionHeading({ label, title, action }) {
  return <div className="section-heading"><div><Eyebrow>{label}</Eyebrow><h2>{title}</h2></div>{action}</div>
}
function Modal({ children, onClose, label, className = '' }) {
  const panel = useRef(null)
  const drag = useRef(null)
  const sheet = /\bmenu-[\w-]+-sheet\b/.test(className)
  const closeRef = useRef(onClose)
  closeRef.current = onClose
  const { t } = useText()
  useEffect(() => {
    const previous = document.activeElement
    const oldOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    panel.current?.focus()
    function keydown(event) {
      if (event.key === 'Escape') closeRef.current()
      if (event.key === 'Tab') {
        const els = [...panel.current.querySelectorAll('button:not([disabled]), a[href], input:not([disabled]), [tabindex="0"]')]
        if (!els.length) { event.preventDefault(); return }
        const first = els[0], last = els[els.length - 1]
        if (event.shiftKey && (document.activeElement === first || document.activeElement === panel.current || !panel.current.contains(document.activeElement))) { event.preventDefault(); last.focus() }
        else if (!event.shiftKey && (document.activeElement === last || document.activeElement === panel.current || !panel.current.contains(document.activeElement))) { event.preventDefault(); first.focus() }
      }
    }
    document.addEventListener('keydown', keydown)
    return () => { document.removeEventListener('keydown', keydown); document.body.style.overflow = oldOverflow; previous?.focus() }
  }, [])
  function dragStart(e) {
    if (e.button !== 0) return
    drag.current = { id: e.pointerId, y: e.clientY }
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  function dragMove(e) {
    if (drag.current?.id !== e.pointerId || !panel.current) return
    panel.current.style.translate = '0 ' + Math.max(0, e.clientY - drag.current.y) + 'px'
  }
  function dragEnd(e, cancelled = false) {
    if (drag.current?.id !== e.pointerId) return
    const distance = e.clientY - drag.current.y
    drag.current = null
    if (panel.current) panel.current.style.translate = ''
    if (!cancelled && distance > 70) onClose()
  }
  return <div className="modal-backdrop" onPointerDown={(e) => { if (e.target === e.currentTarget) onClose() }}>
    <div className={'modal-panel ' + className} ref={panel} role="dialog" aria-modal="true" aria-label={label} tabIndex={-1}>
      {sheet && <div className="menu-sheet-handle" aria-hidden="true" onPointerDown={dragStart} onPointerMove={dragMove}
        onPointerUp={e => dragEnd(e)} onPointerCancel={e => dragEnd(e, true)}><i /></div>}
      <button className="modal-close" onClick={onClose} aria-label={t('close')}><X size={21} /></button>{children}
    </div>
  </div>
}
function Stepper({ value, onChange, label, min = 1, canIncrease = true }) {
  const { t } = useText()
  return <div className="stepper" role="group" aria-label={label}>
    <button aria-label={t('decreaseQuantity')} disabled={value <= min} onClick={() => onChange(value - 1)}><Minus size={16} /></button>
    <span aria-live="polite">{value}</span>
    <button aria-label={t('increaseQuantity')} disabled={!canIncrease || value >= 99} onClick={() => onChange(value + 1)}><Plus size={16} /></button>
  </div>
}
function ProductModal({ product, onClose, onAdd, sheet = false, initialQuantity = 1 }) {
  const { t, local, language } = useText()
  const [quantity, setQuantity] = useState(initialQuantity)
  const [selected, setSelected] = useState([])
  const available = isProductAvailable(product)
  return <Modal onClose={onClose} label={local(product.name)} className={sheet ? "product-modal menu-toppings-sheet" : "product-modal"}>
    <img className="modal-image" src={img(product.image)} alt={local(product.name)} />
    <div className="modal-content">
      <Eyebrow>{t(product.category)}</Eyebrow>
      <h2>{local(product.name)}</h2><p>{local(product.desc)}</p>
      <strong className="modal-price">{money(itemPrice(product, selected), language)}</strong>
      {product.category === 'burgers' && <fieldset className="extras"><legend>{t('extras')}</legend>
        {extras.map((extra) => <label key={extra.id}><input type="checkbox" checked={selected.includes(extra.id)} onChange={() => setSelected((old) => old.includes(extra.id) ? old.filter((id) => id !== extra.id) : [...old, extra.id])} />
          <span>{local(extra.name)}</span><b>+{money(extra.price, language)}</b></label>)}
      </fieldset>}
      <div className="modal-quantity"><span>{t('quantity')}</span><Stepper value={quantity} onChange={setQuantity} label={t('quantity')} /></div>
      <button className="button button-red full" disabled={!available} onClick={() => { onAdd(product, quantity, selected); onClose() }}>{t(available ? 'add' : 'unavailable')} <ArrowRight size={19} /></button>
    </div>
  </Modal>
}
function Home({ onOpen, onAdd }) {
  const { t, local, language } = useText()
  const cartItems = useCart(s => s.items)
  const changeCart = useCart(s => s.change)
  const [storyPhoto, setStoryPhoto] = useState(false)
  return <>
    <DinerHero t={t} local={local} onOpen={onOpen} /><DinerRibbon t={t} />
    <section className="section favorites"><div className="wrap">
      <SectionHeading label={t('popularLabel')} title={t('popular')} action={<Link className="outline-link" to="/menu">{t('allMenu')} <ArrowRight size={18} /></Link>} />
      <div className="product-grid home-grid">{products.slice(0, 3).map((p, index) => <FeatureCard key={p.id} product={p} index={index} t={t} local={local} language={language} onOpen={onOpen} onAdd={onAdd} Stepper={Stepper} quantity={cartItems.find(item => item.key === p.id + ':' )?.quantity || 0} onQuantityChange={(product, value) => changeCart(product.id + ':', value)} />)}</div>
    </div></section>
    <section className="story-section"><div className="wrap story-grid">
      <button type="button" className="story-image home-story-photo" onClick={() => setStoryPhoto(true)} aria-label={t('altBurgersTable')}><img src={img('double-tray')} alt="" loading="lazy" /><span className="image-corner" /><span className="home-photo-zoom" aria-hidden="true"><ZoomIn size={21} /></span></button>
      <div className="story-copy"><Eyebrow>{t('storyLabel')}</Eyebrow><h2>{t('storyTitle')}</h2><p>{t('storyText')}</p><Link className="text-link" to="/about">{t('storyLink')} <ArrowRight size={18} /></Link></div>
    </div></section>
    <section className="offer"><div className="offer-photo" /><div className="wrap offer-inner">
      <div className="offer-copy"><Eyebrow light>{t('offerLabel')}</Eyebrow><h2>{t('offerTitle')}</h2><p>{t('offerText')}</p>
      <Link className="button button-cream" to="/menu?category=combos">{t('offerAction')} <ArrowRight size={19} /></Link></div>
    </div></section>
    <FoodGallery t={t} local={local} Modal={Modal} />
    <section className="contact-preview"><div className="wrap contact-preview-inner"><div><Eyebrow light>{t('contactLabel')}</Eyebrow><h2>{t('contactTitle')}</h2><p>{t('contactText')}</p><div className="preview-location"><MapPin size={17} />{localizedDetail(restaurantDetails.address, local) || t('address') + ' · ' + t('pending')}</div><SocialLinks /></div>
      <Link className="button button-cream" to="/contact">{t('contact')} <ArrowRight size={18} /></Link></div></section>
    {storyPhoto && <Modal onClose={() => setStoryPhoto(false)} label={t('altBurgersTable')} className="gallery-lightbox">
      <img src={img('double-tray')} alt={t('altBurgersTable')} />
    </Modal>}
  </>
}
function MenuPage({ onOpen, onAdd, overlayOpen, onDialog, badgePulse, badgeCount }) {
  const { t, local, language } = useText()
  const cartItems = useCart(s => s.items)
  const change = useCart(s => s.change)
  const [params, setParams] = useSearchParams()
  const category = categories.includes(params.get('category')) ? params.get('category') : 'all'
  function selectCategory(value, options = {}) {
    const next = new URLSearchParams(params)
    next.delete('dish')
    if (value === 'all') next.delete('category')
    else next.set('category', value)
    setParams(next, options)
  }
  return <LiveMenu t={t} local={local} category={category} selectCategory={selectCategory}
    onOpen={onOpen} onAdd={onAdd} Modal={Modal} Stepper={Stepper} overlayOpen={overlayOpen}
    language={language} HomeLink={Brand} Languages={Languages} cartCount={badgeCount} cartItems={cartItems}
    onCartChange={change} badgePulse={badgePulse} dishId={params.get('dish')} onDialog={onDialog} />
}
function MenuCartDialog({ onClose, onClear, onAdd }) {
  const { t, local, language } = useText()
  const { items, change } = useCart()
  return <MenuCartSheet onClose={onClose} onClear={onClear} onAdd={onAdd} items={items} change={change}
    getPrice={itemPrice} t={t} local={local} language={language} Modal={Modal} Stepper={Stepper} />
}
function CartPage() {
  const { t, local, language } = useText()
  const { items, change, remove, clear } = useCart()
  const [checkout, setCheckout] = useState(false)
  const total = items.reduce((sum, item) => {
    const product = products.find((p) => p.id === item.id)
    return sum + (product ? itemPrice(product, item.selected) * item.quantity : 0)
  }, 0)
  return <main className="page-section"><div className="wrap">
    <div className="page-intro"><div><Eyebrow>{t('cart')}</Eyebrow><h1>{t('cart')}</h1></div></div>
    {!items.length ? <div className="empty-state"><ShoppingBag size={38} /><h2>{t('empty')}</h2><p>{t('emptyText')}</p><Link className="button button-red" to="/menu">{t('explore')} <ArrowRight size={18} /></Link></div>
      : <div className="cart-layout"><div className="cart-items">
        {items.map((item) => {
          const product = products.find((p) => p.id === item.id)
          if (!product) return null
          return <article className="cart-item" key={item.key}>
            <img src={img(product.image)} alt={local(product.name)} />
            <div className="cart-item-info"><h2>{local(product.name)}</h2>
              {item.selected.length > 0 && <p>{extras.filter((e) => item.selected.includes(e.id)).map((e) => local(e.name)).join(', ')}</p>}
              <strong>{money(itemPrice(product, item.selected), language)}</strong>
              <button className="remove-link" onClick={() => remove(item.key)}><Trash2 size={15} />{t('remove')}</button>
            </div>
            <Stepper value={item.quantity} onChange={(n) => change(item.key, n)} label={t('quantity')} />
          </article>
        })}
        <div className="cart-actions"><Link className="text-link" to="/menu"><ArrowLeft size={17} />{t('continue')}</Link><button className="remove-link" onClick={clear}><Trash2 size={16} />{t('clear')}</button></div>
      </div><aside className="cart-summary"><div><span>{t('total')}</span><strong>{money(total, language)}</strong></div>
        <button className="button button-red full" onClick={() => setCheckout(true)}>{t('checkout')} <ArrowRight size={18} /></button>
        <p>{t('checkoutText')}</p></aside></div>}
    {checkout && <Modal label={t('checkout')} onClose={() => setCheckout(false)}><div className="modal-content"><Check size={32} /><h2>{t('checkout')}</h2><p>{t('checkoutText')}</p><button className="button button-red" onClick={() => setCheckout(false)}>{t('close')}</button></div></Modal>}
  </div></main>
}
function AboutPage() {
  const { t } = useText()
  return <main>
    <section className="about-hero"><div className="wrap about-hero-inner"><div><Eyebrow light>{t('aboutLabel')}</Eyebrow><h1>{t('aboutTitle')}</h1></div></div><img src={img('diner-interior')} alt={t('altInterior')} /></section>
    <div className="checker" aria-hidden="true" />
    <section className="story-section"><div className="wrap story-grid"><div className="story-image"><img src={img('double-tray')} alt={t('altBurgersTable')} loading="lazy" /></div>
      <div className="story-copy"><Eyebrow>{t('storyLabel')}</Eyebrow><h2>{t('storyTitle')}</h2><p>{t('storyText')}</p><Link className="text-link" to="/menu">{t('explore')} <ArrowRight size={18} /></Link></div></div></section>
    <section className="section"><div className="wrap"><SectionHeading label="Texas Burger" title={t('values')} />
      <div className="values-grid">{[UtensilsCrossed, Star, ShoppingBag].map((Icon, i) => <article key={i}><Icon size={28} /><h3>{t('value' + (i + 1))}</h3><p>{t('value' + (i + 1) + 'Text')}</p></article>)}</div>
    </div></section>
  </main>
}
function ContactPage() {
  const { t, local } = useText()
  const fields = [[MapPin, 'address'], [Phone, 'phone'], [Clock, 'hours']]
  return <main className="page-section"><div className="wrap">
    <div className="page-intro"><div><Eyebrow>{t('contactSub')}</Eyebrow><h1>{t('contactPage')}</h1></div></div>
    <div className="contact-grid"><div className="contact-details">
      {fields.map(([Icon, key]) => <div className="contact-row" key={key}><Icon size={23} /><div>
        <h2>{t(key)}</h2><p>{key === 'phone' && restaurantDetails.phone
          ? <a className="text-link" href={'tel:' + restaurantDetails.phone}>{restaurantDetails.phone}</a>
          : localizedDetail(restaurantDetails[key], local) || t('pending')}</p></div></div>)}
      <div className="contact-row"><Instagram size={23} /><div><h2>{t('social')}</h2><SocialLinks /></div></div>
    </div>{restaurantDetails.mapsEmbed
      ? <iframe className="map-embed" title={t('map')} src={restaurantDetails.mapsEmbed} loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen />
      : <div className="map-placeholder"><MapPin size={38} /><h2>{t('map')}</h2><p>{t('mapText')}</p></div>}
    </div>
  </div></main>
}function App() {

  const { pathname } = useLocation()
  const hasMounted = useRef(false)
  useLayoutEffect(() => {
    const firstMount = !hasMounted.current
    hasMounted.current = true
    let stop = startPreloader({ open: !firstMount })
    const onPageShow = event => {
      if (!event.persisted) return
      stop?.()
      stop = startPreloader()
    }
    window.addEventListener('pageshow', onPageShow)
    return () => {
      window.removeEventListener('pageshow', onPageShow)
      stop?.()
    }
  }, [pathname])
  const isMenu = /^\/menu\/?$/.test(pathname)
  const [product, setProduct] = useState(null)
  const [menuDialog, setMenuDialog] = useState(null)
  useEffect(() => { setMenuDialog(null) }, [pathname])
  function openProduct(item, quantity = 1) { setProduct({ item, quantity }) }
  const [toast, setToast] = useState(null)
  const [flights, setFlights] = useState([])
  const [badgePulse, setBadgePulse] = useState(0)
  const cartCount = useCart(s => s.items.reduce((n, item) => n + item.quantity, 0))
  const [badgeCount, setBadgeCount] = useState(cartCount)
  const timer = useRef(null)
  const hideTimer = useRef(null)
  const flightId = useRef(0)
  const add = useCart(s => s.add)
  const clear = useCart(s => s.clear)
  const setLanguage = useLanguage(s => s.setLanguage)
  const { t, local, language } = useText()
  function notify(type, product = null) {
    clearTimeout(timer.current); clearTimeout(hideTimer.current)
    setToast({ type, product, leaving: false })
    timer.current = setTimeout(() => {
      setToast(old => old && { ...old, leaving: true })
      hideTimer.current = setTimeout(() => setToast(null), 200)
    }, isMenu ? 1600 : 2100)
  }
  function addProduct(p, quantity = 1, selected = []) {
    if (!isProductAvailable(p)) return
    add(p.id, quantity, selected)
    notify('added', p)
    if (!isMenu || prefersReducedMotion()) return
    const source = document.querySelector('.live-cart-pill')?.getBoundingClientRect()
    const target = document.querySelector('.live-cart-button')?.getBoundingClientRect()
    if (!source || !target) return
    const center = r => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 })
    const flight = { id: ++flightId.current, image: p.image, from: center(source), to: center(target) }
    setFlights(old => [...old, flight])
  }
  function clearMenuCart() {
    clear()
    notify('cleared')
    setMenuDialog(null)
  }
  useEffect(() => {
    setFlights([]); setToast(null)
    clearTimeout(timer.current); clearTimeout(hideTimer.current)
  }, [pathname])
  useEffect(() => () => { clearTimeout(timer.current); clearTimeout(hideTimer.current) }, [])
  useEffect(() => {
    if (!flights.length || cartCount < badgeCount) setBadgeCount(cartCount)
  }, [cartCount, badgeCount, flights.length])

  return <><ScrollReset />{!isMenu && <><Header /><BottomNav /></>}<MotionDirector />
    <Routes>
      <Route path="/" element={<main><Home onOpen={openProduct} onAdd={addProduct} /></main>} />
      <Route path="/menu" element={<MenuPage onOpen={openProduct} onAdd={addProduct} overlayOpen={!!product || !!menuDialog} onDialog={setMenuDialog} badgePulse={badgePulse} badgeCount={badgeCount} />} />
      <Route path="/about" element={<AboutPage />} /><Route path="/contact" element={<ContactPage />} /><Route path="/cart" element={<CartPage />} />
      <Route path="*" element={<main className="page-section wrap"><h1>404</h1><p>{t('notFoundText')}</p><Link className="button button-red" to="/">{t('home')}</Link></main>} />
    </Routes>
    {!isMenu && <Footer />}
    {product && <ProductModal key={product.item.id} product={product.item} initialQuantity={product.quantity} sheet={isMenu} onClose={() => setProduct(null)} onAdd={addProduct} />}
    {isMenu && menuDialog === 'cart' && <MenuCartDialog onClose={() => setMenuDialog(null)} onClear={clearMenuCart} onAdd={addProduct} />}
    {isMenu && menuDialog === 'language' && <MenuLanguageSheet t={t} language={language} languages={languages}
      Modal={Modal} onClose={() => setMenuDialog(null)} onSelect={lang => { setLanguage(lang); setMenuDialog(null) }} />}
    {flights.map(flight => <MenuFlight key={flight.id} flight={flight}
      onLand={() => {
        setBadgeCount(useCart.getState().items.reduce((n, item) => n + item.quantity, 0))
        setBadgePulse(n => n + 1)
      }} onDone={id => setFlights(old => old.filter(f => f.id !== id))} />)}
    {toast && (isMenu ? <div className={'toast menu-toast' + (toast.leaving ? ' is-leaving' : '')} role="status">
      <Check size={18} />{toast.type === 'cleared' ? t('cartCleared') : t('addedDish').replace('{name}', local(toast.product.name))}
    </div> : <div className="toast" role="status"><Check size={18} />{t('added')}<Link to="/cart">{t('cart')} <ChevronRight size={15} /></Link></div>)}
  </>
}
createRoot(document.getElementById('root')).render(<BrowserRouter><App /></BrowserRouter>)
