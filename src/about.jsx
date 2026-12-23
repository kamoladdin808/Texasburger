import React, { useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'
import { restaurantDetails } from './data'
import { canPlayStage } from './device'
import { useScene } from './use-scene'
import { aboutBeats, beatName, dayClock, dayPart, ramp } from './story-beats'
import { Words, markStory, useSmoothScroll, useStoryHeader, useTurn } from './story'

const loadScene = () => import('./about-scene').then((module) => module.prepareAboutScene())
// Sky behind the burger: evening coals, then noon, sunset and night.
const skies = [[0, [150, 92, 46]], [.35, [166, 96, 44]], [.6, [168, 62, 26]], [.78, [96, 26, 40]], [.9, [26, 30, 66]], [1, [18, 24, 58]]]
const coals = [64, 18, 8]
const mix = (from, to, t) => from.map((value, i) => Math.round(value + (to[i] - value) * t))
function skyAt(progress) {
  const day = dayPart(progress)
  const next = Math.max(1, skies.findIndex(([part]) => part >= day))
  const sky = mix(skies[next - 1][1], skies[next][1], ramp(day, skies[next - 1][0], skies[next][0]))
  const daily = ramp(progress, aboutBeats.day - .03, aboutBeats.day + .02) * (1 - ramp(progress, aboutBeats.table - .02, aboutBeats.table + .05))
  return 'rgb(' + mix(coals, sky, daily).join(' ') + ')'
}
const picture = (name) => '/images/about-' + name + '.webp'

// Quiet motion only: the title rises line by line, pictures drift slower than the page.
function useAboutMotion(root, language) {
  useLayoutEffect(() => {
    gsap.registerPlugin(ScrollTrigger, SplitText)
    const media = gsap.matchMedia()
    let alive = true
    media.add('(prefers-reduced-motion: no-preference)', () => {
      const q = gsap.utils.selector(root)
      const splits = []
      const context = gsap.context(() => {
        gsap.from(q('.about-hero img'), { scale: 1.06, duration: 2.4, ease: 'power3.out' })
        gsap.to(q('.about-hero picture'), { yPercent: 12, ease: 'none',
          scrollTrigger: { trigger: q('.about-hero')[0], start: 'top top', end: 'bottom top', scrub: true } })
        gsap.fromTo(q('.about-macro img'), { yPercent: -7 }, { yPercent: 7, ease: 'none',
          scrollTrigger: { trigger: q('.about-macro')[0], start: 'top bottom', end: 'bottom top', scrub: true } })
      }, root)
      const splitContext = gsap.context(() => {}, root)
      const start = () => splitContext.add(() => {
        q('[data-lines]').forEach((element) => {
          const split = new SplitText(element, { type: 'lines', mask: 'lines' })
          splits.push(split)
          gsap.from(split.lines, { yPercent: 105, duration: 1.2, ease: 'expo.out', stagger: .09, onComplete: () => split.revert(),
            scrollTrigger: { trigger: element, start: 'top 88%', once: true } })
        })
        ScrollTrigger.refresh()
      })
      if (document.fonts?.status === 'loaded') start(); else document.fonts?.ready.then(() => { if (alive) start() })
      return () => { splitContext.revert(); splits.forEach((split) => split.revert()); context.revert() }
    })
    return () => { alive = false; media.revert() }
  }, [root, language])
}

// The still page: for reduced motion and browsers without WebGL.
function AboutSheet({ t, local, language }) {
  const root = useRef(null)
  useAboutMotion(root, language)
  return <main className="about" ref={root} key={language}>
    <section className="about-hero">
      <picture><img src={picture('hero')} alt={t('altAbout')} width="2400" height="1350" /></picture>
      <h1 data-lines>{t('aboutTitle')}</h1>
    </section>
    <section className="about-story">
      <p data-lines>{t('storyText')}</p>
      <Link className="quiet-link" to="/menu">{t('explore')}</Link>
    </section>
    <section className="about-kitchen">
      <div className="about-macro"><img src={picture('macro')} alt="" loading="lazy" width="1400" height="1750" /></div>
      <div className="about-rules">
        <h2>{t('values')}</h2>
        {[1, 2, 3].map((i) => <article key={i}><h3>{t('value' + i)}</h3><p>{t('value' + i + 'Text')}</p></article>)}
      </div>
    </section>
    <Visit t={t} local={local} />
  </main>
}

function Visit({ t, local }) {
  return <section className="about-visit">
      <h2 data-lines>{t('visitTitle')}</h2>
      <p>{t('aboutText')}</p>
      <div className="about-visit-foot">
        <a className="quiet-link" href={restaurantDetails.routeUrl} target="_blank" rel="noreferrer">{t('buildRoute')}</a>
        <a className="quiet-link" href={'tel:' + restaurantDetails.phoneDigits}>{restaurantDetails.phone}</a>
        <span>{local(restaurantDetails.hours)}</span>
      </div>
    </section>
}

function AboutStory({ t, local, language, onFail }) {
  const track = useRef(null), pin = useRef(null), canvas = useRef(null), clock = useRef(null)
  const [beat, setBeat] = useState('grill')
  const [ready, setReady] = useState(false)
  useSmoothScroll()
  useStoryHeader()
  const drawn = useRef({}), read = useRef(null)
  const scene = useScene({ track, pin, canvas, load: loadScene, onFail, onReady: () => setReady(true), onProgress: (progress, box) => {
    // Only what changed is written: the glow behind the burger repaints the whole screen.
    const write = (key, value, target = pin) => { if (drawn.current[key] !== value) { drawn.current[key] = value; target.current.style.setProperty(key, value) } }
    const name = beatName(aboutBeats, progress)
    markStory(box.bottom > window.innerHeight * .5)
    write('--sky', skyAt(progress))
    write('--at', { grill: '68%', flip: '30%', build: '72%' }[name] ?? '50%')
    write('--read', ramp(progress, aboutBeats.build + .02, aboutBeats.build + .19).toFixed(3), read)
    write('--day', (ramp(progress, aboutBeats.day - .01, aboutBeats.day + .035) * (1 - ramp(progress, aboutBeats.table - .025, aboutBeats.table + .01))).toFixed(3))
    const hour = dayClock(dayPart(progress))
    if (drawn.current.hour !== hour) clock.current.textContent = drawn.current.hour = hour
    setBeat(name)
  } })
  const turn = useTurn(scene)
  const card = (id, extra = '') => ({ className: 'story-card' + extra + (beat === id ? ' is-active' : ''), inert: beat !== id })
  const words = t('storyText').split(' ')
  return <main className="about">
    <section className={'story about-story-page' + (ready ? ' is-ready' : '')} ref={track}>
      <div className="story-pin" ref={pin}>
        <p className="story-time" ref={clock} aria-hidden="true">11:00</p>
        <canvas ref={canvas} aria-hidden="true" {...turn} />
        <div {...card('grill', ' is-low')}>
          <h1><Words text={t('aboutTitle')} /></h1>
          <button type="button" className="quiet-link" onClick={() => scene.current?.tap()}>{t('flipPatty')}</button>
        </div>
        <div {...card('flip', ' is-right has-veil')}><h2><Words text={t('value1')} /></h2><p>{t('value1Text')}</p></div>
        <div {...card('build')}>
          <p className="story-read" ref={read} style={{ '--n': words.length + 1 }}>{words.map((word, i) => <span key={i} style={{ '--i': i }}>{word} </span>)}</p>
          <Link className="quiet-link" to="/menu">{t('explore')}</Link>
        </div>
        <div {...card('day', ' is-foot')}><h2><Words text={t('value2')} /></h2><p>{t('value2Text')}</p></div>
        <div {...card('table', ' has-veil')}><h2><Words text={t('value3')} /></h2><p>{t('value3Text')}</p><Link className="quiet-link" to="/menu">{t('explore')}</Link></div>
      </div>
    </section>
    <Visit t={t} local={local} key={language} />
  </main>
}

export function AboutPage(props) {
  const [story, setStory] = useState(canPlayStage)
  return story ? <AboutStory {...props} onFail={() => setStory(false)} /> : <AboutSheet {...props} />
}
