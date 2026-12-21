import React, { useLayoutEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ArrowDownRight, ArrowLeft, ArrowRight, ArrowUpRight, CakeSlice, Cookie, CupSoda, Package, Plus, Sandwich } from 'lucide-react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { products } from './data'
import { formatMoney as money } from './locale'
import { ReactiveLines } from './reactive-lines'


gsap.registerPlugin(ScrollTrigger)
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
const image = (name) => '/images/' + name + '.jpg'

export function MotionDirector() {
  const { pathname } = useLocation()
  useLayoutEffect(() => {
    const root = document.getElementById('root')
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let context = null, frame = 0, played = false, disposed = false

    function reset() {
      cancelAnimationFrame(frame)
      context?.revert()
      context = null
      played = false
    }
    function play() {
      if (disposed || played || !root) return
      played = true
      if (motion.matches || document.hidden) return
      const main = root.querySelector('main')
      if (!main) return
      context = gsap.context(() => {
        const header = root.querySelector('.site-header')
        if (header) gsap.from(header, {
          y: -8, opacity: 0, duration: .8, ease: 'power2.out', clearProps: 'transform,opacity'
        })

        const nav = root.querySelector('.bottom-nav')
        if (nav && getComputedStyle(nav).display !== 'none') gsap.from(nav, {
          y: 12, opacity: 0, duration: .8, ease: 'power2.inOut', clearProps: 'transform,opacity'
        })

        const hero = main.querySelector('.hero')
        if (hero) {
          gsap.timeline({ defaults: { ease: 'power2.inOut' } })
            .from('.hero-kicker', { y: 10, opacity: 0, duration: .8 }, 0)
            .from('.hero-title-line', { yPercent: 30, opacity: 0, duration: .8, clearProps: 'transform,opacity' }, 0)
            .from('.hero-copy-text, .hero-actions, .hero-footnote', { y: 10, opacity: 0, duration: .8, clearProps: 'transform,opacity' }, 0)
            .from('.hero-print', { scale: .97, opacity: 0, duration: .8, clearProps: 'transform,opacity' }, 0)
            .from('.hero-seal', { scale: .85, opacity: 0, duration: .8, clearProps: 'transform,opacity' }, 0)
          if (window.matchMedia('(min-width: 901px) and (pointer: fine)').matches) {
            gsap.to('.hero-photo-parallax', {
              yPercent: 3, scale: 1.045, ease: 'none',
              scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: .7 }
            })
          }
        }

        if (main.querySelector('.live-menu')) {
          gsap.timeline({ defaults: { ease: 'power2.inOut' } })
            .from('.live-dish-photo, .live-scrim', { opacity: .8, duration: .8, clearProps: 'opacity' }, 0)
            .from('.live-menu-top', { y: -10, opacity: .8, duration: .8, clearProps: 'transform,opacity' }, 0)
            .from('.live-menu-bottom', { y: 12, opacity: .8, duration: .8, clearProps: 'transform,opacity' }, 0)
        }

        const firstBlocks = main.querySelectorAll('.about-hero-inner > div, .page-intro > div, .contact-grid, .cart-layout, .empty-state')
        if (firstBlocks.length) gsap.from(firstBlocks, {
          y: 14, opacity: 0, duration: .8, ease: 'power2.out', clearProps: 'transform,opacity'
        })
        const aboutPhoto = main.querySelector('.about-hero img')
        if (aboutPhoto) gsap.from(aboutPhoto, { opacity: 0, duration: .8, ease: 'power2.out', clearProps: 'opacity' })

        const favorites = main.querySelector('.home-grid')
        if (favorites) gsap.from(favorites.querySelectorAll('.feature-card'), {
          y: 18, opacity: .7, duration: .5, stagger: .08, ease: 'power2.out', clearProps: 'transform,opacity',
          scrollTrigger: { trigger: favorites, start: 'top 90%', once: true }
        })
        main.querySelectorAll('.section-heading, .diner-ribbon, .story-section, .offer, .gallery-showcase-heading, .gallery-viewport, .contact-preview, .values-grid').forEach(block => {
          gsap.from(block, {
            y: 16, opacity: .65, duration: .55, ease: 'power2.out', clearProps: 'transform,opacity',
            scrollTrigger: { trigger: block, start: 'top 94%', once: true }
          })
        })
        const footer = root.querySelector('.site-footer .footer-layout')
        if (footer) gsap.from(footer, {
          y: 12, opacity: .65, duration: .5, ease: 'power2.out', clearProps: 'transform,opacity',
          scrollTrigger: { trigger: footer, start: 'top 94%', once: true }
        })
      }, root)
    }
    function onStart() { reset() }
    function onFinished() { play() }
    function onMotionChange() { if (motion.matches) reset() }
    document.addEventListener('texas-intro-started', onStart)
    document.addEventListener('texas-intro-finished', onFinished)
    motion.addEventListener('change', onMotionChange)
    frame = requestAnimationFrame(() => {
      if (!document.documentElement.classList.contains('has-texas-intro')) play()
    })
    return () => {
      disposed = true
      reset()
      document.removeEventListener('texas-intro-started', onStart)
      document.removeEventListener('texas-intro-finished', onFinished)
      motion.removeEventListener('change', onMotionChange)
    }
  }, [pathname])
  return null
}

