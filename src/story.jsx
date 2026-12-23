// Parts shared by the pinned 3D stories of the About and Contact pages.
import React, { useLayoutEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { smoothScroll } from './home-motion'

export function useSmoothScroll() {
  useLayoutEffect(() => {
    gsap.registerPlugin(ScrollTrigger)
    const media = gsap.matchMedia()
    smoothScroll(media)
    return () => media.revert()
  }, [])
}

// While the story fills the screen, the header lies on top of it without a background.
export function markStory(on) { document.documentElement.classList.toggle('on-story', on) }
export function useStoryHeader() {
  useLayoutEffect(() => { markStory(true); return () => markStory(false) }, [])
}

// Drag turns the burger, a tap makes it jump. Vertical swipes still scroll the page.
export function useTurn(scene) {
  const drag = useRef(null)
  const release = (event) => {
    const from = drag.current
    drag.current = null
    if (!from) return
    scene.current?.endDrag()
    if (event.type === 'pointerup' && Math.hypot(event.clientX - from.startX, event.clientY - from.startY) < 7) scene.current?.tap()
  }
  return {
    onPointerDown(event) {
      drag.current = { startX: event.clientX, startY: event.clientY, x: event.clientX, time: event.timeStamp }
      event.currentTarget.setPointerCapture(event.pointerId)
      scene.current?.startDrag()
    },
    onPointerMove(event) {
      const from = drag.current
      if (!from) return
      scene.current?.drag(event.clientX - from.x, (event.timeStamp - from.time) / 1000)
      from.x = event.clientX
      from.time = event.timeStamp
    },
    onPointerUp: release,
    onPointerCancel: release
  }
}

// Words rise from behind their own line when the card becomes active.
export function Words({ text }) {
  return text.split(' ').map((word, i) => <React.Fragment key={i}>{i > 0 && ' '}<span className="rise"><span style={{ '--i': i }}>{word}</span></span></React.Fragment>)
}
