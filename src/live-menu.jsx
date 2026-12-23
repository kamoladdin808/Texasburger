import React, { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Minus, Plus, Search } from 'lucide-react'
import { canPlayStage } from './device'
import { categories, dropProduct, findProduct, products } from './data'
import { isProductAvailable, menuMoney } from './menu-utils'
import { getDropHeadroom, getDropState } from './drop-utils'
import { MoodFinderSheet } from './menu-features'
import { ShareDish } from './menu-sheets'
import { useFitTitle } from './fit-title'
import { lookOf, spriteOf } from './menu-looks'
import { useScene } from './use-scene'
import { centre, useDragScroll, useSwipe } from './swipe'

const image = (name) => '/images/' + name + '.webp'
const loadScene = () => import('./menu-scene').then((module) => module.prepareMenuScene())

function Title({ name, fit, id }) {
  let index = 0
  return <h1 className="stage-name heavy" key={id} aria-label={name} style={{ fontSize: fit.size }}>
    {fit.lines.map((line, l) => <React.Fragment key={l}>{l > 0 && ' '}<span className="name-line" aria-hidden="true">
      {line.split(' ').map((word, w) => <React.Fragment key={w}>{w > 0 && ' '}<span className="name-word">
        {[...word].map((letter, i) => <span key={i} style={{ '--i': index++ }}>{letter}</span>)}
      </span></React.Fragment>)}
    </span></React.Fragment>)}
  </h1>
}

// The 3D dish. Lives apart, so that without WebGL nothing of it runs.
function DishStage({ stage, scene, fit, id, step, around, isOpen, ready, onReady, onShown, onFail }) {
  const canvas = useRef(null)
  // The first dish is cooked together with the scene, at full speed: nothing on screen can stutter yet.
  const load = () => loadScene().then((create) => (surface, options) => {
    const made = create(surface, options)
    made.show(id, step, around.split(','))
    return made
  })
  const api = useScene({ track: stage, pin: stage, canvas, load, onReady: (made) => { scene.current = made; onReady() }, onFail })
  const shown = useRef(false), done = useRef(onShown)
  useEffect(() => { done.current = onShown })
  useEffect(() => {
    let gone = false
    api.current?.show(id, step, around.split(',')).then(() => {
      if (gone || !ready || shown.current) return
      shown.current = true
      // The picture was needed: the finished dish takes its place. Otherwise the ingredients fly in at once.
      const still = stage.current?.querySelector('.menu-still')
      const seen = still ? Number(getComputedStyle(still).opacity) : 0
      if (seen < .05) return done.current()
      api.current?.settle()
      still.animate([{ opacity: seen }, { opacity: 0 }], { duration: 250, fill: 'forwards' }).onfinish = () => done.current()
    })
    return () => { gone = true }
  }, [api, stage, ready, id, step, around])
  useEffect(() => {
    const box = stage.current, title = box.querySelector('h1'), row = box.querySelector('.stage-row')
    api.current?.setArea((title.offsetTop + title.offsetHeight * .62) / box.clientHeight, (row.offsetTop + 6) / box.clientHeight)
  }, [api, stage, ready, fit, id])
  useEffect(() => { api.current?.setOpen(isOpen) }, [api, ready, isOpen, id])
  useEffect(() => () => { scene.current = null }, [scene])
  return <canvas ref={canvas} aria-hidden="true" />
}