function HeroSeal() {
  const ring = useRef(null)
  const spin = useRef(null)
  const speedTween = useRef(null)
  useLayoutEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (!ring.current) return
    let visible = true
    const tween = gsap.to(ring.current, { rotation: 360, duration: 36, repeat: -1, ease: 'none', paused: true })
    spin.current = tween
    const update = () => tween.paused(media.matches || !visible)
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      update()
    })
    observer.observe(ring.current)
    media.addEventListener('change', update)
    update()
    return () => {
      observer.disconnect()
      media.removeEventListener('change', update)
      speedTween.current?.kill()
      tween.kill()
      spin.current = null
    }
  }, [])
  function setSpeed(timeScale) {
    if (!spin.current || reduced()) return
    speedTween.current?.kill()
    speedTween.current = gsap.to(spin.current, { timeScale, duration: .3, ease: 'power2.out' })
  }
  const letters = Array.from('TEXAS BURGER ★ ')
  return <div className="hero-seal" aria-hidden="true" onPointerEnter={() => setSpeed(.5)} onPointerLeave={() => setSpeed(1)}>
    <div className="hero-seal-ring" ref={ring}>
      {letters.map((letter, index) => <span key={index} style={{ transform: 'rotate(' + (360 * index / letters.length) + 'deg)' }}>
        <i>{letter}</i>
      </span>)}
    </div>
    <span className="seal-center">★</span>
  </div>
}

export function DinerHero({ t, local, onOpen }) {
  const print = useRef(null)
  const visual = useRef(null)
  const previous = useRef(0)
  const touchStart = useRef(null)
  const swiped = useRef(false)
  const [index, setIndex] = useState(0)
  const featured = products.slice(0, 3)
  const product = featured[index]
  const change = (step) => setIndex(old => (old + step + featured.length) % featured.length)
  useLayoutEffect(() => {
    if (previous.current === index) return
    const from = previous.current
    previous.current = index
    if (reduced() || !visual.current) return
    const tween = gsap.fromTo(visual.current, { opacity: 0.4, x: index > from ? 14 : -14, scale: 1.025 }, { opacity: 1, x: 0, scale: 1, duration: 0.55, ease: 'power2.out', clearProps: 'opacity,transform' })
    return () => tween.kill()
  }, [index])
  useLayoutEffect(() => {
    const el = print.current
    if (!el || reduced() || !window.matchMedia('(pointer: fine) and (min-width: 901px)').matches) return
    const x = gsap.quickTo(el, 'rotationY', { duration: 0.5, ease: 'power2.out' })
    const y = gsap.quickTo(el, 'rotationX', { duration: 0.5, ease: 'power2.out' })
    const stage = el.parentElement
    const move = (e) => {
      const box = stage.getBoundingClientRect()
      x(((e.clientX - box.left) / box.width - 0.5) * 5)
      y(-((e.clientY - box.top) / box.height - 0.5) * 4)
    }
    const reset = () => { x(0); y(0) }
    stage.addEventListener('pointermove', move)
    stage.addEventListener('pointerleave', reset)
    return () => { stage.removeEventListener('pointermove', move); stage.removeEventListener('pointerleave', reset); x.tween.kill(); y.tween.kill(); gsap.set(el, { clearProps: 'transform' }) }
  }, [])
  return <section className="hero diner-hero">
    <div className="wrap hero-layout">
      <div className="hero-content">
        <div className="hero-kicker"><span className="kicker-star">★</span><span>{t('eyebrow')}</span><i /></div>
        <h1 className="hero-title">
          <span className="hero-line-clip"><span className="hero-title-line">{t('hero1')}</span></span>
          <span className="hero-line-clip"><span className="hero-title-line">{t('hero2')}</span></span>
        </h1>
        <p className="hero-copy-text">{t('heroText')}</p>
        <div className="hero-actions">
          <Link className="button button-red slide-cta" to="/menu"><span>{t('explore')}</span><span className="cta-arrow"><ArrowRight size={20} /></span></Link>
          <Link className="text-link story-cta" to="/about">{t('storyLink')} <ArrowDownRight size={18} /></Link>
        </div>
        <div className="hero-footnote" aria-hidden="true"><span>TEXAS BURGER</span><i /><span>{t('dinerStyle')}</span></div>
      </div>
      <div className="hero-stage" role="region" aria-roledescription={t('carousel')} aria-label={t('featured')}
        onKeyDown={e => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); change(e.key === 'ArrowRight' ? 1 : -1) } }}>
        <ReactiveLines />
        <figure className="hero-print" ref={print}>
          <div className="hero-print-image">
            <button className="hero-image-button" aria-label={t('viewDetails') + ': ' + local(product.name)}
              onTouchStart={e => { touchStart.current = e.touches[0].clientX; swiped.current = false }}
              onTouchEnd={e => { if (touchStart.current === null) return; const dx = e.changedTouches[0].clientX - touchStart.current; if (Math.abs(dx) > 45) { swiped.current = true; change(dx < 0 ? 1 : -1) } touchStart.current = null }}
              onClick={() => { if (swiped.current) { swiped.current = false; return } onOpen(product) }}>
              <span className="hero-photo-parallax"><span className="hero-slide-visual" key={product.id} ref={visual}><img src={image(product.image)} alt="" fetchPriority={index === 0 ? 'high' : 'auto'} /></span></span>
              <span className="hero-image-hint" aria-hidden="true"><ArrowUpRight size={17} /></span>
            </button>
          </div>
          <div className="hero-thumbnails" role="group" aria-label={t('featured')}>
            {featured.map((item, itemIndex) => <button type="button" key={item.id}
              aria-label={local(item.name)} aria-pressed={index === itemIndex} onClick={() => setIndex(itemIndex)}>
              <img src={'/images/thumbs/' + item.image + '.jpg'} alt="" style={{ objectPosition:item.objectPosition }} />
            </button>)}
          </div>
          <figcaption>
            <div className="hero-caption-title" aria-live="polite"><small>{t('popularLabel')}</small><strong>{local(product.name)}</strong></div>
            <div className="hero-slide-controls">
              <button onClick={() => change(-1)} aria-label={t('previous')}><ArrowLeft size={17} /></button>
              <span>{String(index + 1).padStart(2, '0')} / 03</span>
              <button onClick={() => change(1)} aria-label={t('next')}><ArrowRight size={17} /></button>
            </div>
          </figcaption>
        </figure>
        <HeroSeal />
      </div>
    </div>
  </section>
}

