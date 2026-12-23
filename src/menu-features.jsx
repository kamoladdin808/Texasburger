import React, { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, RotateCcw, Search } from 'lucide-react'
import { budgets, builders, dropProduct, findProduct, moods, products, weeklyDrop } from './data'
import {
  builderPrice, builderSelection, builderSummary, defaultBuilderConfig, toggleBuilderOption
} from './builder-utils'
import { getDropHeadroom, getDropState } from './drop-utils'
import { filterMenuProducts } from './finder-utils'
import { menuMoney } from './menu-utils'
import { AnimatedMoney } from './menu-motion'
import { centre, useDragScroll, useSwipe } from './swipe'
import { DishView, SheetTitle } from './dish-stage'
import { lookOf, sheetLooks, spriteOf } from './menu-looks'

const pad2 = (value) => String(value).padStart(2, '0')

// A shared one-second clock keeps every drop timer in sync.
export function useNow() {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])
  return now
}

export function clockText(t, parts) {
  return t('dropTimeLabel')
    .replace('{days}', parts.days)
    .replace('{hours}', pad2(parts.hours))
    .replace('{minutes}', pad2(parts.minutes))
    .replace('{seconds}', pad2(parts.seconds))
}

export function DropClock({ parts, t, label }) {
  const units = [
    ['days', parts.days, t('daysShort')],
    ['hours', pad2(parts.hours), t('hoursShort')],
    ['minutes', pad2(parts.minutes), t('minutesShort')],
    ['seconds', pad2(parts.seconds), t('secondsShort')]
  ]
  return <span className="drop-clock" role="timer" aria-label={label}>
    {units.map(([key, value, unit]) => <span key={key} className="drop-clock-unit" aria-hidden="true">
      <b>{value}</b><small>{unit}</small>
    </span>)}
  </span>
}

export function DropSheet({ t, local, language, Modal, onClose, onAdd, inCart = 0 }) {
  const now = useNow()
  const state = getDropState(new Date(now))
  const remainingStock = getDropHeadroom(state, inCart)
  const soldOut = remainingStock <= 0
  const available = state.active && !soldOut
  const discount = Math.max(0, Math.round((1 - weeklyDrop.price / dropProduct.regularPrice) * 100))
  const stockPercent = Math.round((remainingStock / Math.max(1, state.stockTotal)) * 100)

  function addDrop() {
    if (!available) return
    onAdd(dropProduct, 1, [])
    onClose()
  }

  return <Modal onClose={onClose} label={t('dropOfWeek')} look={lookOf(dropProduct)} className="menu-drop-sheet">
    <DishView dishes={[{ id: dropProduct.id }]} />
    {discount > 0 && <span className="drop-sheet-discount heavy" aria-label={t('saveAmount').replace('{amount}', discount + '%')}>−{discount}%</span>}
    <div className="modal-content drop-sheet-body">
      <p className="sheet-lead">{t('dropOfWeek')}</p>
      <SheetTitle>{local(dropProduct.name)}</SheetTitle>
      <p className="sheet-desc">{local(dropProduct.desc)}</p>
      <div className="drop-price-row">
        <strong className="heavy">{menuMoney(weeklyDrop.price, language)}</strong>
        <s>{menuMoney(dropProduct.regularPrice, language)}</s>
      </div>
      {!available
        ? <div className="drop-ended" role="status">
          <strong>{soldOut && !state.ended ? t('dropSoldOut') : t('dropEnded')}</strong>
          <p>{soldOut && !state.ended ? t('dropSoldOutText') : t('dropEndedText')}</p>
        </div>
        : <>
          <p className="sheet-lead">{t('dropEndsIn')}</p>
          <DropClock parts={state.parts} t={t} label={clockText(t, state.parts)} />
          <div className="drop-stock">
            <div className="drop-stock-label">
              <span>{t('stockLeft').replace('{left}', remainingStock).replace('{total}', state.stockTotal)}</span>
              {inCart > 0 && <span>{t('inCartMany').replace('{count}', inCart)}</span>}
            </div>
            <div className="drop-stock-bar" aria-hidden="true"><i style={{ width: stockPercent + '%' }} /></div>
          </div>
          <button type="button" className="sheet-button drop-add" onClick={addDrop}>
            <span>{t('grabDrop')}</span>
            <ArrowRight size={22} aria-hidden="true" />
          </button>
        </>}
    </div>
  </Modal>
}

