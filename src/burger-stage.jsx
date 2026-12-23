import React, { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowDown, ArrowRight, Plus } from 'lucide-react'
import { products } from './data'
import { formatMoney as money } from './locale'
import { isProductAvailable } from './menu-utils'
import { beatAt, beats, ramp, comboEnd, stageEnd, wipe } from './stage-beats'
import { useScene } from './use-scene'

const chapters = ['bun', 'veg', 'greens', 'cheese']
const loadBurger = () => import('./burger-scene').then((module) => module.prepareBurgerScene())
const loadPyramid = () => import('./burger-pyramid').then((module) => module.preparePyramid())

function Letters({ text }) {
  let index = 0
  const total = [...text].length
  return text.split(' ').map((word, w) => <span className="letters-word" key={w}>{[...word].map((letter) => {
    const i = index++
    return <span key={i} style={{ '--i': i, '--from': i - (total - 1) / 2, '--way': i % 2 ? 1 : -1 }}>{letter}</span>
  })}</span>)
}

// Width of a word in ems, so it can fill the screen exactly whatever letters it has.
function useEms(text) {
  const guess = text.length * .56
  const [ems, setEms] = useState(guess)
  useEffect(() => {
    let gone = false
    const font = '700 100px Oswald', upper = text.toUpperCase()
    document.fonts.load(font, upper).then(() => {
      const context = document.createElement('canvas').getContext('2d')
      if (gone || !context) return
      context.font = font
      setEms(context.measureText(upper).width / 100 + upper.length * .035 + .06)
    }).catch(() => {})
    return () => { gone = true }
  }, [text])
  return ems
}