export function DinerRibbon({ t }) {
  const links = [
    ['burgers', Sandwich], ['combos', Package], ['snacks', Cookie],
    ['drinks', CupSoda], ['desserts', CakeSlice]
  ]
  return <nav className="diner-ribbon home-category-ribbon" aria-label={t('menu')}>
    <div className="home-ribbon-links">
      <span className="home-ribbon-brand" aria-hidden="true">TEXAS BURGER</span>
      {links.map(([category, Icon]) => <Link key={category} to={'/menu?category=' + category}>
        <Icon size={18} aria-hidden="true" /><span>{t(category)}</span><ArrowUpRight size={15} aria-hidden="true" />
      </Link>)}
    </div>
  </nav>
}
export function FeatureCard({ product, index, t, local, language, onOpen, onAdd, quantity = 0, onQuantityChange, Stepper }) {
  return <article className="feature-card" onPointerMove={spotlight}>
    <button className="feature-photo" onClick={() => onOpen(product)} aria-label={local(product.name)}>
      <img src={image(product.image)} alt={local(product.name)} loading="lazy" />
      <span className="feature-number">0{index + 1}</span>
      <span className="feature-open"><ArrowRight size={21} /></span>
    </button>
    <div className="feature-body">
      <div className="feature-heading"><h3>{local(product.name)}</h3>{product.badge && <span>{t(product.badge)}</span>}</div>
      <p>{local(product.desc)}</p>
      <div className="feature-bottom"><strong>{money(product.price, language)}</strong>
        {quantity > 0
          ? <Stepper value={quantity} min={0} canIncrease={product.available} label={t('quantity')}
              onChange={value => value > quantity ? onAdd(product) : onQuantityChange(product, value)} />
          : <button onClick={() => onAdd(product)} disabled={!product.available} aria-label={t('add') + ': ' + local(product.name)}><Plus size={19} /><span>{t('add')}</span></button>}
      </div>
    </div>
  </article>
}

const spotlightFrames = new WeakMap()
export function spotlight(event) {
  if (event.pointerType !== 'mouse') return
  const element = event.currentTarget
  const pending = spotlightFrames.get(element) ?? { frame: 0 }
  pending.x = event.clientX
  pending.y = event.clientY
  if (!pending.frame) {
    pending.frame = requestAnimationFrame(() => {
      pending.frame = 0
      if (!element.isConnected) { spotlightFrames.delete(element); return }
      const box = element.getBoundingClientRect()
      element.style.setProperty('--spot-x', (pending.x - box.left) + 'px')
      element.style.setProperty('--spot-y', (pending.y - box.top) + 'px')
    })
  }
  spotlightFrames.set(element, pending)
}

