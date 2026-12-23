import React, { useEffect, useRef, useState } from 'react'
import { restaurantDetails } from './data'
import { canPlayStage } from './device'
import { useScene } from './use-scene'
import { beatName, contactBeats, ramp, restaurantClock } from './story-beats'
import { Words, markStory, useSmoothScroll, useStoryHeader, useTurn } from './story'

const outside = { className: 'quiet-link', target: '_blank', rel: 'noreferrer' }
const loadScene = () => import('./contact-scene').then((module) => module.prepareContactScene())

function ContactMap({ t }) {
  const box = useRef(null)
  const [open, setOpen] = useState(() => typeof IntersectionObserver === 'undefined')
  // Google's map is heavy: it starts when it is near and the page rests, never in the middle of a scroll.
  useEffect(() => {
    if (open) return
    let near = false, timer = 0
    const wait = () => { clearTimeout(timer); if (near) timer = setTimeout(() => setOpen(true), 180) }
    const sight = new IntersectionObserver(([entry]) => { near = entry.isIntersecting; wait() }, { rootMargin: '100% 0px' })
    sight.observe(box.current)
    window.addEventListener('scroll', wait, { passive: true })
    return () => { clearTimeout(timer); sight.disconnect(); window.removeEventListener('scroll', wait) }
  }, [open])
  return <div className="contact-map" ref={box}><iframe title={t('mapTitle')} src={open ? restaurantDetails.mapsEmbed : undefined} referrerPolicy="no-referrer-when-downgrade" allowFullScreen /></div>
}

// Everything on one still page: for reduced motion and browsers without WebGL.
function ContactSheet({ t, local }) {
  return <main className="contact">
    <div className="contact-info">
      <h1>{t('contact')}</h1>
      <div className="contact-phone"><span>{t('orderByPhone')}</span><a href={'tel:' + restaurantDetails.phoneDigits}>{restaurantDetails.phone}</a></div>
      <dl className="contact-list">
        <div><dt>{t('address')}</dt><dd>{local(restaurantDetails.address)}
          <p><a {...outside} href={restaurantDetails.routeUrl}>{t('buildRoute')}</a><a {...outside} href={restaurantDetails.yandexUrl}>{t('openInMaps')}</a></p></dd></div>
        <div><dt>{t('hours')}</dt><dd>{local(restaurantDetails.hours)}</dd></div>
        <div><dt>Instagram</dt><dd><a {...outside} href={restaurantDetails.instagram}>{restaurantDetails.instagramHandle}</a></dd></div>
      </dl>
    </div>
    <ContactMap t={t} />
  </main>
}

function useRestaurantClock() {
  const [now, setNow] = useState(restaurantClock)
  useEffect(() => {
    const timer = setInterval(() => setNow(restaurantClock()), 1000)
    return () => clearInterval(timer)
  }, [])
  return now
}

function ContactStory({ t, local, onFail }) {
  const track = useRef(null), pin = useRef(null), canvas = useRef(null), map = useRef(null)
  const [beat, setBeat] = useState('call')
  const [ready, setReady] = useState(false)
  const now = useRestaurantClock()
  useSmoothScroll()
  useStoryHeader()
  // Only what changed is written: every step repaints the map.
  const drawn = useRef({})
  const write = (key, value, target) => { if (target.current && drawn.current[key] !== value) { drawn.current[key] = value; target.current.style.setProperty(key, value) } }
  const scene = useScene({ track, pin, canvas, load: loadScene, onFail, onReady: () => setReady(true), onProgress: (progress, box) => {
    markStory(box.bottom > window.innerHeight * .5)
    write('--at', progress > contactBeats.hours && progress < contactBeats.find ? '28%' : '72%', pin)
    // The pin has landed: the map opens from that point.
    write('--open', ramp(box.bottom, window.innerHeight * 1.02, window.innerHeight * .25).toFixed(2), map)
    setBeat(beatName(contactBeats, progress))
  } })
  const turn = useTurn(scene)
  const ring = () => scene.current?.ring()
  const card = (id, extra = '') => ({ className: 'story-card' + extra + (beat === id ? ' is-active' : ''), inert: beat !== id })
  return <main>
    <section className={'story contact-story' + (ready ? ' is-ready' : '')} ref={track}>
      <div className="story-pin" ref={pin}>
        <canvas ref={canvas} aria-hidden="true" {...turn} />
        <div {...card('call', ' has-veil')}>
          <h1><Words text={t('contact')} /></h1>
          <p className="story-label">{t('orderByPhone')}</p>
          <a className="story-phone" href={'tel:' + restaurantDetails.phoneDigits} onPointerEnter={ring} onFocus={ring}>{restaurantDetails.phone}</a>
          <div className="story-links">
            <a {...outside} href={restaurantDetails.routeUrl}>{t('buildRoute')}</a>
            <a {...outside} href={restaurantDetails.instagram}>Instagram</a>
          </div>
        </div>
        <div {...card('hours', ' is-right')}>
          <p className="story-label">{t('urgenchTime')}</p>
          <time dateTime={now.text}>{now.text}</time>
          <p className={'story-status' + (now.open ? ' is-open' : '')}>{t(now.open ? 'openNow' : 'closedNow')}</p>
        </div>
        <div {...card('find')}>
          <h2><Words text={t('visitTitle')} /></h2>
          <p>{local(restaurantDetails.hours)}</p>
          <div className="story-links">
            <a {...outside} href={restaurantDetails.routeUrl}>{t('buildRoute')}</a>
            <a {...outside} href={restaurantDetails.yandexUrl}>{t('openInMaps')}</a>
          </div>
        </div>
      </div>
    </section>
    <section className="contact-place" ref={map}><ContactMap t={t} /></section>
  </main>
}

export function ContactPage(props) {
  const [story, setStory] = useState(canPlayStage)
  return story ? <ContactStory {...props} onFail={() => setStory(false)} /> : <ContactSheet {...props} />
}
