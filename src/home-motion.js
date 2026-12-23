import { useLayoutEffect } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'
import Lenis from 'lenis'

export function smoothScroll(media) {
  media.add('(prefers-reduced-motion: no-preference)', () => {
    const lenis = new Lenis({ lerp: .11, anchors: true, prevent: (node) => !!node.closest?.('[role="dialog"]') })
    const tick = (time) => lenis.raf(time * 1000)
    lenis.on('scroll', ScrollTrigger.update)
    gsap.ticker.add(tick)
    gsap.ticker.lagSmoothing(0)
    return () => { gsap.ticker.remove(tick); lenis.destroy(); gsap.ticker.lagSmoothing(500, 33) }
  })
}

// Smooth scroll and scroll-driven motion for the home page. Nothing runs with reduced motion.
export function useHomeMotion(root, language) {
  useLayoutEffect(() => {
    gsap.registerPlugin(ScrollTrigger, SplitText)
    const media = gsap.matchMedia()
    let alive = true

    smoothScroll(media)

    media.add('(prefers-reduced-motion: no-preference)', () => {
      const q = gsap.utils.selector(root)
      const splits = []
      const build = () => {
        if (!alive) return
        q('[data-rise]').forEach((element) => {
          const split = new SplitText(element, { type: 'words', mask: 'words' })
          splits.push(split)
          gsap.from(split.words, { yPercent: 115, rotate: 5, transformOrigin: '0 100%', duration: 1, ease: 'expo.out', stagger: .07,
            scrollTrigger: { trigger: element, start: 'top 86%', once: true } })
        })
        ScrollTrigger.refresh()
      }
      const context = gsap.context(() => {
        if (q('.board')[0]) gsap.from(q('.board li'), { yPercent: 60, opacity: 0, duration: .8, ease: 'expo.out', stagger: .06,
          scrollTrigger: { trigger: q('.board ul')[0], start: 'top 82%', once: true } })
      }, root)
      const splitContext = gsap.context(() => {}, root)
      const start = () => splitContext.add(build)
      if (document.fonts?.status === 'loaded') start(); else document.fonts?.ready.then(() => { if (alive) start() })
      return () => { splitContext.revert(); splits.forEach((split) => split.revert()); context.revert() }
    })

    return () => { alive = false; media.revert() }
  }, [root, language])
}
