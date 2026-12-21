import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { menuMoney, prefersReducedMotion } from './menu-utils'

export function useReducedMotion() {
  const [reduced, setReduced] = useState(prefersReducedMotion)
  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setReduced(media.matches)
    update()
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])
  return reduced
}

// The displayed number is also the starting point if a second change interrupts the count.
export function AnimatedMoney({ value, language, animationKey, onFinish, className = '' }) {
  const element = useRef(null)
  const current = useRef(value)
  const first = useRef(true)
  const finish = useRef(onFinish)
  finish.current = onFinish
  const reduced = useReducedMotion()
  useLayoutEffect(() => {
    const el = element.current
    if (!el) return
    if (first.current) {
      first.current = false
      el.textContent = menuMoney(value, language)
      current.current = value
      return
    }
    if (reduced || current.current === value) {
      current.current = value
      el.textContent = menuMoney(value, language)
      return
    }
    const counter = { value: current.current }
    const tween = gsap.to(counter, {
      value, duration: 0.5, ease: 'power2.out',
      onUpdate: () => {
        const snapped = Math.round(counter.value / 500) * 500
        current.current = snapped
        el.textContent = menuMoney(snapped, language)
      },
      onComplete: () => {
        current.current = value
        el.textContent = menuMoney(value, language)
        finish.current?.()
      }
    })
    return () => tween.kill()
  }, [value, language, animationKey, reduced])
  return <span ref={element} className={'animated-money ' + className}>{menuMoney(value, language)}</span>
}

export function sweepPill(element) {
  if (!element || prefersReducedMotion()) return
  const shine = element.querySelector('.live-pill-shine')
  if (!shine) return
  gsap.killTweensOf(shine)
  gsap.fromTo(shine, { xPercent: -160, opacity: 0 }, {
    xPercent: 160, opacity: 1, duration: 0.6, ease: 'power1.inOut',
    onComplete: () => gsap.set(shine, { opacity: 0 })
  })
}

export function MenuFlight({ flight, onLand, onDone }) {
  const root = useRef(null)
  const callbacks = useRef({ onLand, onDone })
  callbacks.current = { onLand, onDone }
  useLayoutEffect(() => {
    if (!root.current || prefersReducedMotion()) {
      callbacks.current.onDone(flight.id)
      return
    }
    const thumb = root.current.querySelector('.menu-flight-thumb')
    const starts = [...root.current.querySelectorAll('.menu-spark-start')]
    const ends = [...root.current.querySelectorAll('.menu-spark-end')]
    const { from, to } = flight
    const point = { t: 0 }
    const arc = Math.min(130, Math.hypot(to.x - from.x, to.y - from.y) * 0.22)
    const timeline = gsap.timeline({ onComplete: () => callbacks.current.onDone(flight.id) })
    gsap.set(thumb, { x: from.x - 18, y: from.y - 18, scale: 1 })
    timeline.to(point, {
      t: 1, duration: 0.6, ease: 'power1.inOut',
      onUpdate: () => {
        const t = point.t
        gsap.set(thumb, {
          x: from.x + (to.x - from.x) * t - 18,
          y: from.y + (to.y - from.y) * t - Math.sin(Math.PI * t) * arc - 18,
          scale: 1 - t * 0.45
        })
      }
    }, 0)
    timeline.set(thumb, { visibility: 'hidden' }, 0.6)
    timeline.call(() => callbacks.current.onLand(), [], 0.6)
    function burst(nodes, at, distance, duration) {
      nodes.forEach((node, i) => {
        const angle = (i / nodes.length) * Math.PI * 2 + 0.35
        timeline.fromTo(node, { x: 0, y: 0, scale: 0.5, opacity: 1 }, {
          x: Math.cos(angle) * distance, y: Math.sin(angle) * distance,
          scale: 0, opacity: 0, duration, ease: 'power2.out', immediateRender: false
        }, at)
      })
    }
    burst(starts, 0, 25, 0.4)
    burst(ends, 0.6, 17, 0.3)
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    const stop = () => {
      if (!media.matches) return
      timeline.kill()
      callbacks.current.onDone(flight.id)
    }
    media.addEventListener('change', stop)
    return () => {
      media.removeEventListener('change', stop)
      timeline.kill()
    }
  }, [flight])
  return <div className="menu-flight-layer" ref={root} aria-hidden="true">
    <img className="menu-flight-thumb" src={'/images/' + flight.image + '.jpg'} alt="" draggable={false} />
    {[flight.from, flight.to].map((point, group) =>
      Array.from({ length: group ? 4 : 6 }, (_, i) => <i key={group + ':' + i}
        className={'menu-spark ' + (group ? 'menu-spark-end' : 'menu-spark-start')}
        style={{ left: point.x, top: point.y }} />))}
  </div>
}

