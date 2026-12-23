// What this device can take. Weak ones get lighter models, smaller shadows and fewer pixels from the start.
const media = (query) => typeof window !== 'undefined' && !!window.matchMedia?.(query).matches
const KEY = 'texas-lite', PHOTOS = 'texas-photos', WEEK = 6048e5

export const isCompact = () => media('(max-width: 850px), (pointer: coarse)')

// The story needs WebGL and motion; otherwise photos are shown instead.
export function canPlayStage() {
  if (typeof window === 'undefined' || !window.matchMedia || !window.WebGL2RenderingContext) return false
  try { if (sessionStorage.getItem(PHOTOS)) return false } catch { /* storage disabled */ }
  return !media('(prefers-reduced-motion: reduce)')
}

// Even the lightest 3D is a slideshow here: photos until the browser is closed.
export function preferPhotos() {
  try { sessionStorage.setItem(PHOTOS, '1') } catch { /* storage disabled */ }
}

let weak
// `?lite` in the address shows the light version on any device.
export function isWeak() {
  if (weak !== undefined) return weak
  if (typeof navigator === 'undefined' || typeof window === 'undefined') return (weak = false)
  let slow = false
  try { slow = Date.now() - Number(localStorage.getItem(KEY)) < WEEK } catch { /* storage disabled */ }
  weak = slow || new URLSearchParams(window.location.search).has('lite') || !!navigator.connection?.saveData ||
    (navigator.hardwareConcurrency ?? 8) <= 2 || (navigator.deviceMemory ?? 8) <= (isCompact() ? 4 : 2)
  return weak
}

// The device turned out slow while running: the next visit starts light. Forgotten after a week.
export function rememberWeak() {
  try { localStorage.setItem(KEY, String(Date.now())) } catch { /* storage disabled */ }
}

// The varnish layer costs a second light pass in every pixel.
export const gloss = (options) => (isWeak() ? { ...options, clearcoat: 0 } : options)
