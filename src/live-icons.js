import { prefersReducedMotion } from './menu-utils'

const CONTROL = 'a, button, label'
const PLAY = 1000, IDLE = 3800
const running = new Map()

// Plays the icons inside an element once. Data attributes survive React updates; a class would not.
export function playIcons(root) {
  if (!root || prefersReducedMotion()) return
  for (const svg of root.matches('.ico') ? [root] : root.querySelectorAll('.ico')) {
    if (running.has(svg)) continue
    svg.dataset.live = ''
    running.set(svg, setTimeout(() => { delete svg.dataset.live; running.delete(svg) }, PLAY))
  }
}

const isSeen = (svg) => {
  const { left, top, width, height } = svg.getBoundingClientRect()
  if (!width || top < 0 || left < 0 || top + height > innerHeight || left + width > innerWidth) return false
  const hit = document.elementFromPoint(left + width / 2, top + height / 2)
  return !!hit && (hit === svg || svg.contains(hit) || hit.contains(svg)) && hit !== document.body && hit !== document.documentElement
}

// Hover, tap and keyboard focus wake an icon. At rest one visible icon stirs now and then, never while the page moves.
export function startLiveIcons() {
  let moved = 0, last = null
  const control = (node) => node instanceof Element ? node.closest(CONTROL) : null
  document.addEventListener('pointerover', (e) => {
    const now = control(e.target)
    if (e.pointerType === 'mouse' && now && now !== control(e.relatedTarget)) playIcons(now)
  }, { passive: true })
  document.addEventListener('pointerdown', (e) => playIcons(control(e.target)), { passive: true })
  document.addEventListener('focusin', (e) => { if (e.target.matches(':focus-visible')) playIcons(control(e.target)) })
  const stir = () => { moved = performance.now() }
  for (const name of ['scroll', 'wheel', 'touchmove']) document.addEventListener(name, stir, { passive: true, capture: true })
  setInterval(() => {
    if (document.hidden || prefersReducedMotion() || performance.now() - moved < 1200) return
    const seen = [...document.querySelectorAll('.ico')].filter((svg) => svg !== last && isSeen(svg))
    if (!seen.length) return
    last = seen[Math.floor(Math.random() * seen.length)]
    playIcons(last)
  }, IDLE)
}
