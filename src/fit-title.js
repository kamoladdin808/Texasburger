import { useLayoutEffect, useState } from 'react'

const phone = '(max-width: 559px), (max-aspect-ratio: 899/1000)' // the tall layout, see screens.css
let pen
function widthOf(line) {
  pen ??= document.createElement('canvas').getContext?.('2d') ?? false
  if (!pen) return line.length * .6
  pen.font = '700 100px Oswald'
  return pen.measureText(line).width / 100 + line.length * .035 + .08
}

// Breaks a name into one to three lines and picks the largest type that fits the box. Sizes are in ems.
export function fitTitle(text, width, height, measure = widthOf) {
  const words = text.toUpperCase().split(' ')
  let best = null
  const consider = (lines) => {
    const size = Math.min(width / Math.max(...lines.map(measure)), height / lines.length)
    // A line fewer is worth a slightly smaller type: less of the name hides behind the dish.
    if (!best || size > best.size * (lines.length > best.lines.length ? 1.3 : 1)) best = { lines, size }
  }
  const join = (from, to) => words.slice(from, to).join(' ')
  consider([join(0)])
  for (let a = 1; a < words.length; a++) consider([join(0, a), join(a)])
  for (let a = 1; a < words.length; a++) for (let b = a + 1; b < words.length; b++) consider([join(0, a), join(a, b), join(b)])
  let at = 0
  const own = text.split(' ')
  return { size: best.size, lines: best.lines.map((line) => { const count = line.split(' ').length, part = own.slice(at, at + count).join(' '); at += count; return part }) }
}

export function useFitTitle(stage, text) {
  const [fit, setFit] = useState({ lines: [text], size: 64, text })
  useLayoutEffect(() => {
    let gone = false
    const measure = () => {
      const box = stage.current
      if (gone || !box?.clientWidth) return
      const small = window.matchMedia?.(phone).matches, side = parseFloat(getComputedStyle(box).paddingLeft) || 0
      setFit({ ...fitTitle(text, box.clientWidth - side * 2, box.clientHeight * (small ? .17 : box.clientHeight < 400 ? .2 : .27)), text })
    }
    measure()
    document.fonts?.load('700 100px Oswald', text.toUpperCase()).then(measure).catch(() => {})
    const sizes = window.ResizeObserver && new ResizeObserver(measure)
    sizes?.observe(stage.current)
    return () => { gone = true; sizes?.disconnect() }
  }, [stage, text])
  return fit.text === text ? fit : { lines: [text], size: fit.size, text }
}
