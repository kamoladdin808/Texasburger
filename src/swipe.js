import { useRef } from 'react'
import { prefersReducedMotion } from './menu-utils'

const START = 8, FAR = 60, FLICK = 24, FAST = .35

// A drag must not also press the button it began on.
function useClickGuard() {
  const dragged = useRef(false)
  return {
    block() { dragged.current = true; setTimeout(() => { dragged.current = false }) },
    onClickCapture(e) { if (dragged.current) { e.preventDefault(); e.stopPropagation() } }
  }
}
const scrolls = el => el && el.scrollWidth > el.clientWidth + 1

// Finger or mouse drags the element sideways (CSS reads --drag); letting go calls onSwipe(1 or -1).
// `onDrag` hears the distance as a share of the width, and 0 at the end.
export function useSwipe(onSwipe, onDrag) {
  const drag = useRef(null)
  const { block, onClickCapture } = useClickGuard()

  function finish(e, cancelled) {
    const from = drag.current
    if (!from || from.id !== e.pointerId) return
    drag.current = null
    if (!from.moving) return
    block()
    const el = e.currentTarget
    delete el.dataset.dragging
    el.style.removeProperty('--drag')
    onDrag?.(0)
    const dx = e.clientX - from.x, far = Math.abs(dx)
    const flick = far > FLICK && far / Math.max(1, e.timeStamp - from.time) > FAST
    if (!cancelled && (far > FAR || flick)) onSwipe(dx < 0 ? 1 : -1)
  }
  return {
    onClickCapture,
    onPointerDown(e) {
      const own = e.isPrimary && e.button === 0 && !scrolls(e.target.closest('.drag-scroll'))
      drag.current = own ? { id: e.pointerId, x: e.clientX, y: e.clientY, time: e.timeStamp } : null
    },
    onPointerMove(e) {
      const from = drag.current
      if (!from || from.id !== e.pointerId) return
      const dx = e.clientX - from.x, dy = e.clientY - from.y
      if (!from.moving) {
        if (Math.abs(dy) > START && Math.abs(dy) > Math.abs(dx)) { drag.current = null; return }
        if (Math.abs(dx) < START) return
        from.moving = true
        e.currentTarget.dataset.dragging = ''
        e.currentTarget.setPointerCapture?.(e.pointerId)
      }
      e.currentTarget.style.setProperty('--drag', dx + 'px')
      onDrag?.(dx / Math.max(1, e.currentTarget.clientWidth))
    },
    onPointerUp: e => finish(e),
    onPointerCancel: e => finish(e, true)
  }
}

// Touch scrolls such a row natively; this lets a mouse pull it as well.
export function useDragScroll() {
  const drag = useRef(null)
  const { block, onClickCapture } = useClickGuard()
  function finish(e) {
    const from = drag.current
    drag.current = null
    if (!from?.moving) return
    block()
    if (!prefersReducedMotion()) e.currentTarget.scrollBy?.({ left: -from.speed * 180, behavior: 'smooth' })
  }
  return {
    onClickCapture,
    onPointerDown(e) {
      drag.current = e.pointerType !== 'touch' && e.button === 0 && scrolls(e.currentTarget)
        ? { x: e.clientX, last: e.clientX, time: e.timeStamp, left: e.currentTarget.scrollLeft, speed: 0 } : null
    },
    onPointerMove(e) {
      const from = drag.current
      if (!from) return
      if (!from.moving) {
        if (Math.abs(e.clientX - from.x) < START) return
        from.moving = true
        e.currentTarget.setPointerCapture?.(e.pointerId)
      }
      from.speed = (e.clientX - from.last) / Math.max(1, e.timeStamp - from.time)
      from.last = e.clientX
      from.time = e.timeStamp
      e.currentTarget.scrollLeft = from.left - (e.clientX - from.x)
    },
    onPointerUp: finish,
    onPointerCancel: finish
  }
}

// Brings the current item to the middle of its own row without moving the page.
export function centre(scroller, smooth) {
  const item = scroller?.querySelector('[aria-current], [aria-pressed="true"]')
  if (item) scroller.scrollTo?.({
    left: item.offsetLeft - (scroller.clientWidth - item.offsetWidth) / 2, behavior: smooth && !prefersReducedMotion() ? 'smooth' : 'instant'
  })
}