// The word, the layers, the grill, the number of patties, the roll over the menu, the builder, the fall.
// `combo` points at the weekly combo below, or is null: the burger lands in its photo.
export function BurgerStage({ t, local, language, dishes, combo, onAdd, onBuilder, onFail }) {
  const track = useRef(null), pin = useRef(null), canvas = useRef(null)
  const [beat, setBeat] = useState(0)
  const [ready, setReady] = useState(0) // how many times the scene has been set up
  const [count, setCount] = useState(1)
  const id = beats[beat].id

  const end = combo ? comboEnd : stageEnd
  // The combo slides over the pinned stage and stops. Its empty half is where the burger, the fries and the cola stand.
  const landed = useRef(0), panels = useRef(null), drawn = useRef({})
  // Reading the layout is slow, and it hardly ever changes: twice a second is enough.
  const land = (box) => {
    if (performance.now() - landed.current < 500) return
    landed.current = performance.now()
    const track = combo?.current, place = track?.querySelector('.deal-place')
    if (!place) return
    const hold = track.offsetHeight - track.firstElementChild.offsetHeight
    const width = pin.current.clientWidth, height = pin.current.clientHeight
    const header = document.querySelector('.site-header')?.offsetHeight ?? 0
    // Burger, box and bottle are 8.9 units wide together, 9.2 with a margin; the potato above them needs 5.7 units of height.
    const floor = place.offsetTop + place.offsetHeight * .88
    const unit = Math.min(place.offsetWidth * .97 / 9.2, (floor - header) / 5.7)
    const left = place.offsetLeft + (place.offsetWidth - unit * 8.9) / 2
    scene.current?.setLanding({ unit: unit / height, floor: floor / height, burger: (left + unit * 2.3) / width, fries: (left + unit * 5.8) / width, cola: (left + unit * 8.05) / width,
      at: end * (1 - hold / Math.max(1, box.height - height)) - .004 })
  }
  const onProgress = (progress, box) => {
    const root = document.documentElement
    const shown = drawn.current
    panels.current ??= pin.current.querySelectorAll('.stage-panel')
    // Only what changed is written, so the page is not restyled on every scroll step.
    const write = (key, value, apply) => { if (shown[key] !== value) { shown[key] = value; apply(value) } }
    let ink = beats[0].ink
    beats.forEach((item, i) => {
      if (!i) return
      const open = ramp(progress, item.at - wipe, item.at + wipe)
      const rest = 1 - open // a slanted sheet slides up: moving it costs nothing, cutting it repaints the screen in Firefox and Safari
      const { style } = panels.current[i]
      write('slide' + i, rest ? `translateY(${(rest * 117.5).toFixed(2)}%) skewY(${(-Math.atan(rest * .35 * window.innerHeight / box.width) * 180 / Math.PI).toFixed(3)}deg)` : 'none', (value) => { style.transform = value })
      write('seen' + i, open > 0 && ramp(progress, (beats[i + 1]?.at ?? 2) - wipe, (beats[i + 1]?.at ?? 2) + wipe) < 1 ? 'visible' : 'hidden', (value) => { style.visibility = value })
      if (open > .9) ink = item.ink
    })
    write('ink', ink, (value) => root.style.setProperty('--stage-ink', value))
    root.classList.toggle('on-stage', box.bottom > window.innerHeight - 30)
    write('leave', ramp(progress, .012, .075), (value) => pin.current.style.setProperty('--leave', value))
    write('grill', ramp(progress, beats[5].at, .52), (value) => pin.current.style.setProperty('--grill', value))
    setBeat(beatAt(progress))
    land(box)
  }
  const scene = useScene({ track, pin, canvas, load: loadBurger, end, onProgress, onFail, release: true, onReady: () => { landed.current = 0; setReady((n) => n + 1) } })
  useEffect(() => { scene.current?.setCount(count) }, [count, ready, scene])
  // The preloader has bitten through: the burger underneath jumps.
  useEffect(() => {
    const jump = () => scene.current?.hop()
    window.addEventListener('loader:open', jump)
    return () => window.removeEventListener('loader:open', jump)
  }, [scene])
  useEffect(() => {
    const root = document.documentElement
    root.classList.add('has-stage')
    return () => { root.classList.remove('has-stage', 'on-stage'); root.style.removeProperty('--stage-ink') }
  }, [])

  const drag = useRef(null)
  const down = (event) => {
    drag.current = { x: event.clientX, time: event.timeStamp }
    event.currentTarget.setPointerCapture(event.pointerId)
    scene.current?.startDrag()
  }
  const turn = (event) => {
    if (!drag.current) return
    scene.current?.drag(event.clientX - drag.current.x, (event.timeStamp - drag.current.time) / 1000)
    drag.current = { x: event.clientX, time: event.timeStamp }
  }
  const release = () => { drag.current = null; scene.current?.endDrag() }
  const add = (dish) => { scene.current?.hop(); onAdd(dish) }
  const menuWord = t('menuWord').replace('{count}', products.length)
  const name = local(dishes[0].name), dish = dishes[count - 1]

  return <section className={'stage' + (ready ? ' is-ready' : '')} ref={track} style={{ '--end': end }}>
    <div className="stage-pin" ref={pin} style={{ '--ink': beats[beat].ink }}>
      {beats.map((item, i) => <div key={item.id} className="stage-panel" aria-hidden="true" data-count={item.id === 'count' ? count : undefined}
        style={{ '--bg': item.id === 'combo' && !combo ? '#fff0da' : item.bg, '--shape': item.id === 'combo' && !combo ? '#fff0da' : item.shape, visibility: i ? 'hidden' : undefined }} />)}
      <p className="stage-word stage-title heavy" style={{ '--ems': useEms(name) }} aria-hidden="true"><Letters text={name} /></p>
      <p className={'stage-word stage-grill heavy' + (id === 'grill' ? ' is-active' : '')} style={{ '--ems': useEms(t('grillWord')) }} aria-hidden="true">{t('grillWord')}</p>
      <p className={'stage-word stage-all heavy' + (id === 'roll' ? ' is-active' : '')} style={{ '--ems': useEms(menuWord) }} aria-hidden="true">{menuWord}</p>
      <canvas ref={canvas} aria-hidden="true" onPointerDown={down} onPointerMove={turn} onPointerUp={release} onPointerCancel={release} />

      <div className="stage-open" inert={beat > 0}>
        <h1 className="sr-only">{t('heroLine')}</h1>
        <a className="stage-delivery" href="#delivery">{t('deliveryHome')}<ArrowDown size={20} aria-hidden="true" /></a>
        <div className="stage-bar">
          <strong><span className="sr-only">{name}, </span>{money(dishes[0].price, language)}</strong>
          <button type="button" className="button button-white" disabled={!isProductAvailable(dishes[0])} onClick={() => add(dishes[0])}>{t('add')}<Plus size={20} aria-hidden="true" /></button>
        </div>
      </div>

      <ol className="stage-chapters">
        {chapters.map((chapter, index) => <li key={chapter} style={{ '--shade': beats[index + 1].shape }} className={(index % 2 ? 'is-right' : '') + (id === chapter ? ' is-active' : '')}>
          <h2 className="heavy"><span>{t('layer_' + chapter)}</span></h2>
          <p>{t('layer_' + chapter + '_text')}</p>
        </li>)}
      </ol>
      <p className={'stage-note' + (id === 'grill' ? ' is-active' : '')}>{t('grillText')}</p>

      <div className={'stage-count' + (id === 'count' ? ' is-active' : '')} data-count={count} inert={id !== 'count'}>
        <h2>{t('howMany')}</h2>
        <output className="count-number heavy" htmlFor="patties" key={count}>{count}</output>
        <input id="patties" type="range" min="1" max={dishes.length} step="1" value={count} aria-label={t('howMany')}
          aria-valuetext={local(dish.name) + ', ' + money(dish.price, language)} style={{ '--fill': (count - 1) / (dishes.length - 1) }}
          onChange={(event) => setCount(Number(event.target.value))} />
        <div className="count-line"><strong>{local(dish.name)}</strong><span>{t('grams').replace('{n}', dish.weight)}</span></div>
        <div className="count-buy"><strong>{money(dish.price, language)}</strong>
          <button type="button" className="button button-ink" disabled={!isProductAvailable(dish)} onClick={() => add(dish)}>{t('add')}<Plus size={20} aria-hidden="true" /></button>
        </div>
      </div>

      <div className={'stage-more' + (id === 'roll' ? ' is-active' : '')} inert={id !== 'roll'}>
        <h2 className="sr-only">{menuWord}</h2>
        <Link className="button button-ink" to="/menu">{t('explore')}<ArrowRight size={20} aria-hidden="true" /></Link>
      </div>
      <div className={'stage-make' + (id === 'make' ? ' is-active' : '')} inert={id !== 'make'}>
        <h2 className="heavy">{t('builderTitle')}</h2>
        <button type="button" className="button button-white" onClick={() => onBuilder('burgers')}>{t('builderStart')}<Plus size={20} aria-hidden="true" /></button>
      </div>
    </div>
  </section>
}

