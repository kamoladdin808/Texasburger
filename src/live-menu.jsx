import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Check, ChevronDown, Minus, Plus, Search, ShoppingBag, SlidersHorizontal } from 'lucide-react'
import gsap from 'gsap'
import { categories, products } from './data'
import { isProductAvailable, menuMoney } from './menu-utils'
import { AnimatedMoney, sweepPill } from './menu-motion'
import { MenuDetailsSheet } from './menu-sheets'

const DURATION = 6000
const HOLD_DELAY = 200
const DESKTOP = '(min-width: 751px)'
const image = (name) => '/images/' + name + '.jpg'

function useMedia(query) {
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches)
  useEffect(() => {
    const media = window.matchMedia(query)
    const update = () => setMatches(media.matches)
    update()
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [query])
  return matches
}

// The same pause-aware clock drives the story fill and the slow photo zoom.
function useStoryClock({ storyId, paused, reduced, onAdvance, fill, photo }) {
  const clock = useRef({ elapsed: 0, zoom: 0, last: null, pauses: new Set() })
  const advance = useRef(onAdvance)
  advance.current = onAdvance
  const paint = useCallback((progress) => {
    const p = reduced ? 1 : Math.min(1, Math.max(0, progress))
    if (fill.current) fill.current.style.transform = 'scaleX(' + p + ')'
    const scale = 1 + 0.03 * (1 - Math.cos(Math.PI * clock.current.zoom / 12000))
    if (photo.current) photo.current.style.transform = reduced ? 'none' : 'scale(' + scale + ')'
  }, [reduced, fill, photo])
  const setPaused = useCallback((reason, value) => {
    const c = clock.current
    if (value && !c.pauses.has(reason)) {
      if (c.last !== null && c.pauses.size === 0) {
        const delta = Math.max(0, performance.now() - c.last)
        c.elapsed += delta
        c.zoom += delta
      }
      c.pauses.add(reason)
      c.last = null
      paint(c.elapsed / DURATION)
    } else if (!value && c.pauses.delete(reason)) {
      c.last = null
    }
  }, [paint])
  const restart = useCallback((keepZoom = false) => {
    const c = clock.current
    c.elapsed = 0
    if (!keepZoom) c.zoom = 0
    c.last = null
    paint(0)
  }, [paint])

  useLayoutEffect(() => { restart(true) }, [storyId, restart])
  useLayoutEffect(() => { setPaused('overlay', paused) }, [paused, setPaused])
  useEffect(() => {
    const update = () => setPaused('visibility', document.hidden)
    update()
    document.addEventListener('visibilitychange', update)
    return () => document.removeEventListener('visibilitychange', update)
  }, [setPaused])
  useEffect(() => {
    if (reduced) { paint(1); return }
    let frame = 0
    function tick(now) {
      const c = clock.current
      if (c.pauses.size === 0) {
        if (c.last !== null) {
          const delta = Math.max(0, now - c.last)
          c.elapsed += delta
          c.zoom += delta
        }
        c.last = now
        paint(c.elapsed / DURATION)
        if (c.elapsed >= DURATION) {
          c.elapsed = 0
          c.last = null
          advance.current()
        }
      } else c.last = null
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => { cancelAnimationFrame(frame); clock.current.last = null }
  }, [reduced, paint])
  return { setPaused, restart }
}

export function LiveMenu({
  t, local, language, category, selectCategory, onOpen, onAdd, Modal, Stepper,
  HomeLink, Languages, cartCount, cartItems, onCartChange, badgePulse, dishId, onDialog, overlayOpen = false
}) {
  const [activeId, setActiveId] = useState(() =>
    (products.find(p => p.id === dishId && (category === 'all' || p.category === category)) ??
      (category === 'all' ? products[0] : products.find(p => p.category === category)))?.id ?? products[0].id)
  const [outgoing, setOutgoing] = useState(null)
  const [, setClockTick] = useState(0)
  const [searchOpen, setSearchOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [detailsOpen, setDetailsOpen] = useState(false)
  const [introOpen, setIntroOpen] = useState(() => document.documentElement.classList.contains('has-texas-intro'))
  useLayoutEffect(() => {
    const sync = () => setIntroOpen(document.documentElement.classList.contains('has-texas-intro'))
    document.addEventListener('texas-intro-started', sync)
    document.addEventListener('texas-intro-finished', sync)
    sync()
    return () => {
      document.removeEventListener('texas-intro-started', sync)
      document.removeEventListener('texas-intro-finished', sync)
    }
  }, [])
  const reduced = useMedia('(prefers-reduced-motion: reduce)')
  const desktop = useMedia(DESKTOP)
  const stage = useRef(null)
  const photo = useRef(null)
  const fill = useRef(null)
  const searchInput = useRef(null)
  const categoryNav = useRef(null)
  const pill = useRef(null)
  const pillWidth = useRef(null)
  const chipHighlight = useRef(null)
  const transitionId = useRef(0)
  const lastMotionCategory = useRef(null)
  const activeChip = useRef(null)
  const gesture = useRef(null)
  const previousId = useRef(null)
  const lastCategory = useRef(category)
  const lastDishId = useRef(dishId)
  const firstScroll = useRef(true)
  const index = Math.max(0, products.findIndex(p => p.id === activeId))
  const product = products[index]
  const available = isProductAvailable(product)
  const cartByProduct = new Map()
  for (const item of cartItems) cartByProduct.set(item.id, (cartByProduct.get(item.id) || 0) + item.quantity)
  const cartByCategory = new Map()
  for (const dish of products) {
    const quantity = cartByProduct.get(dish.id) || 0
    if (quantity) cartByCategory.set(dish.category, (cartByCategory.get(dish.category) || 0) + quantity)
  }
  const cartCategorySignature = categories.map(c => cartByCategory.get(c) || 0).join(',')
  const dishLines = cartItems.filter(item => item.id === product.id)
  const inCart = dishLines.reduce((n, item) => n + item.quantity, 0)
  const lastLine = dishLines.at(-1)
  const categoryItems = products.filter(p => p.category === product.category)
  const categoryIndex = categoryItems.findIndex(p => p.id === product.id)
  const results = products.filter(p => local(p.name).toLocaleLowerCase(language).includes(query.trim().toLocaleLowerCase(language)))

  useLayoutEffect(() => {
    if (lastCategory.current === category) return
    lastCategory.current = category
    if (category !== 'all' && product.category !== category) {
      const first = products.find(p => p.category === category)
      if (first) { showProduct(first); setDetailsOpen(false) }
    }
  }, [category, product.category])
  useLayoutEffect(() => {
    if (lastDishId.current === dishId) return
    lastDishId.current = dishId
    const selected = products.find(p => p.id === dishId && (category === 'all' || p.category === category))
    if (selected) showProduct(selected)
  }, [dishId, category])
  useEffect(() => {
    let timer
    const tick = () => {
      setClockTick(n => n + 1)
      clearTimeout(timer)
      timer = setTimeout(tick, 60000 - Date.now() % 60000 + 20)
    }
    timer = setTimeout(tick, 60000 - Date.now() % 60000 + 20)
    document.addEventListener('visibilitychange', tick)
    return () => { clearTimeout(timer); document.removeEventListener('visibilitychange', tick) }
  }, [])
  useLayoutEffect(() => {
    const nav = categoryNav.current, chip = activeChip.current, highlight = chipHighlight.current
    if (!nav || !chip || !highlight) return
    let tween, cancelled = false
    function align(immediate) {
      if (cancelled) return
      const left = chip.offsetLeft - (nav.clientWidth - chip.offsetWidth) / 2
      const target = { x: chip.offsetLeft, width: chip.offsetWidth }
      tween?.kill()
      if (reduced || immediate) gsap.set(highlight, target)
      else tween = gsap.to(highlight, { ...target, duration: 0.42, ease: 'power3.inOut', overwrite: true })
      nav.scrollTo({ left: Math.max(0, left), behavior: reduced || immediate ? 'instant' : 'smooth' })
    }
    align(firstScroll.current)
    firstScroll.current = false
    const resize = () => align(true)
    window.addEventListener('resize', resize)
    document.fonts?.addEventListener('loadingdone', resize)
    return () => { cancelled = true; tween?.kill(); window.removeEventListener('resize', resize); document.fonts?.removeEventListener('loadingdone', resize) }
  }, [product.category, language, reduced, cartCategorySignature])
  useLayoutEffect(() => {
    const shine = pill.current?.querySelector('.live-pill-shine')
    return () => { if (shine) gsap.killTweensOf(shine) }
  }, [])
  useEffect(() => { if (desktop) setDetailsOpen(false) }, [desktop])
  const { setPaused, restart } = useStoryClock({
    storyId: product.id, paused: introOpen || overlayOpen || searchOpen || (!desktop && detailsOpen),
    reduced, fill, photo, onAdvance: () => move(1, true)
  })
  useLayoutEffect(() => {
    if (previousId.current === product.id) return
    const initial = previousId.current === null
    previousId.current = product.id
    const categoryChanged = lastMotionCategory.current !== product.category
    lastMotionCategory.current = product.category
    if (initial || reduced || !stage.current) return
    const context = gsap.context(() => {
      gsap.fromTo('.live-heading-current', { y: 6, opacity: 0 }, { y: 0, opacity: 1, duration: 0.25, ease: 'power2.out' })
      gsap.fromTo('.live-photo-current', { opacity: 0 }, { opacity: 1, duration: 0.3, ease: 'power1.inOut' })
      if (outgoing) {
        gsap.to('.live-heading-outgoing', { y: -5, opacity: 0, duration: 0.25, ease: 'power2.out' })
        gsap.to('.live-photo-outgoing', { opacity: 0, duration: 0.3, ease: 'power1.inOut',
          onComplete: () => setOutgoing(old => old?.token === outgoing.token ? null : old) })
      }
      if (categoryChanged) gsap.fromTo('.live-progress', { opacity: 0 }, { opacity: 1, duration: 0.2 })
    }, stage.current)
    return () => context.revert()
  }, [product.id, reduced])
  useLayoutEffect(() => {
    const el = pill.current
    if (!el) return
    el.style.width = ''
    const width = el.getBoundingClientRect().width
    const previous = pillWidth.current
    pillWidth.current = width
    if (!previous || reduced || Math.abs(width - previous) < 1) return
    const tween = gsap.fromTo(el, { width: previous }, { width, duration: 0.25, ease: 'power2.inOut', clearProps: 'width' })
    return () => { tween.kill(); el.style.width = '' }
  }, [inCart > 0, language, product.id, available, reduced])
  useEffect(() => { if (searchOpen) searchInput.current?.focus() }, [searchOpen])

  function finishGesture() {
    const g = gesture.current
    if (!g) return
    gesture.current = null
    clearTimeout(g.timer)
    setPaused('pointer', false)
    if (g.element.hasPointerCapture(g.id)) g.element.releasePointerCapture(g.id)
  }
  useEffect(() => () => {
    const g = gesture.current
    if (g) clearTimeout(g.timer)
  }, [])
  function showProduct(next) {
    if (next.id === product.id) return
    transitionId.current += 1
    setOutgoing(reduced ? null : { product, token: transitionId.current, transform: photo.current?.style.transform || 'none' })
    setActiveId(next.id)
  }
  function move(step, automatic = false) {
    finishGesture()
    restart(automatic)
    setDetailsOpen(false)
    const next = products[(index + step + products.length) % products.length]
    showProduct(next)
    if (dishId || (category !== 'all' && next.category !== category)) selectCategory(category === 'all' ? 'all' : next.category, { replace: true })
  }
  function pickCategory(value) {
    finishGesture()
    restart()
    const ordered = products.filter(p => p.category === value && cartByProduct.has(p.id))
    const currentOrdered = ordered.findIndex(p => p.id === product.id)
    const nextOrdered = ordered.length && product.category === value ? (currentOrdered + 1) % ordered.length : 0
    const first = ordered.length ? ordered[nextOrdered] : products.find(p => p.category === value)
    if (first) showProduct(first)
    setDetailsOpen(false)
    selectCategory(value)
  }
  function pickResult(p) {
    finishGesture()
    restart()
    showProduct(p)
    setDetailsOpen(false)
    selectCategory(p.category)
    setSearchOpen(false)
    setQuery('')
  }
  function openSearch() { finishGesture(); setQuery(''); setSearchOpen(true) }
  function closeSearch() { setSearchOpen(false); setQuery('') }

  useEffect(() => {
    function keydown(e) {
      if (overlayOpen || searchOpen || detailsOpen || e.repeat || e.altKey || e.ctrlKey || e.metaKey ||
          e.target?.closest?.('input, textarea, select, [contenteditable="true"]')) return
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault()
        move(e.key === 'ArrowLeft' ? -1 : 1)
      }
    }
    window.addEventListener('keydown', keydown)
    return () => window.removeEventListener('keydown', keydown)
  })

  function pointerDown(e) {
    if (!e.isPrimary || e.button !== 0 || gesture.current) return
    const g = {
      id: e.pointerId, element: e.currentTarget, x: e.clientX, y: e.clientY,
      started: performance.now(), phase: 'pending', timer: null
    }
    gesture.current = g
    // Pause during gesture detection so a dish cannot change under the pointer.
    setPaused('pointer', true)
    e.currentTarget.setPointerCapture(e.pointerId)
    g.timer = setTimeout(() => {
      if (gesture.current === g && g.phase === 'pending') g.phase = 'hold'
    }, HOLD_DELAY)
  }
  function pointerMove(e) {
    const g = gesture.current
    if (!g || g.id !== e.pointerId) return
    const box = g.element.getBoundingClientRect()
    if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom) {
      finishGesture()
      return
    }
    if (g.phase !== 'pending') return
    if (performance.now() - g.started >= HOLD_DELAY) {
      clearTimeout(g.timer)
      g.phase = 'hold'
      return
    }
    const dx = e.clientX - g.x, dy = e.clientY - g.y
    if (Math.max(Math.abs(dx), Math.abs(dy)) > 12) {
      clearTimeout(g.timer)
      g.phase = Math.abs(dx) > Math.abs(dy) ? 'swipe' : 'cancelled'
    }
  }
  function endPointer(e) {
    if (gesture.current?.id === e.pointerId) finishGesture()
  }
  function pointerUp(e) {
    const g = gesture.current
    if (!g || g.id !== e.pointerId) return
    const dx = e.clientX - g.x, dy = e.clientY - g.y
    const box = g.element.getBoundingClientRect()
    const held = g.phase === 'hold' || (g.phase === 'pending' && performance.now() - g.started >= HOLD_DELAY)
    let step = 0
    if (!held && g.phase === 'swipe' && Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) step = dx < 0 ? 1 : -1
    else if (!held && g.phase === 'pending' && Math.abs(dx) < 12 && Math.abs(dy) < 12) {
      const position = (g.x - box.left) / box.width
      if (position < 0.3) step = -1
      else if (position > 0.7) step = 1
    }
    finishGesture()
    if (step) move(step)
  }

  return <main className="live-menu-page">
    <section className={'live-menu' + (reduced ? ' is-reduced' : '')} ref={stage} aria-label={t('menu')}>
      <div className="live-dish-photo"
        onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={pointerUp}
        onPointerCancel={endPointer} onPointerLeave={endPointer} onLostPointerCapture={endPointer}
        onContextMenu={e => e.preventDefault()} onDragStart={e => e.preventDefault()}>
        {outgoing && <img className="live-photo-outgoing" src={image(outgoing.product.image)} alt="" aria-hidden="true"
          style={{ objectPosition: outgoing.product.objectPosition, transform: outgoing.transform }} draggable={false} />}
        <img key={product.id} className="live-photo-current" ref={photo} src={image(product.image)} alt={local(product.name)}
          style={{ objectPosition: product.objectPosition ?? '50% 35%' }}
          fetchPriority={index === 0 ? 'high' : 'auto'} draggable={false} />
      </div>
      <div className="live-scrim" aria-hidden="true" />
      <div className="live-menu-top live-overlay-column">
        <div className="live-progress" aria-hidden="true">
          {categoryItems.map((p, n) => <span key={p.id} className={(n === categoryIndex ? 'current' : !reduced && n < categoryIndex ? 'complete' : '') + (cartByProduct.has(p.id) ? ' has-cart' : '')}>
            {n === categoryIndex && <i className="live-progress-fill" ref={fill} />}

          </span>)}
        </div>
        <div className="live-topbar">
          <div className="live-home-link"><HomeLink light /></div>
          <div className="live-header-actions">
            <button className="live-icon-button" onClick={openSearch} aria-label={t('search')}><Search size={20} /></button>
            <div className="live-desktop-languages"><Languages /></div>
            <button className="live-language-toggle" onClick={() => onDialog('language')} aria-label={t('menuLanguage')}>{language.toUpperCase()}</button>
            <button className="live-icon-button live-cart-button" onClick={() => onDialog('cart')} aria-label={t('cart') + ', ' + cartCount}>
              <ShoppingBag size={20} /><span key={badgePulse} className={badgePulse && !reduced ? 'is-popping' : ''}>{cartCount}</span>
            </button>
          </div>
        </div>
        <div className="live-accessible-nav" aria-label={t('menu')}>
          <button onClick={() => move(-1)} aria-label={t('previous')}>{t('previous')}</button>
          <button onClick={() => move(1)} aria-label={t('next')}>{t('next')}</button>
        </div>
        <div className="live-heading-stack">
        {outgoing && <div className="live-heading live-heading-outgoing" aria-hidden="true">
          <p className="live-category-label">{t(outgoing.product.category)}</p>
          <h1 className="live-dish-title">{local(outgoing.product.name)}</h1>
          <p className="live-description live-desktop-description">{local(outgoing.product.desc)}</p>
        </div>}
        <div className="live-heading live-heading-current" aria-live="polite" aria-atomic="true">
          <div className="live-label-row">
            <p className="live-category-label">{t(product.category)}</p>
            {product.badge && <span className="live-dish-badge">{t(product.badge)}</span>}
            {product.availableUntil && <span className="live-dish-badge">{t('untilTime').replace('{time}', product.availableUntil)}</span>}
            {inCart > 0 && <span key={product.id + ':' + inCart} className="live-dish-badge in-cart">
              <Check size={14} strokeWidth={2.8} aria-hidden="true" /> {t('inCartLabel')} · {inCart}
            </span>}
            {!available && <span className="live-dish-badge">{t('unavailable')}</span>}
          </div>
          <h1 className="live-dish-title">{local(product.name)}</h1>
          <p className="live-description live-desktop-description">{local(product.desc)}</p>
        </div>
        </div>
        <div className="live-mobile-details">
          <button className="live-details-toggle" aria-label={t('menuDetails')} aria-haspopup="dialog" onClick={() => setDetailsOpen(true)}>
            {t('menuDetails')} <ChevronDown size={16} />
          </button>
        </div>
      </div>
      <div className="live-menu-bottom live-overlay-column">
        <div className="live-order-controls">
          <div className={'live-cart-pill' + (inCart ? ' is-in-cart' : '')} ref={pill}>
            <i className="live-pill-shine" aria-hidden="true" />
            <button className="live-add" hidden={inCart > 0} disabled={!available}
              aria-label={t(available ? 'add' : 'unavailable') + ', ' + menuMoney(product.price, language)}
              onClick={() => onAdd(product, 1, [])}>
              <span>{t(available ? 'add' : 'unavailable')} · <AnimatedMoney value={product.price} language={language} animationKey={product.id}
                onFinish={() => { if (!inCart) sweepPill(pill.current) }} /></span>
              {available && <i className="live-pill-round" aria-hidden="true"><Plus size={19} /></i>}
            </button>
            {inCart > 0 && <div className="live-pill-stepper" role="group" aria-label={t('quantity')}>
              <button aria-label={t('decreaseQuantity')} onClick={() => onCartChange(lastLine.key, lastLine.quantity - 1)}><Minus size={19} /></button>
              <span aria-live="polite">{t(inCart === 1 ? 'inCartOne' : 'inCartMany').replace('{count}', inCart)}</span>
              <button aria-label={t('increaseQuantity')} disabled={!available || inCart >= 99}
                onClick={() => onAdd(product, 1, lastLine?.selected ?? [])}><Plus size={19} /></button>
            </div>}
          </div>
          <div className="live-toppings">
            {product.category === 'burgers' && <button className="live-extras" onClick={() => onOpen(product, 1)}
              disabled={!available} aria-label={t('extras')}><SlidersHorizontal size={18} /><span>{t('extras')}</span></button>}
          </div>
        </div>
        <nav className="live-categories" ref={categoryNav} aria-label={t('menu')}>
          <div className="live-category-list">
            <i className="live-chip-highlight" ref={chipHighlight} aria-hidden="true" />
            {categories.filter(c => c !== 'all').map(c => {
              const count = cartByCategory.get(c) || 0
              const label = count ? t('categoryInCart').replace('{category}', t(c)).replace('{count}', count) : t(c)
              return <button key={c} ref={product.category === c ? activeChip : null}
                className={product.category === c ? 'active' : ''} aria-label={label} aria-pressed={product.category === c}
                onClick={() => pickCategory(c)}>{t(c)}
                {count > 0 && <span className="live-category-count" aria-hidden="true">{count}</span>}
              </button>
            })}
          </div>
        </nav>
      </div>
    </section>
    {detailsOpen && !desktop && <MenuDetailsSheet product={product} t={t} local={local} Modal={Modal} onClose={() => setDetailsOpen(false)} />}
    {searchOpen && <Modal onClose={closeSearch} label={t('search')} className="menu-search-sheet">
      <div className="modal-content">
        <h2>{t('search')}</h2>
        <label className="search-box"><Search size={19} /><input ref={searchInput} type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder={t('search')} aria-label={t('search')} /></label>
        <div className="live-search-results">
          {results.length ? results.map(p => <button key={p.id} aria-label={local(p.name)} onClick={() => pickResult(p)}><span>{local(p.name)}</span><strong>{menuMoney(p.price, language)}</strong></button>)
            : <p>{t('noResults')}</p>}
        </div>
      </div>
    </Modal>}
  </main>
}

