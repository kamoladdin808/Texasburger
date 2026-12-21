import React, { useLayoutEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react'
import { products } from './data'

const photos = ['texas', 'combo', 'fries', 'classic', 'sharing'].map(id => products.find(p => p.id === id))
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

export function FoodGallery({ t, local, Modal }) {
  const viewport = useRef(null)
  const track = useRef(null)
  const stops = useRef([0])
  const drag = useRef(null)
  const suppressClick = useRef(false)
  const [current, setCurrent] = useState(0)
  const [last, setLast] = useState(0)
  const [preview, setPreview] = useState(null)

  function nearest(position) {
    return stops.current.reduce((best, value, index, values) =>
      Math.abs(value - position) < Math.abs(values[best] - position) ? index : best, 0)
  }
  function go(index) {
    const target = Math.max(0, Math.min(stops.current.length - 1, index))
    viewport.current?.scrollTo({ left: stops.current[target], behavior: reduced() ? 'instant' : 'smooth' })
  }

  useLayoutEffect(() => {
    const view = viewport.current, rail = track.current
    let frame = 0
    const update = () => { setCurrent(nearest(view.scrollLeft)) }
    const measure = () => {
      const max = Math.max(0, view.scrollWidth - view.clientWidth)
      const first = rail.firstElementChild.offsetLeft
      const positions = [...rail.children].map(card => Math.min(max, card.offsetLeft - first))
      stops.current = positions.filter((value, index) => index === 0 || Math.abs(value - positions[index - 1]) > 1)
      setLast(stops.current.length - 1)
      update()
    }
    const onScroll = () => {
      if (frame) return
      frame = requestAnimationFrame(() => { frame = 0; update() })
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(view)
    observer.observe(rail)
    view.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      observer.disconnect()
      view.removeEventListener('scroll', onScroll)
      cancelAnimationFrame(frame)
    }
  }, [])

  function pointerDown(event) {
    suppressClick.current = false
    if (event.pointerType !== 'mouse' || event.button !== 0) return
    drag.current = { id: event.pointerId, x: event.clientX, left: viewport.current.scrollLeft, moved: false }
  }
  function pointerMove(event) {
    const state = drag.current
    if (!state || state.id !== event.pointerId) return
    const delta = event.clientX - state.x
    if (!state.moved && Math.abs(delta) < 7) return
    const view = viewport.current
    if (!state.moved) {
      state.moved = true
      view.classList.add('is-dragging')
      view.setPointerCapture(event.pointerId)
    }
    event.preventDefault()
    view.scrollLeft = state.left - delta
  }
  function finishDrag(event) {
    const state = drag.current
    if (!state || state.id !== event.pointerId) return
    drag.current = null
    if (!state.moved) return
    const view = viewport.current
    const target = nearest(view.scrollLeft)
    suppressClick.current = true
    view.classList.remove('is-dragging')
    if (view.hasPointerCapture(event.pointerId)) view.releasePointerCapture(event.pointerId)
    go(target)
  }

  return <section className="gallery-showcase" aria-label={t('galleryTitle')}>
    <div className="wrap gallery-showcase-heading">
      <div><div className="eyebrow eyebrow-light"><span aria-hidden="true">★</span>{t('galleryLabel')}<i /></div><h2>{t('galleryTitle')}</h2></div>
      <div className="gallery-controls">
        <span className="gallery-counter" aria-live="polite">{String(current + 1).padStart(2, '0')} / {String(last + 1).padStart(2, '0')}</span>
        <button type="button" onClick={() => go(current - 1)} disabled={current <= 0} aria-label={t('previous')}><ArrowLeft size={19} /></button>
        <button type="button" onClick={() => go(current + 1)} disabled={current >= last} aria-label={t('next')}><ArrowRight size={19} /></button>
      </div>
    </div>
    <div className="gallery-viewport" ref={viewport} tabIndex={0} role="region" aria-label={t('galleryTitle')}
      onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={finishDrag} onPointerCancel={finishDrag}
      onPointerLeave={event => { if (drag.current && !drag.current.moved) finishDrag(event) }}
      onClickCapture={event => {
        if (suppressClick.current && event.detail !== 0) { event.preventDefault(); event.stopPropagation(); suppressClick.current = false }
      }}
      onKeyDown={event => {
        if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
          event.preventDefault()
          go(nearest(viewport.current.scrollLeft) + (event.key === 'ArrowRight' ? 1 : -1))
        }
      }}>
      <div className="gallery-rail" ref={track}>
        {photos.map((p, i) => <button type="button" className="gallery-print" key={p.id} onClick={() => setPreview(p)} aria-label={local(p.name)}>
          <img src={'/images/' + p.image + '.jpg'} alt="" loading="lazy" draggable={false} />
          <span className="gallery-print-caption"><small>0{i + 1}</small><strong>{local(p.name)}</strong><ArrowUpRight size={21} /></span>
        </button>)}
      </div>
    </div>
    {preview && <Modal onClose={() => setPreview(null)} label={local(preview.name)} className="gallery-lightbox">
      <img src={'/images/' + preview.image + '.jpg'} alt={local(preview.name)} />
    </Modal>}
  </section>
}