// The closing scene: the pyramid.
export function Pyramid({ t, local, language, dish, onAdd }) {
  const track = useRef(null), pin = useRef(null), canvas = useRef(null)
  const [failed, setFailed] = useState(false)
  const scene = useScene({ track, pin, canvas, load: loadPyramid, release: true, onFail: () => setFailed(true), onProgress: (progress, box) => {
    // Burgers start falling while the scene is still sliding in.
    const entered = ramp(box.top, window.innerHeight * .45, -window.innerHeight * .75)
    scene.current?.setProgress(entered)
    pin.current.style.setProperty('--enter', ramp(box.top, window.innerHeight * .6, 0))
  } })
  const word = t('finaleWord'), ems = useEms(word)
  if (failed) return null
  return <section className="finale" ref={track}>
    <div className="finale-pin" ref={pin}>
      <h2 className="finale-word heavy" aria-label={word} style={{ '--ems': ems }}><span aria-hidden="true"><Letters text={word} /></span></h2>
      <canvas ref={canvas} aria-hidden="true" />
      <div className="finale-bar">
        <button type="button" className="button button-ink" disabled={!isProductAvailable(dish)} onClick={() => { scene.current?.hop(); onAdd(dish) }}>{t('add')}<Plus size={20} aria-hidden="true" /></button>
        <strong>{local(dish.name)}, {money(dish.price, language)}</strong>
      </div>
    </div>
  </section>
}