// Opens on the current category; the switch builds anything else, and each build keeps its choices.
export function BuilderSheet({ t, local, language, category, Modal, onClose, onAdd }) {
  const [builder, setBuilder] = useState(() => builders.find(item => item.category === category) ?? builders[0])
  const [configs, setConfigs] = useState({})
  const [step, setStep] = useState(0)
  const [at, setAt] = useState(0) // the open step of the build
  const kinds = useRef(null), settled = useRef(false)
  const kindsDrag = useDragScroll()
  const place = builders.indexOf(builder)
  function choose(next, by = Math.sign(builders.indexOf(next) - place)) {
    setStep(by)
    setAt(0)
    setBuilder(next)
  }
  const swipe = useSwipe(by => choose(builders[(place + by + builders.length) % builders.length], by))
  useEffect(() => {
    centre(kinds.current, settled.current)
    settled.current = true
  }, [builder, language])
  const config = configs[builder.id] ?? defaultBuilderConfig(builder)
  const selection = builderSelection(config, builder)
  const total = builderPrice(selection, builder)
  const name = local(builder.productName)
  // What is inside right now, in the words of the options; only "no ice" is worth saying of what is left out.
  const inside = builderSummary(selection, builder).filter(({ stepId, option }) => option.id !== 'none' || stepId === 'ice')
    .map(({ stepId, option }) => stepId === 'heat' ? t('builderHeat').replace('{heat}', local(option.name).toLowerCase()) : local(option.name))
    .map((text, index) => index ? text.charAt(0).toLowerCase() + text.slice(1) : text).join(', ')

  function addBuild() {
    onAdd(findProduct(builder.id), 1, selection)
    onClose()
  }

  const steps = builder.steps, onStep = by => { setStep(by); setAt(at + by) }
  return <Modal onClose={onClose} label={t('builderTitle')} look={lookOf(builder)} className="menu-builder-sheet">
    <nav className="builder-kinds drag-scroll" ref={kinds} {...kindsDrag} aria-label={t('builderKind')}>
      {builders.map(item => <button type="button" key={item.id} aria-pressed={item === builder}
        onClick={() => choose(item)}>{t(item.category)}</button>)}
    </nav>
    <div className="builder-content" {...swipe}>
      <div className="builder-stage">
        <div className="builder-name" key={builder.id} style={{ '--step': step, '--len': name.length }}>
          <SheetTitle>{name}</SheetTitle>
          <p aria-live="polite">{inside}</p>
        </div>
        <DishView dishes={[{ id: builder.id, config }]} />
      </div>
      <div className="builder-steps" key={builder.id} style={{ '--step': step }}>
        <div className="builder-bar">
          {steps.map((item, index) => <button type="button" key={item.id} aria-label={(index + 1) + '. ' + local(item.label)} aria-current={index === at ? 'step' : undefined}
            className={index < at ? 'is-done' : ''} onClick={() => { setStep(Math.sign(index - at)); setAt(index) }}>{index + 1}</button>)}
        </div>
        {steps.map((step, index) => {
          const multiple = step.type === 'multiple'
          return <fieldset key={step.id} className={'builder-step' + (index === at ? ' is-open' : '')}>
            <legend>{local(step.label)}</legend>
            <div className="builder-options">
              {step.options.map((option) => {
                const checked = multiple ? config[step.id].includes(option.id) : config[step.id] === option.id
                return <label key={option.id} className="sheet-pick">
                  <input type={multiple ? 'checkbox' : 'radio'} name={step.id} value={option.id} checked={checked}
                    onChange={() => setConfigs({ ...configs, [builder.id]: toggleBuilderOption(config, step.id, option.id, builder) })} />
                  <span>{local(option.name)}</span>
                  <b>{option.price > 0 ? (step.id === 'base' ? '' : '+ ') + menuMoney(option.price, language) : t('included')}</b>
                </label>
              })}
            </div>
          </fieldset>
        })}
      </div>
    </div>
    <div className="sheet-foot builder-checkout">
      <span className="builder-total">
        <small>{t('total')}</small>
        <strong><AnimatedMoney value={total} language={language} animationKey={selection.join('|')} /></strong>
      </span>
      {at > 0 && <button type="button" className="sheet-round" aria-label={t('previous')} onClick={() => onStep(-1)}><ArrowLeft size={22} aria-hidden="true" /></button>}
      {at < steps.length - 1 && <button type="button" className="sheet-round" aria-label={t('next')} onClick={() => onStep(1)}><ArrowRight size={22} aria-hidden="true" /></button>}
      <button type="button" className="sheet-button builder-add" onClick={addBuild}><span>{t('add')}</span></button>
    </div>
  </Modal>
}

