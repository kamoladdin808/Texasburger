import React, { useEffect, useRef, useState } from 'react'
import { canPlayStage } from './device'
import { builderConfig } from './builder-utils'
import { findBuilder, products } from './data'
import { spriteOf } from './menu-looks'
import { useScene } from './use-scene'

const pictureDelay = 350 // the same as in sheets.css
const load = () => import('./dish-view').then((module) => module.prepareDishView())

// The menu picture closest to a line of the cart; a guest's own build shows the dish it is based on.
export function pictureOf(id, config = {}) {
  if (!findBuilder(id)) return spriteOf({ id })
  const { base, fruit } = config
  if (products.some((product) => product.id === base)) return spriteOf({ id: base })
  if (id === 'custom-waffle') return spriteOf({ id: 'waffle-' + ({ banana: 'banana', strawberry: 'strawberry', both: 'mix' }[fruit] ?? 'chocolate') })
  return spriteOf({ id: base === 'double' ? 'double-cheeseburger' : 'cheeseburger' })
}

// What the 3D kitchen needs to know about a line of the cart.
export function dishOfLine({ key, id, selected = [] }) {
  const builder = findBuilder(id)
  return builder ? { key, id, config: builderConfig(selected, builder) } : { key, id, extras: selected }
}
export const linePicture = ({ id, selected }) => pictureOf(id, findBuilder(id) && builderConfig(selected, findBuilder(id)))

function LiveDish({ box, dishes, row, onShown, onFail }) {
  const canvas = useRef(null), shown = useRef(false), since = useRef(0), done = useRef(onShown)
  const [ready, setReady] = useState(false)
  const api = useScene({ track: box, pin: box, canvas, load, onReady: () => setReady(true), onFail })
  const what = JSON.stringify(dishes)
  useEffect(() => { since.current = performance.now() }, [])
  useEffect(() => { done.current = onShown })
  useEffect(() => {
    if (!ready) return
    let gone = false
    api.current?.set(JSON.parse(what), row).then(() => {
      if (gone || shown.current) return
      shown.current = true
      // The picture is already in sight: the finished dish takes its place. Otherwise the ingredients drop in.
      if (performance.now() - since.current > pictureDelay) api.current?.settle()
      done.current()
    })
    return () => { gone = true }
  }, [api, ready, what, row])
  return <canvas ref={canvas} aria-hidden="true" onClick={() => api.current?.hop()} />
}

// One dish, or several in a row, in live 3D; pictures stand in while it loads and where 3D is impossible.
export function DishView({ dishes, row = false, className = '' }) {
  const box = useRef(null)
  const [in3d, setIn3d] = useState(canPlayStage)
  const [ready, setReady] = useState(false)
  return <div className={'dish-view ' + className + (in3d && ready ? ' is-live' : '')} ref={box}>
    <div className="dish-view-pictures" aria-hidden="true">
      {dishes.map((dish) => <img key={dish.key ?? 'dish'} src={pictureOf(dish.id, dish.config)} alt="" draggable={false} />)}
    </div>
    {in3d && <LiveDish box={box} dishes={dishes} row={row} onShown={() => setReady(true)} onFail={() => setIn3d(false)} />}
  </div>
}

// A heading as large as its longest word allows.
export function SheetTitle({ children, as: Tag = 'h2', className = '' }) {
  const longest = Math.max(...String(children).split(/\s+/).map((word) => word.length), 4)
  return <Tag className={'sheet-title heavy ' + className} style={{ '--chars': longest }}>
    {/* A word such as «хот-дог» never breaks at its hyphen. */}
    {String(children).split(' ').map((word, index) => <React.Fragment key={index}>{index > 0 && ' '}{word.includes('-') ? <span className="whole">{word}</span> : word}</React.Fragment>)}
  </Tag>
}