export function LiveMenu({ t, local, language, category, dishId, onSelect, onOpen, onAdd, cartItems, onCartChange, onBuilder, onDrop, Modal }) {
  const [finderOpen, setFinderOpen] = useState(false)
  const [step, setStep] = useState(1)
  const [in3d, setIn3d] = useState(canPlayStage)
  const [ready, setReady] = useState(false)
  const [shown, setShown] = useState(false) // the first dish is on screen in 3D
  const [open, setOpen] = useState('') // the dish taken apart
  const stage = useRef(null), scene = useRef(null), tabs = useRef(null), strip = useRef(null), order = useRef(null), settled = useRef(false)

  // One continuous row: the weekly combo first, then every dish by category.
  const drop = getDropState()
  const dishes = drop.active ? [dropProduct, ...products] : products
  const dish = dishes.find(p => p.id === dishId) ?? products.find(p => p.category === category) ?? dishes[0]
  const index = dishes.indexOf(dish)
  const shelf = dishes.filter(p => p.category === dish.category)
  const isDrop = dish === dropProduct

  const countOf = test => cartItems.reduce((n, item) => test(item) ? n + item.quantity : n, 0)
  const lines = cartItems.filter(item => item.id === dish.id)
  const last = lines.at(-1)
  const count = countOf(item => item.id === dish.id)
  const available = isProductAvailable(dish)
  const canAdd = available && count < 99 && (!isDrop || getDropHeadroom(drop, count) > 0)
  const name = local(dish.name)
  const label = isDrop ? t('dropOfWeek') : dish.badge ? t(dish.badge) : dish.availableUntil ? t('untilTime').replace('{time}', dish.availableUntil) : ''

  function show(next) {
    if (next.id === dish.id) return
    const by = dishes.indexOf(next) - index
    setStep(by > 0 ? 1 : -1)
    onSelect(next)
  }
  const move = by => { setStep(by); onSelect(dishes[(index + by + dishes.length) % dishes.length]) }
  const swipe = useSwipe(move, share => scene.current?.setDrag(share)), tabsDrag = useDragScroll(), stripDrag = useDragScroll()
  const isOpen = open === dish.id, look = lookOf(dish), fit = useFitTitle(stage, name)
  const toggle = () => setOpen(isOpen ? '' : dish.id)
  const add = () => { scene.current?.hop(); onAdd(dish, 1, last?.selected ?? [], order.current) }

  useEffect(() => {
    centre(tabs.current, settled.current)
    centre(strip.current, settled.current)
    settled.current = true
  }, [dish.id, language])
  const around = [1, -1, 2].map(by => dishes[(index + by + dishes.length) % dishes.length].id).join()
  // The header lies on the poster and takes its ink.
  useEffect(() => {
    const root = document.documentElement
    root.classList.add('on-menu')
    return () => { root.classList.remove('on-menu'); root.style.removeProperty('--menu-ink') }
  }, [])
  useEffect(() => { document.documentElement.style.setProperty('--menu-ink', look.ink) }, [look])
  useEffect(() => {
    function keydown(e) {
      if (e.repeat || e.altKey || e.ctrlKey || e.metaKey || document.querySelector('[role="dialog"]')) return
      if (e.key === 'ArrowRight') move(1)
      else if (e.key === 'ArrowLeft') move(-1)
    }
    window.addEventListener('keydown', keydown)
    return () => window.removeEventListener('keydown', keydown)
  })

  return <><main ref={stage} className={'stage-menu' + (look.ink === '#ffffff' ? ' is-dark' : '') + (ready ? ' is-ready' : '')}
    style={{ '--step': step, '--ground': look.ground, '--ink': look.ink, '--word': look.word }} {...swipe}>
    <div className="menu-wash" key={'wash-' + dish.id} />
    <Title name={name} fit={fit} id={dish.id} key={'name-' + dish.id} />
    {in3d
      ? <>{!shown && <img className="menu-still" key={'still-' + dish.id} src={spriteOf(dish)} alt="" draggable={false} />}
        <DishStage fit={fit} stage={stage} scene={scene} id={dish.id} step={step} around={around} isOpen={isOpen} ready={ready} onReady={() => setReady(true)} onShown={() => setShown(true)} onFail={() => { setReady(false); setIn3d(false) }} /></>
      : <img className="menu-photo" key={'photo-' + dish.id} src={image(dish.image)} alt={name} draggable={false} style={{ objectPosition: dish.objectPosition }} />}
    {in3d && ready && <div className="menu-hit" onClick={toggle} />}
    <div className="stage-top">
      <nav className="stage-tabs drag-scroll" ref={tabs} {...tabsDrag} aria-label={t('menu')}>
        {categories.map(c => {
          const inCart = countOf(item => findProduct(item.id)?.category === c)
          return <button type="button" key={c} aria-current={dish.category === c ? 'true' : undefined}
            aria-label={inCart ? t('categoryInCart').replace('{category}', t(c)).replace('{count}', inCart) : undefined}
            onClick={() => show(products.find(p => p.category === c))}>{t(c)}{inCart > 0 && <sup>{inCart}</sup>}</button>
        })}
      </nav>
      <button type="button" className="stage-find" aria-label={t('search')} onClick={() => setFinderOpen(true)}><Search size={20} aria-hidden="true" /><span>{t('search')}</span></button>
    </div>

    <div className="stage-row">
    <div className="stage-dish" key={dish.id} aria-live="polite">
      {label && <p className={'stage-label' + (dish.availableUntil ? ' is-note' : '')}>{label}</p>}
      <p className="stage-desc">{local(dish.desc)}</p>
      {in3d && ready && <button type="button" className="quiet-link stage-split" onClick={toggle}>{t(isOpen ? 'menuClose' : 'menuOpen')}</button>}
    </div>
    <div className="stage-order" ref={order}>
      <p className="stage-price">{isDrop && <s>{menuMoney(dish.regularPrice, language).replace(/[^\d\s.,]/g, '').trim()}</s>}{menuMoney(dish.price, language)}</p>
      {count > 0
        ? <div className="stage-stepper" role="group" aria-label={t('quantity')}>
          <button type="button" aria-label={t('decreaseQuantity')} onClick={() => onCartChange(last.key, last.quantity - 1)}><Minus size={20} /></button>
          <span aria-live="polite">{t('inCartShort').replace('{count}', count)}</span>
          <button type="button" className="dish-add" aria-label={t('increaseQuantity')} disabled={!canAdd} onClick={add}><Plus size={20} /></button>
        </div>
        : <button type="button" className="stage-add dish-add" disabled={!canAdd} onClick={add}>{t(available ? 'add' : 'unavailable')}{available && <Plus size={20} aria-hidden="true" />}</button>}
      {isDrop ? <button type="button" className="quiet-link" onClick={onDrop}>{t('menuDetails')}</button>
        : <button type="button" className="quiet-link" onClick={() => onOpen(dish, 1)}>{t(dish.category === 'burgers' ? 'extras' : 'photoDetails')}</button>}
      <ShareDish key={dish.id} product={dish} t={t} local={local} compact />
    </div>
    </div>

    <div className="stage-shelf">
      <div className="stage-strip drag-scroll" key={dish.category} ref={strip} {...stripDrag} role="group" aria-label={t(dish.category)}>
        {shelf.map(p => {
          const inCart = countOf(item => item.id === p.id)
          return <button type="button" key={p.id} aria-current={p === dish ? 'true' : undefined} aria-label={local(p.name)} onClick={() => show(p)}>
            <img src={spriteOf(p)} alt="" draggable={false} loading="lazy" />
            <span>{local(p.name)}</span>{inCart > 0 && <b>{inCart}</b>}
          </button>
        })}
        <button type="button" className="stage-build" onClick={() => onBuilder(dish.category)}>
          <i aria-hidden="true"><Plus size={22} /></i><span>{t('builderTitle')}</span>
        </button>
      </div>
      <div className="stage-arrows">
        <button type="button" aria-label={t('previous')} onClick={() => move(-1)}><ArrowLeft size={22} /></button>
        <button type="button" aria-label={t('next')} onClick={() => move(1)}><ArrowRight size={22} /></button>
      </div>
    </div>
  </main>
    {finderOpen && <MoodFinderSheet t={t} local={local} language={language} Modal={Modal} onClose={() => setFinderOpen(false)}
      onPick={p => { setFinderOpen(false); show(p) }} />}
  </>
}