// One line of choices; what does not fit is swiped or dragged.
function Chips({ label, any, items, value, onChange, local }) {
  const row = useRef(null), drag = useDragScroll()
  useEffect(() => { centre(row.current, true) }, [value])
  return <div className="finder-chips drag-scroll" ref={row} {...drag} role="group" aria-label={label}>
    <button type="button" aria-pressed={value === 'all'} onClick={() => onChange('all')}>{any}</button>
    {items.map((item) => <button key={item.id} type="button" aria-pressed={value === item.id}
      onClick={() => onChange(value === item.id ? 'all' : item.id)}>{local(item.name)}</button>)}
  </div>
}

export function MoodFinderSheet({ t, local, language, Modal, onClose, onPick }) {
  const [mood, setMood] = useState('all')
  const [budget, setBudget] = useState('all')
  const [query, setQuery] = useState('')
  const matches = filterMenuProducts(products, { mood, budget, query }, local, language)
  const hasFilters = mood !== 'all' || budget !== 'all' || Boolean(query.trim())

  function resetFilters() {
    setMood('all')
    setBudget('all')
    setQuery('')
  }

  return <Modal onClose={onClose} label={t('finderTitle')} look={sheetLooks.finder} className="menu-finder-sheet">
    <div className="modal-content finder-content">
      <SheetTitle>{t('search')}</SheetTitle>
      <label className="search-box finder-search">
        <Search size={18} aria-hidden="true" />
        <input type="search" value={query} onChange={(event) => setQuery(event.target.value)}
          placeholder={t('finderSearch')} aria-label={t('finderSearch')} />
      </label>
      <Chips label={t('moodLabel')} any={t('anyMood')} items={moods} value={mood} onChange={setMood} local={local} />
      <Chips label={t('budgetLabel')} any={t('anyBudget')} items={budgets} value={budget} onChange={setBudget} local={local} />
      <div className="finder-results-head">
        <span aria-live="polite">{t('foundCount').replace('{count}', matches.length)}</span>
        {hasFilters && <button type="button" className="finder-reset" onClick={resetFilters}><RotateCcw size={13} aria-hidden="true" />{t('reset')}</button>}
      </div>
      {matches.length
        ? <ul className="finder-results" key={mood + budget} aria-label={t('finderResults')}>
          {matches.map((product) => <li key={product.id}>
            <button type="button" className="finder-result" onClick={() => onPick(product)}>
              <img src={spriteOf(product)} alt="" loading="lazy" />
              <span className="finder-result-info">
                <strong>{local(product.name)}</strong>
                <small className="finder-result-price">{menuMoney(product.price, language)}</small>
                {!product.available && <small className="finder-unavailable">{t('unavailable')}</small>}
              </span>
            </button>
          </li>)}
        </ul>
        : <div className="finder-empty">
          <p>{t('noResults')}</p>
          <p>{t('noResultsText')}</p>
          <button type="button" className="sheet-button" onClick={resetFilters}>{t('reset')}</button>
        </div>}
    </div>
  </Modal>
}
