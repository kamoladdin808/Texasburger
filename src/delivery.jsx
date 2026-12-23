import React, { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { restaurantDetails } from './data'
import { deliveryTexts } from './delivery-terms'
import { beatName, deliveryBeats } from './story-beats'
import { useTurn } from './story'
import { useScene } from './use-scene'
import './delivery.css'

const loadScene = () => import('./delivery-scene').then((module) => module.prepareDeliveryScene())
const mark = (on) => document.documentElement.classList.toggle('on-delivery', on)

function Order({ t, terms }) {
  return <>
    <h2 className="heavy">{t('deliveryWhere')}</h2>
    <a className="delivery-phone" href={'tel:' + restaurantDetails.phoneDigits}>{restaurantDetails.phone}</a>
    <p>{terms.time}. {terms.price}</p>
    <Link className="button button-white" to="/menu">{t('explore')}<ArrowRight size={20} aria-hidden="true" /></Link>
  </>
}

// The burger saucer over the city. Without 3D it is a plain dark block with the same order details.
function DeliveryFlight({ t, terms, onFail }) {
  const track = useRef(null), pin = useRef(null), canvas = useRef(null)
  const [beat, setBeat] = useState('launch')
  const [ready, setReady] = useState(0)
  const word = t('deliveryWord')
  useEffect(() => () => mark(false), [])
  const scene = useScene({ track, pin, canvas, load: loadScene, release: true, onFail, onReady: () => setReady((n) => n + 1), onProgress: (progress, box) => {
    mark(box.top <= 40 && box.bottom > 80)
    setBeat(beatName(deliveryBeats, progress))
  } })
  useEffect(() => { scene.current?.setWord(word) }, [word, ready, scene])
  const card = (id) => ({ className: 'delivery-card' + (beat === id ? ' is-active' : ''), inert: beat !== id })
  return <section className={'delivery' + (ready ? ' is-ready' : '')} id="delivery" ref={track}>
    <div className="delivery-pin" ref={pin}>
      <h2 className="sr-only">{word}</h2>
      <canvas ref={canvas} aria-hidden="true" {...useTurn(scene)} />
      <p className={'delivery-lead' + (beat === 'launch' ? ' is-active' : '')}>{t('deliveryFly')}</p>
      <p className={'delivery-lead heavy' + (beat === 'jam' ? ' is-active' : '')}>{t('deliveryJam')}</p>
      <p className={'delivery-lead heavy is-promise' + (beat === 'roofs' ? ' is-active' : '')}>{terms.time}</p>
      <div {...card('hover')}><h2 className="heavy">{t('deliveryHover')}</h2></div>
      <div {...card('drop')}><h2 className="heavy">{t('deliveryDrop')}</h2></div>
      <div {...card('order')}><Order t={t} terms={terms} /></div>
    </div>
  </section>
}

export function Delivery({ t, language, flying }) {
  const terms = deliveryTexts(t, language)
  const [failed, setFailed] = useState(false)
  if (flying && !failed) return <DeliveryFlight t={t} terms={terms} onFail={() => setFailed(true)} />
  return <section className="delivery is-still" id="delivery"><div className="delivery-card is-active"><Order t={t} terms={terms} /></div></section>
}
