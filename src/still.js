// Heavy work behind a running 3D scene waits until the page stands still.
export const busy = { scenes: 0 } // scenes on screen right now
let moved = -1e4 // when the page was last scrolled
if (typeof window !== 'undefined') window.addEventListener('scroll', () => { moved = performance.now() }, { passive: true })

export const pause = (time = 0) => new Promise((resolve) => setTimeout(resolve, time))

export const seen = new WeakSet() // canvases whose block is on screen

// Waits until the page rests. A scene someone already looks at waits half a second in all, one out of sight up to 12.
// `waited` is what it has waited before; returns the new total.
export async function standstill(canvas, waited = 0, gone = () => false) {
  while (busy.scenes && !gone() && waited < (seen.has(canvas) ? 500 : 12000) && performance.now() - moved < (seen.has(canvas) ? 150 : 700)) {
    await pause(50)
    waited += 50
  }
  return waited
}
