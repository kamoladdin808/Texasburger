import React, { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Plus } from 'lucide-react'
import { categories, dropProduct, findProduct, products, restaurantDetails, weeklyDrop } from './data'
import { getDropState } from './drop-utils'
import { formatMoney as money } from './locale'
import { isProductAvailable } from './menu-utils'
import { DropClock, clockText, useNow } from './menu-features'
import { BurgerStage, Pyramid } from './burger-stage'
import { canPlayStage } from './device'
import { Delivery } from './delivery'
import { useHomeMotion } from './home-motion'

const image = (name) => '/images/' + name + '.webp'
const pick = (ids) => ids.map(findProduct).filter(Boolean)

// Only the restaurant's own photos are used on the poster.
const posterDishes = pick(['cheeseburger', 'longer', 'twister'])
const cheeseburgers = pick(['cheeseburger', 'double-cheeseburger', 'triple-cheeseburger'])
// Category pictures that are not a photo of one dish.
const covers = { hotdogs: { image: 'hotdog-cover' } }
const board = categories.map((id) => {
  const items = products.filter((product) => product.category === id)
  return { id, items, cover: covers[id] ?? items[1] ?? items[0], from: Math.min(...items.map((product) => product.price)) }
})

// Shown instead of the 3D stage when WebGL is missing or motion is reduced.
function Poster({ t, local, language, onOpen, onAdd }) {
  const [index, setIndex] = useState(0)
  const dish = posterDishes[index]
  const name = local(dish.name)
  return <section className="poster">
    <div className="poster-photo">
      <button type="button" onClick={() => onOpen(dish)} aria-label={t('viewDetails') + ': ' + name}>
        <img key={dish.id} src={image(dish.image)} alt="" fetchPriority="high" style={{ objectPosition: dish.objectPosition }} />
      </button>
    </div>
    <div className="poster-intro">
      <h1>{t('heroLine')}</h1>
    </div>
    <p className="poster-word" aria-live="polite" style={{ '--letters': name.length }}><span key={dish.id}>{name}</span></p>
    <div className="poster-bar">
      <strong className="poster-price">{money(dish.price, language)}</strong>
      <button type="button" className="button button-white" disabled={!isProductAvailable(dish)} onClick={() => onAdd(dish)}>
        {t('add')}<Plus size={20} aria-hidden="true" />
      </button>
      <div className="poster-switch" role="group" aria-label={t('featured')}>
        {posterDishes.map((item, itemIndex) => <button type="button" key={item.id} aria-pressed={itemIndex === index}
          onClick={() => setIndex(itemIndex)}>{local(item.name)}</button>)}
      </div>
    </div>
  </section>
}

// Goes with the poster. With 3D, the burger's own way down the page takes this place.
function Board({ t, language }) {
  const [active, setActive] = useState(board[0].id)
  return <section className="board" id="menu-board">
    <div className="board-list">
      <h2>{t('boardTitle').replace('{count}', products.length)}</h2>
      <ul>
        {board.map(({ id, items, from, cover }) => <li key={id}>
          <Link to={'/menu?category=' + id} className={active === id ? 'is-active' : ''}
            onPointerEnter={() => setActive(id)} onFocus={() => setActive(id)}>
            <img src={image(cover.image)} alt="" loading="lazy" />
            <span className="board-name">{t(id)}<sup>{items.length}</sup></span>
            <span className="board-price">{t('fromPrice').replace('{price}', money(from, language))}</span>
          </Link>
        </li>)}
      </ul>
    </div>
    <div className="board-photo" aria-hidden="true">
      {board.map(({ id, cover }) => <img key={id} src={image(cover.image)} alt="" loading="lazy"
        className={active === id ? 'is-active' : ''} style={{ objectPosition: cover.objectPosition }} />)}
    </div>
  </section>
}

// With the 3D stage above, `landing` is the ref the burger uses to find its place; the photo is for the page without 3D.
export function Deal({ t, language, landing, onDrop }) {
  const state = getDropState(new Date(useNow()))
  if (!state.active) return null
  return <div className={'deal-track' + (landing ? ' is-landing' : '')} ref={landing}><section className="deal" aria-label={t('dropOfWeek')}>
    {landing ? <div className="deal-place" role="img" aria-label={t('altCombo')} />
      : <div className="deal-photo"><img src={image(dropProduct.image)} alt={t('altCombo')} loading="lazy" /></div>}
    <div className="deal-copy">
      <h2 data-rise key={language}>{t('dealTitle')}</h2>
      <p className="deal-price"><strong>{money(weeklyDrop.price, language)}</strong> <s>{money(dropProduct.regularPrice, language)}</s></p>
      <div className="deal-foot">
        <button type="button" className="button button-ink" onClick={onDrop}>{t('dealAction')} <ArrowRight size={19} aria-hidden="true" /></button>
        <div className="deal-time"><span>{t('dropEndsIn')}</span><DropClock parts={state.parts} t={t} label={clockText(t, state.parts)} /></div>
      </div>
    </div>
  </section></div>
}

function Visit({ t, local, language }) {
  return <section className="visit">
    <h2 data-rise key={language}>{t('visitTitle')}</h2>
    <div className="visit-foot">
      <p>{local(restaurantDetails.hours)}<br /><a href={'tel:' + restaurantDetails.phoneDigits}>{restaurantDetails.phone}</a></p>
      <p className="visit-rating">{t('ratingText').replace('{rating}', restaurantDetails.rating).replace('{count}', restaurantDetails.reviews)}</p>
      <a className="button button-red" href={restaurantDetails.routeUrl} target="_blank" rel="noreferrer">{t('buildRoute')}</a>
    </div>
  </section>
}

export function Home({ t, local, language, onOpen, onAdd, onBuilder, onDrop }) {
  const root = useRef(null), landing = useRef(null)
  const [combo] = useState(() => getDropState(new Date()).active)
  const [stage, setStage] = useState(canPlayStage)
  useHomeMotion(root, language)
  return <main className="home" ref={root}>
    {stage
      ? <BurgerStage t={t} local={local} language={language} dishes={cheeseburgers} combo={combo ? landing : null} onBuilder={onBuilder} onAdd={onAdd} onFail={() => setStage(false)} />
      : <><Poster t={t} local={local} language={language} onOpen={onOpen} onAdd={onAdd} /><Board t={t} language={language} /></>}
    <Deal t={t} language={language} landing={stage ? landing : null} onDrop={onDrop} />
    <Delivery t={t} language={language} flying={stage} />
    {stage && <Pyramid t={t} local={local} language={language} dish={cheeseburgers[0]} onAdd={onAdd} />}
    <Visit t={t} local={local} language={language} />
  </main>
}
