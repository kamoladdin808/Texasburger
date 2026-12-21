import gsap from 'gsap'

export function startPreloader({ open = true } = {}) {
  const intro = document.getElementById('texas-intro')
  if (!intro) return
  if (open && !document.documentElement.classList.contains('has-texas-intro')) window.__openTexasIntro?.()
  if (!document.documentElement.classList.contains('has-texas-intro')) return

  const root = document.getElementById('root')
  const fill = intro.querySelector('.intro-track i')
  const content = intro.querySelector('.intro-content')
  const top = intro.querySelector('.intro-panel-top')
  const bottom = intro.querySelector('.intro-panel-bottom')
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
  const timers = new Set()
  let exiting = false
  let disposed = false
  let timeline

  if (root) root.inert = true
  function wait(ms) {
    return new Promise(resolve => {
      const timer = setTimeout(() => { timers.delete(timer); resolve() }, ms)
      timers.add(timer)
    })
  }
  function finish() {
    if (disposed) return
    disposed = true
    timers.forEach(clearTimeout)
    timers.clear()
    motion.removeEventListener('change', onMotionChange)
    document.removeEventListener('visibilitychange', onVisibility)
    window.__finishTexasIntro?.()
    gsap.set([fill, content, top, bottom], { clearProps: 'all' })
  }
  function exit(fast = false) {
    if (exiting || disposed) return
    exiting = true
    progress.kill()
    if (motion.matches) { finish(); return }
    timeline = gsap.timeline({ onComplete: finish })
      .call(() => {
        document.documentElement.classList.add('is-texas-revealing')

      }, [], fast ? .12 : .19)
      .to(fill, { scaleX: 1, duration: fast ? .08 : .18, ease: 'power1.out' }, 0)
      .to(content, { opacity: 0, scale: .97, y: -8, duration: fast ? .12 : .22, ease: 'power2.in' }, .03)
      .to(top, { yPercent: -106, duration: fast ? .32 : .62, ease: 'power3.inOut' }, fast ? .12 : .19)
      .to(bottom, { yPercent: 106, duration: fast ? .32 : .62, ease: 'power3.inOut' }, fast ? .12 : .19)
  }
  function onMotionChange() {
    if (motion.matches) { timeline?.kill(); progress.kill(); finish() }
  }
  function onVisibility() {
    if (document.hidden) { timeline?.kill(); progress.kill(); finish() }
  }
  motion.addEventListener('change', onMotionChange)
  document.addEventListener('visibilitychange', onVisibility)
  window.__skipTexasIntro = () => exit(true)

  const elapsed = performance.now() - (window.__texasIntroStart || performance.now())
  const minimum = Math.max(0, (motion.matches ? 220 : 1050) - elapsed)
  const progress = motion.matches
    ? gsap.to(fill, { scaleX: 1, duration: 0 })
    : gsap.to(fill, { scaleX: .88, duration: Math.max(.25, minimum / 1000), ease: 'power1.out' })
  const firstImage = document.querySelector('.hero img, .live-photo-current')
  const imageReady = firstImage?.decode ? firstImage.decode().catch(() => {}) : Promise.resolve()
  const assetsReady = Promise.all([document.fonts?.ready || Promise.resolve(), imageReady])
  Promise.all([wait(minimum), Promise.race([assetsReady, wait(1500)])]).then(() => exit())

  return () => {
    timeline?.kill()
    progress.kill()
    finish()
  }
}