import React, { Suspense, lazy, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { loaderDone, loaderStep } from './loader'
import { BrowserRouter, Link, NavLink, Route, Routes, useLocation, useSearchParams } from 'react-router-dom'
import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { ArrowLeft, ArrowRight, Burger, Check, ChevronRight, Flame, Globe, House, Instagram, MapPin, Minus, Plus, ShoppingBag, X } from './icons'
import { categories, extras, restaurantDetails, findProduct, weeklyDrop } from './data'
import { formatMoney as money } from './locale'
import { copy, languages, languageIndex } from './copy'
import './style.css'
import './site-pages.css'
import './site.css'
import './home.css'
import './about.css'
import './contact.css'
import './story.css'
import './menu.css'
import './sheets.css'
import './screens.css'
import { CartLine, MenuCartSheet, MenuLanguageSheet, ShareDish } from './menu-sheets'
import { AnimatedMoney, MenuFlight } from './menu-motion'
import { DishView, SheetTitle, dishOfLine, pictureOf } from './dish-stage'
import { lookOf, sheetLooks } from './menu-looks'
import { BuilderSheet, DropSheet } from './menu-features'
import { MAX_QUANTITY, cartLineKey, cartLinePrice, cleanCart, isLineAvailable } from './cart-utils'
import { getDropHeadroom, getDropState } from './drop-utils'
import { isProductAvailable, prefersReducedMotion } from './menu-utils'
import { CheckoutSheet, OrderHistory } from './checkout'
import { addOrder } from './order-utils'
import { playIcons, startLiveIcons } from './live-icons'
import { canPlayStage, isWeak } from './device'
import { ErrorBoundary } from './error-boundary'

// Every page is its own file. The one being opened starts loading at once, together with the 3D burger.
const pages = {
  '/': () => import('./home'), '/menu': () => import('./live-menu'),
  '/about': () => import('./about'), '/contact': () => import('./contact')
}
const Home = lazy(() => pages['/']().then((page) => ({ default: page.Home })))
const LiveMenu = lazy(() => pages['/menu']().then((page) => ({ default: page.LiveMenu })))
const AboutPage = lazy(() => pages['/about']().then((page) => ({ default: page.AboutPage })))
const ContactPage = lazy(() => pages['/contact']().then((page) => ({ default: page.ContactPage })))
// The rest is fetched in advance, one file at a time, so that a page opens at once.
const scenes = { '/menu': () => import('./menu-scene'), '/about': () => import('./about-scene'), '/contact': () => import('./contact-scene') }
const fetchPage = (path) => Promise.all([pages[path]?.(), canPlayStage() && scenes[path]?.()]).catch(() => {})
const fetchRest = async () => { for (const path of Object.keys(pages)) await fetchPage(path) }
const firstPage = pages[window.location.pathname.replace(/\/$/, '') || '/']
if (firstPage) {
  firstPage().catch(() => {})
  if (canPlayStage()) import('./burger-model').then((model) => model.loadBurger()).catch(() => {})
}
// After an update of the site an open tab asks for files that are gone: one reload brings the new ones.
window.addEventListener('vite:preloadError', () => {
  if (!navigator.onLine) return // a reload would throw the guest out of the site
  try {
    if (Date.now() - Number(sessionStorage.getItem('texas-reload')) < 60000) return
    sessionStorage.setItem('texas-reload', String(Date.now()))
    window.location.reload()
  } catch { /* storage disabled: the error page offers a reload */ }
})

// The browser's storage can be full or forbidden: the site then simply forgets, but keeps working.
const storage = createJSONStorage(() => ({
  getItem: (key) => { try { return localStorage.getItem(key) } catch { return null } },
  setItem: (key, value) => { try { localStorage.setItem(key, value) } catch { /* not kept */ } },
  removeItem: (key) => { try { localStorage.removeItem(key) } catch { /* not kept */ } }
}))
const useLanguage = create(persist((set) => ({
  language: 'ru', setLanguage: (language) => set({ language })
}), {
  name: 'texas-language',
  storage,
  merge: (saved, state) => ({ ...state, language: languages.includes(saved?.language) ? saved.language : 'ru' })
}))
function useText() {
  const language = useLanguage((s) => s.language)
  const index = languageIndex[language] ?? 0
  return { language, t: (key) => copy[key]?.[index] ?? key, local: (values) => values[index] ?? values[0] }
}
const useCart = create(persist((set) => ({
  items: [],
  add: (id, quantity, selected = []) => set((state) => {
    const sorted = [...selected].sort()
    const key = cartLineKey(id, sorted)
    const existing = state.items.find((item) => item.key === key)
    return { items: existing
      ? state.items.map((item) => item.key === key ? { ...item, quantity: Math.min(MAX_QUANTITY, item.quantity + quantity) } : item)
      : [...state.items, { key, id, quantity, selected: sorted }] }
  }),
  change: (key, quantity) => set((state) => ({
    items: quantity <= 0 ? state.items.filter((item) => item.key !== key)
      : state.items.map((item) => item.key === key ? { ...item, quantity } : item)
  })),
  remove: (key) => set((state) => ({ items: state.items.filter((item) => item.key !== key) })),
  clear: () => set({ items: [] })
}), {
  name: 'texas-cart-v1',
  storage,
  version: 2,
  // Drop lines left over from the previous demo menu when the menu changes.
  migrate: (persisted) => persisted,
  merge: (persisted, state) => ({ ...state, items: cleanCart(persisted?.items) })
}))
// Another tab changed the cart or the language: this one follows, or it would overwrite the order with its old copy.
window.addEventListener('storage', ({ key, newValue }) => {
  if (newValue && key === 'texas-cart-v1') useCart.persist.rehydrate()
  if (newValue && key === 'texas-language') useLanguage.persist.rehydrate()
})
const localizedDetail = (value, local) => Array.isArray(value) ? local(value) : value
const itemPrice = (product, selected) => cartLinePrice(product.id, selected)
const nav = [['/', 'home'], ['/menu', 'menu'], ['/about', 'about'], ['/contact', 'contact']]

function Brand({ light = false }) {
  const { t } = useText()
  return <Link to="/" className={'brand ' + (light ? 'brand-light' : '')} aria-label={'Texas Burger — ' + t('home')}>
    Texas Burger
  </Link>
}
function Languages({ onChange }) {
  const { language, t } = useText()
  const setLanguage = useLanguage((s) => s.setLanguage)
  return <div className="languages" aria-label={t('language')}>
    {languages.map((lang) => <button key={lang} onClick={() => { setLanguage(lang); onChange?.(lang) }} lang={lang} aria-label={{ en: 'English', ru: 'Русский', uz: 'O‘zbekcha' }[lang]} aria-pressed={language === lang} className={language === lang ? 'selected' : ''}>{lang.toUpperCase()}</button>)}
  </div>
}
function Header({ onCart }) {
  const { t, language } = useText()
  const { pathname } = useLocation()
  const showCart = !/^\/(?:about|contact)\/?$/.test(pathname)
  const count = useCart((s) => s.items.reduce((n, item) => n + item.quantity, 0))
  const setLanguage = useLanguage(s => s.setLanguage)
  const [languageOpen, setLanguageOpen] = useState(false)
  const bag = useRef(null), counted = useRef(count)
  useEffect(() => { // the bag catches the dish when it lands
    if (count <= counted.current) { counted.current = count; return }
    counted.current = count
    const landing = setTimeout(() => playIcons(bag.current), 550)
    return () => clearTimeout(landing)
  }, [count])
  return <>
    <header className={'site-header' + (pathname === '/' ? ' is-home' : /^\/cart\/?$/.test(pathname) ? (count ? ' is-cart' : ' is-cart is-bare') : /^\/(?:about|contact|menu)\/?$/.test(pathname) ? ' is-dark' : '')}>
      <div className="header-inner wrap">
        <Brand />
        <nav className="main-nav" aria-label={t('navigation')}>
          {nav.map(([path, label]) => <NavLink key={path} to={path} end={path === '/'} onPointerEnter={() => fetchPage(path)}
            className={({ isActive }) => isActive ? 'active' : ''}>{t(label)}
          </NavLink>)}
        </nav>
        <div className="header-actions">
          <div className="desktop-languages"><Languages /></div>
          <button className="mobile-language-button" type="button" aria-label={t('menuLanguage') + ', ' + language.toUpperCase()}
            aria-haspopup="dialog" onClick={() => setLanguageOpen(true)}>
            <Globe size={17} aria-hidden="true" /><span>{language.toUpperCase()}</span>
          </button>
          {showCart && <Link className="cart-link" to="/cart" ref={bag} aria-label={t('cart') + ', ' + count}
            onClick={onCart && (e => { e.preventDefault(); onCart() })}>
            <ShoppingBag size={20} strokeWidth={1.8} /><span className="cart-label">{t('cart')}</span><b key={count} className="cart-count">{count}</b>
          </Link>}
        </div>
      </div>
    </header>
    {languageOpen && <MenuLanguageSheet t={t} language={language} languages={languages} Modal={Modal}
      onClose={() => setLanguageOpen(false)} onSelect={lang => { setLanguage(lang); setLanguageOpen(false) }} />}
  </>
}
const navIcons = { home: House, menu: Burger, about: Flame, contact: MapPin }
function BottomNav() {
  const { t } = useText()
  const { pathname } = useLocation()
  const tab = nav.findIndex(([path]) => path === '/' ? pathname === '/' : pathname.startsWith(path))
  return <nav className={'bottom-nav' + (tab < 0 ? ' is-elsewhere' : '')} aria-label={t('navigation')} style={{ '--tab': Math.max(tab, 0) }}>
    {nav.map(([path, label]) => {
      const Icon = navIcons[label]
      return <NavLink key={path} to={path} end={path === '/'} onPointerDown={() => fetchPage(path)}
        className={({ isActive }) => 'bottom-nav-link' + (isActive ? ' is-active' : '')}>
        <Icon size={20} strokeWidth={2} aria-hidden="true" /><span>{t(label)}</span>
      </NavLink>
    })}
  </nav>
}

function SocialLinks() {
  return <div className="social-links">
    <a href={restaurantDetails.instagram} target="_blank" rel="noreferrer"><Instagram size={15} aria-hidden="true" />{restaurantDetails.instagramHandle}</a>
  </div>
}
function Footer() {
  const { t, local } = useText()
  return <footer className="site-footer">
    <div className="footer-row">
      <Brand />
      <nav aria-label={t('footerNavigation')}>
        {nav.map(([path, label]) => <Link key={path} to={path}>{t(label)}</Link>)}
      </nav>
      <SocialLinks />
    </div>
    <div className="footer-row footer-small">
      <span>© {new Date().getFullYear()} {t('copyright')}</span>
      <span>{localizedDetail(restaurantDetails.address, local)}</span>
      <span>{localizedDetail(restaurantDetails.hours, local)}</span>
      <a href={'tel:' + restaurantDetails.phoneDigits}>{restaurantDetails.phone}</a>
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
  }, [language, pathname, t])
  return null
}
const lookVars = ({ ground, ink, word }) => ({ '--ground': ground, '--ink': ink, '--word': word })
function Modal({ children, onClose, label, className = '', look = sheetLooks.checkout }) {
  const panel = useRef(null)
  const drag = useRef(null)
  const closeRef = useRef(onClose)
  closeRef.current = onClose
  const { t } = useText()
  useEffect(() => {
    const previous = document.activeElement
    const oldOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    panel.current?.focus({ preventScroll: true })
    window.dispatchEvent(new Event('texas:sheet'))
    function keydown(event) {
      if (event.key === 'Escape') closeRef.current()
      if (event.key === 'Tab') {
        const els = [...panel.current.querySelectorAll('button:not([disabled]), a[href], input:not([disabled]), textarea, [tabindex="0"]')]
        if (!els.length) { event.preventDefault(); return }
        const first = els[0], last = els[els.length - 1]
        if (event.shiftKey && (document.activeElement === first || document.activeElement === panel.current || !panel.current.contains(document.activeElement))) { event.preventDefault(); last.focus() }
        else if (!event.shiftKey && (document.activeElement === last || document.activeElement === panel.current || !panel.current.contains(document.activeElement))) { event.preventDefault(); first.focus() }
      }
    }
    document.addEventListener('keydown', keydown)
    return () => { document.removeEventListener('keydown', keydown); document.body.style.overflow = oldOverflow; previous?.focus({ preventScroll: true }); window.dispatchEvent(new Event('texas:sheet')) }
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
    <div className={'modal-panel ' + className} style={lookVars(look)} ref={panel} role="dialog" aria-modal="true" aria-label={label} tabIndex={-1}>
      <div className="menu-sheet-handle" aria-hidden="true" onPointerDown={dragStart} onPointerMove={dragMove}
        onPointerUp={e => dragEnd(e)} onPointerCancel={e => dragEnd(e, true)}><i /></div>
      <button className="modal-close" onClick={onClose} aria-label={t('close')}><X size={26} /></button>{children}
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
function ProductModal({ product, onClose, onAdd, initialQuantity = 1 }) {
  const { t, local, language } = useText()
  const [quantity, setQuantity] = useState(initialQuantity)
  const [selected, setSelected] = useState([])
  const available = isProductAvailable(product)
  const toggle = (id) => setSelected((old) => old.includes(id) ? old.filter((one) => one !== id) : [...old, id])
  return <Modal onClose={onClose} label={local(product.name)} look={lookOf(product)} className="product-modal menu-toppings-sheet">
    <DishView dishes={[{ id: product.id, extras: selected }]} />
    <div className="modal-content">
      <SheetTitle>{local(product.name)}</SheetTitle>
      <p className="sheet-desc">{local(product.desc)}</p>
      {product.category === 'burgers' && <fieldset className="sheet-picks"><legend>{t('extras')}</legend>
        {extras.map((extra) => <label className="sheet-pick" key={extra.id}><input type="checkbox" checked={selected.includes(extra.id)} onChange={() => toggle(extra.id)} />
          <span>{local(extra.name)}</span><b>+ {money(extra.price, language)}</b></label>)}
      </fieldset>}
      <ShareDish product={product} t={t} local={local} />
    </div>
    <div className="sheet-foot">
      <Stepper value={quantity} onChange={setQuantity} label={t('quantity')} />
      <button className="sheet-button" disabled={!available} onClick={() => { onAdd(product, quantity, selected); onClose() }}>
        <span>{t(available ? 'add' : 'unavailable')}</span><b><AnimatedMoney value={itemPrice(product, selected) * quantity} language={language} /></b>
      </button>
    </div>
  </Modal>
}
function MenuPage({ onOpen, onAdd, onBuilder, onDrop }) {
  const { t, local, language } = useText()
  const cartItems = useCart(s => s.items)
  const change = useCart(s => s.change)
  const [params, setParams] = useSearchParams()
  const category = categories.includes(params.get('category')) ? params.get('category') : undefined
  return <LiveMenu t={t} local={local} language={language} category={category} dishId={params.get('dish')}
    onSelect={dish => setParams({ category: dish.category, dish: dish.id }, { replace: true })} onOpen={onOpen} onAdd={onAdd}
    cartItems={cartItems} onCartChange={change} onBuilder={onBuilder} onDrop={onDrop} Modal={Modal} />
}
function MenuCartDialog({ onClose, onClear, onAdd }) {
  const { t, local, language } = useText()
  const { items, change } = useCart()
  return <MenuCartSheet onClose={onClose} onClear={onClear} onAdd={onAdd} items={items} change={change}
    getPrice={itemPrice} t={t} local={local} language={language} Modal={Modal} Stepper={Stepper} />
}
const hungry = ['fries', 'double-cheeseburger', 'mojito-ocean'].map((id) => ({ key: id, id }))
function CartPage() {
  const { t, local, language } = useText()
  const { items, change, clear } = useCart()
  const [checkoutOpen, setCheckoutOpen] = useState(false)
  const [historyVersion, setHistoryVersion] = useState(0)
  const total = items.reduce((sum, item) => sum + cartLinePrice(item.id, item.selected) * item.quantity, 0)
  // Name, phone and comment are not kept: other people may use this browser too.
  function orderPlaced({ name: _name, phone: _phone, comment: _comment, ...order }) {
    addOrder(order)
    clear()
    setHistoryVersion((value) => value + 1)
  }
  const lines = items.filter((item) => findProduct(item.id)), blocked = !lines.every((item) => isLineAvailable(item))
  return <main className={'cart-page' + (lines.length ? '' : ' is-empty')} style={lookVars(lines.length ? sheetLooks.cart : sheetLooks.empty)}><div className="wrap">
    <div className="cart-poster">
      <SheetTitle as="h1">{t(lines.length ? 'cart' : 'empty')}</SheetTitle>
      <DishView row dishes={lines.length ? lines.slice(0, 6).map(dishOfLine) : hungry} />
    </div>
    {!lines.length ? <div className="cart-empty"><p>{t('emptyText')}</p><Link className="sheet-button" to="/menu"><span>{t('explore')}</span><ArrowRight size={22} aria-hidden="true" /></Link></div>
      : <div className="cart-layout"><div className="menu-cart-items">
        {lines.map((item) => <CartLine key={item.key} item={item} product={findProduct(item.id)} price={cartLinePrice(item.id, item.selected)}
          t={t} local={local} language={language} change={change} Stepper={Stepper} />)}
        <div className="cart-links"><Link to="/menu"><ArrowLeft size={18} aria-hidden="true" />{t('continue')}</Link><button type="button" onClick={clear}>{t('clear')}</button></div>
      </div><aside className="cart-summary"><span>{t('total')}</span><strong className="heavy"><AnimatedMoney value={total} language={language} /></strong>
        <button className="sheet-button" disabled={blocked} onClick={() => setCheckoutOpen(true)}><span>{t('checkout')}</span><ArrowRight size={22} aria-hidden="true" /></button>
        <p role={blocked ? 'alert' : undefined}>{t(blocked ? 'cartBlocked' : 'checkoutNote')}</p></aside></div>}
    <OrderHistory t={t} language={language} refresh={historyVersion} />
    {checkoutOpen && <CheckoutSheet t={t} local={local} language={language} Modal={Modal} items={items}
      onClose={() => setCheckoutOpen(false)} onPlaced={orderPlaced} />}
  </div></main>
}
function App() {

  const { pathname } = useLocation()
  const isMenu = /^\/menu\/?$/.test(pathname)
  const noFooter = /^\/(?:menu|cart)\/?$/.test(pathname) // nothing may distract from choosing and ordering
  const [product, setProduct] = useState(null)
  const [cartOpen, setCartOpen] = useState(false)
  const [builderFor, setBuilderFor] = useState('')
  const [dropOpen, setDropOpen] = useState(false)
  useEffect(() => { setCartOpen(false); setBuilderFor(''); setDropOpen(false) }, [pathname])
  function openProduct(item, quantity = 1) { setProduct({ item, quantity }) }
  const [toast, setToast] = useState(null)
  const [flights, setFlights] = useState([])
  const dropInCart = useCart(s => s.items.reduce((n, item) => item.id === weeklyDrop.id ? n + item.quantity : n, 0))
  const timer = useRef(null)
  const hideTimer = useRef(null)
  const flightId = useRef(0)
  const add = useCart(s => s.add)
  const clear = useCart(s => s.clear)
  const { t, local, language } = useText()
  // The preloader waits for the 3D scene, but never for too long: the page also works without it.
  useEffect(() => {
    loaderStep(.32)
    if (!canPlayStage()) loaderDone()
    const next = isWeak() ? 0 : setTimeout(fetchRest, 4500)
    const limit = setTimeout(loaderDone, 12000)
    return () => { clearTimeout(limit); clearTimeout(next) }
  }, [])
  function notify(type, product = null) {
    clearTimeout(timer.current); clearTimeout(hideTimer.current)
    setToast({ type, product, leaving: false })
    timer.current = setTimeout(() => {
      setToast(old => old && { ...old, leaving: true })
      hideTimer.current = setTimeout(() => setToast(null), 200)
    }, isMenu ? 1600 : 2100)
  }
  function addProduct(p, quantity = 1, selected = [], row = null) {
    if (p.id === weeklyDrop.id) {
      const state = getDropState()
      const headroom = getDropHeadroom(state, useCart.getState().items.reduce((n, item) => item.id === weeklyDrop.id ? n + item.quantity : n, 0))
      if (headroom <= 0) return
      quantity = Math.min(quantity, headroom)
    }
    if (!isProductAvailable(p)) return
    add(p.id, quantity, selected)
    notify('added', p)
    if (!row || prefersReducedMotion()) return
    const source = row.querySelector('.dish-add')?.getBoundingClientRect()
    const target = document.querySelector('.cart-link')?.getBoundingClientRect()
    if (!source || !target) return
    const center = r => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 })
    const flight = { id: ++flightId.current, image: pictureOf(p.id), from: center(source), to: center(target) }
    setFlights(old => [...old, flight])
  }
  function clearMenuCart() {
    clear()
    notify('cleared')
    setCartOpen(false)
  }
  useEffect(() => {
    setFlights([]); setToast(null)
    clearTimeout(timer.current); clearTimeout(hideTimer.current)
  }, [pathname])
  useEffect(() => () => { clearTimeout(timer.current); clearTimeout(hideTimer.current) }, [])

  return <><ScrollReset /><Header onCart={isMenu ? () => setCartOpen(true) : undefined} /><BottomNav />
    <ErrorBoundary t={t} key={pathname}><Suspense fallback={<main className="page-wait" />}><Routes>
      <Route path="/" element={<Home t={t} local={local} language={language} onOpen={openProduct} onAdd={addProduct} onBuilder={setBuilderFor} onDrop={() => setDropOpen(true)} />} />
      <Route path="/menu" element={<MenuPage onOpen={openProduct} onAdd={addProduct} onBuilder={setBuilderFor} onDrop={() => setDropOpen(true)} />} />
      <Route path="/about" element={<AboutPage t={t} local={local} language={language} />} /><Route path="/contact" element={<ContactPage t={t} local={local} />} /><Route path="/cart" element={<CartPage />} />
      <Route path="*" element={<main className="page-section wrap"><h1>404</h1><p>{t('notFoundText')}</p><Link className="button button-red" to="/">{t('home')}</Link></main>} />
    </Routes></Suspense></ErrorBoundary>
    {!noFooter && <Footer />}
    {product && <ProductModal key={product.item.id} product={product.item} initialQuantity={product.quantity} onClose={() => setProduct(null)} onAdd={addProduct} />}
    {cartOpen && <MenuCartDialog onClose={() => setCartOpen(false)} onClear={clearMenuCart} onAdd={addProduct} />}
    {builderFor && <BuilderSheet category={builderFor} t={t} local={local} language={language} Modal={Modal}
      onClose={() => setBuilderFor('')} onAdd={addProduct} />}
    {dropOpen && <DropSheet t={t} local={local} language={language} Modal={Modal}
      onClose={() => setDropOpen(false)} onAdd={addProduct} inCart={dropInCart} />}
    {flights.map(flight => <MenuFlight key={flight.id} flight={flight} onDone={id => setFlights(old => old.filter(f => f.id !== id))} />)}
    {toast && (isMenu ? <div className={'toast menu-toast' + (toast.leaving ? ' is-leaving' : '')} role="status">
      <Check size={18} />{toast.type === 'cleared' ? t('cartCleared') : t('addedDish').replace('{name}', local(toast.product.name))}
    </div> : <div className="toast" role="status"><Check size={18} />{t('added')}<Link to="/cart">{t('cart')} <ChevronRight size={15} /></Link></div>)}
  </>
}
startLiveIcons()
createRoot(document.getElementById('root')).render(<BrowserRouter><App /></BrowserRouter>)
