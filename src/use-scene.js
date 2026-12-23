import { useEffect, useRef } from 'react'
import { isCompact, isWeak } from './device'
import { isLoading, loaderDone, loaderStep } from './loader'
import { seen, standstill } from './still'

// Scenes are built one after another; those further down the page wait for the one on screen.
let queue = Promise.resolve(), urgent = 0

// Loads a 3D scene when its pinned block comes near, feeds it scroll and pointer, and pauses it off screen.
// `end` is the progress reached when the block unpins. `release` marks scenes further down the page: they are built in the
// background right after the first one, and a weak device builds them only nearby and frees them once they are far away
// (`onReady` then comes again on the way back).
export function useScene({ track, pin, canvas, load, end = 1, release = false, onReady, onProgress, onFail }) {
  const api = useRef(null)
  const handlers = useRef({})
  useEffect(() => { handlers.current = { load, onReady, onProgress, onFail } })
  useEffect(() => {
    let gone = false, loading = false, near = false, used = false, live = false, turn = 0, timer = 0
    const block = pin.current, area = track.current, surface = canvas.current
    const measure = () => {
      if (gone || !pin.current) return
      const box = area.getBoundingClientRect()
      const progress = end * Math.min(1, Math.max(0, -box.top / Math.max(1, box.height - block.offsetHeight)))
      api.current?.setProgress(progress)
      handlers.current.onProgress?.(progress, box)
    }
    // A page behind an open sheet stands still.
    const covered = () => { const sheet = document.querySelector('.modal-panel'); return sheet && !sheet.contains(block) }
    const play = () => live && api.current?.run(near && !document.hidden && !covered())
    const resize = () => {
      if (gone || !pin.current) return
      api.current?.resize(block.clientWidth, block.clientHeight)
      measure()
    }
    const drop = () => { live = false; api.current?.dispose(); api.current = null }
    const start = (background = false) => {
      if (loading) return
      loading = true
      if (!background) urgent++
      loaderStep(.4)
      const compact = isCompact(), mine = ++turn
      const build = async (create) => {
        await standstill(surface, 0, () => gone)
        if (gone || mine !== turn || !pin.current) return
        loaderStep(.92)
        used = true
        api.current = create(canvas.current, { compact, onLost: () => handlers.current.onFail?.() })
        resize()
        const fits = await api.current.tune?.()
        if (gone || mine !== turn) return
        if (fits === false) {
          drop()
          throw new Error('too slow for 3D')
        }
        live = true
        measure()
        play()
        handlers.current.onReady?.(api.current)
        loaderDone()
      }
      // The place in the queue is taken at once: whichever file arrives first, the upper scene is built first.
      const file = handlers.current.load()
      file.catch(() => {})
      const built = queue.then(() => file).then(build)
      queue = built.catch(() => {})
      built.catch(() => { if (!gone) { handlers.current.onFail?.(); loaderDone() } }).finally(() => { if (!background) urgent-- })
    }
    const early = () => {
      if (isLoading() || urgent || document.hidden) timer = setTimeout(early, 250)
      else start(true)
    }
    if (release && !isWeak()) timer = setTimeout(early, 400)
    const move = (event) => {
      if (event.pointerType === 'mouse') api.current?.setPointer(event.clientX / window.innerWidth * 2 - 1, event.clientY / window.innerHeight * 2 - 1)
    }
    const slow = () => handlers.current.onFail?.()
    surface?.addEventListener('texas:slow', slow)
    const sizes = new ResizeObserver(resize)
    const ahead = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) start()
      else if (release && loading && isWeak()) { turn++; loading = false; drop() }
    }, { rootMargin: isWeak() ? '90% 0px' : '150% 0px' })
    const sight = new IntersectionObserver(([entry]) => {
      near = entry.isIntersecting
      if (surface) seen[near ? 'add' : 'delete'](surface)
      measure()
      play()
    })
    const scrolled = () => { if (near) measure() } // far scenes need no measuring
    sizes.observe(block); ahead.observe(area); sight.observe(area)
    window.addEventListener('scroll', scrolled, { passive: true })
    window.addEventListener('pointermove', move, { passive: true })
    document.addEventListener('visibilitychange', play)
    window.addEventListener('texas:sheet', play)
    measure()
    return () => {
      gone = true
      clearTimeout(timer)
      sizes.disconnect(); ahead.disconnect(); sight.disconnect()
      surface?.removeEventListener('texas:slow', slow)
      window.removeEventListener('scroll', scrolled)
      window.removeEventListener('pointermove', move)
      document.removeEventListener('visibilitychange', play)
      window.removeEventListener('texas:sheet', play)
      drop()
      // Browsers keep only a few 3D canvases alive: a page that is gone gives its own back at once.
      if (used) setTimeout(() => { if (!surface.isConnected) surface.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext() })
    }
  }, [track, pin, canvas, end, release])
  return api
}
