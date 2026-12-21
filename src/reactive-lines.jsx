import React, { useLayoutEffect, useRef } from 'react'
import gsap from 'gsap'

// A lightweight SVG interpretation of cursor-reactive line fields.
export function ReactiveLines() {
  const svg = useRef(null)
  useLayoutEffect(() => {
    const el = svg.current, parent = el.parentElement
    const paths = [...el.querySelectorAll('path')]
    const point = { x: 0, y: 0 }
    const draw = () => paths.forEach((path, i) => {
      const y = 12 + i * 24
      path.setAttribute('d', 'M -30 ' + y + ' C 120 ' + (y - 34 + point.y) + ', 390 ' + (y + 34 - point.y) + ', 630 ' + (y - 8 + point.x * 0.3))
    })
    draw()
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !window.matchMedia('(pointer: fine)').matches) return
    const move = e => {
      const b = parent.getBoundingClientRect()
      gsap.to(point, { x: ((e.clientX - b.left) / b.width - 0.5) * 45, y: ((e.clientY - b.top) / b.height - 0.5) * 95, duration: 0.65, ease: 'power2.out', overwrite: true, onUpdate: draw })
    }
    const leave = () => gsap.to(point, { x: 0, y: 0, duration: 0.7, ease: 'power2.out', overwrite: true, onUpdate: draw })
    parent.addEventListener('pointermove', move)
    parent.addEventListener('pointerleave', leave)
    return () => { parent.removeEventListener('pointermove', move); parent.removeEventListener('pointerleave', leave); gsap.killTweensOf(point) }
  }, [])
  return <svg ref={svg} className="reactive-lines" viewBox="0 0 600 440" preserveAspectRatio="none" aria-hidden="true">
    {Array.from({ length: 19 }, (_, i) => <path key={i} fill="none" />)}
  </svg>
}
