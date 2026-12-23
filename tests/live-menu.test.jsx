import React, { useState } from 'react'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { LiveMenu } from '../src/live-menu'
import { copy } from '../src/copy'
import { products } from '../src/data'

const t = key => copy[key]?.[1] ?? key
const local = values => values?.[1] ?? values?.[0]
const plain = text => String(text || '').replace(/\u00a0/g, ' ')
const Dialog = ({ children }) => <div role="dialog">{children}</div>
const find = id => products.find(p => p.id === id)
const spies = () => ({ onOpen: vi.fn(), onAdd: vi.fn(), onCartChange: vi.fn(), onBuilder: vi.fn(), onDrop: vi.fn() })

// Stands in for the page address, which holds the open dish.
function Page({ start = {}, ...rest }) {
  const [place, setPlace] = useState(start)
  return <LiveMenu t={t} local={local} language="ru" cartItems={[]} Modal={Dialog} {...rest}
    category={place.category} dishId={place.dish} onSelect={dish => setPlace({ category: dish.category, dish: dish.id })} />
}
const title = () => screen.getByRole('heading', { level: 1 })
const tabs = () => within(screen.getByRole('navigation'))
const shelf = name => within(screen.getByRole('group', { name }))
const press = (scope, name) => fireEvent.click(scope.getByRole('button', { name }))

describe('LiveMenu', () => {
  beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date('2026-12-23T12:00:00+05:00')) })
  afterEach(() => vi.useRealTimers())

  it('opens with the weekly combo and stays on it until the guest moves', () => {
    const calls = spies()
    render(<Page {...calls} />)
    expect(title()).toHaveTextContent('Чизбургер Двойной + Фри + Кола')
    expect(plain(document.querySelector('.stage-price').textContent)).toContain('69 000 сум')
    vi.advanceTimersByTime(60000)
    expect(title()).toHaveTextContent('Чизбургер Двойной + Фри + Кола')
    press(screen, t('menuDetails'))
    expect(calls.onDrop).toHaveBeenCalledTimes(1)
  })

  it('skips the combo after its deadline', () => {
    vi.setSystemTime(new Date('2026-12-29T00:00:00+05:00'))
    render(<Page {...spies()} />)
    expect(title()).toHaveTextContent(/^Чизбургер$/)
  })

  it('switches category and lists its dishes below', () => {
    render(<Page {...spies()} />)
    expect(tabs().getAllByRole('button').map(button => button.textContent)).toEqual([
      'Бургеры', 'Хот-доги', 'Лаваш и шаурма', 'Сэндвичи', 'Гарниры', 'Закуски', 'Вок и паста', 'Вафли', 'Напитки'
    ])
    press(tabs(), 'Вафли')
    expect(title()).toHaveTextContent('Вафли Микс')
    expect(tabs().getByRole('button', { name: 'Вафли' })).toHaveAttribute('aria-current', 'true')
    expect(shelf('Вафли').getAllByRole('button')).toHaveLength(5) // four dishes and the builder
    press(shelf('Вафли'), 'Вафли с бананом')
    expect(title()).toHaveTextContent('Вафли с бананом')
  })

  it('opens a linked category or dish', () => {
    const { unmount } = render(<Page {...spies()} start={{ category: 'hotdogs' }} />)
    expect(title()).toHaveTextContent('Лонгер')
    unmount()
    render(<Page {...spies()} start={{ category: 'sides', dish: 'fries' }} />)
    expect(title()).toHaveTextContent('Картофель фри')
  })

  it('moves with arrows, keys and swipes, across categories and round the end', () => {
    const { container } = render(<Page {...spies()} start={{ dish: 'triple-cheeseburger' }} />)
    press(screen, t('next'))
    expect(title()).toHaveTextContent('Лонгер')
    fireEvent.keyDown(window, { key: 'ArrowLeft' })
    expect(title()).toHaveTextContent('Чизбургер Тройной')
    const main = container.querySelector('main')
    const swipe = (from, to) => {
      fireEvent(main, new MouseEvent('pointerdown', { bubbles: true, clientX: from }))
      fireEvent(main, new MouseEvent('pointermove', { bubbles: true, clientX: to }))
      fireEvent(main, new MouseEvent('pointerup', { bubbles: true, clientX: to }))
    }
    Object.defineProperty(MouseEvent.prototype, 'isPrimary', { configurable: true, get: () => true })
    swipe(200, 195)
    expect(title()).toHaveTextContent('Чизбургер Тройной')
    swipe(200, 100)
    delete MouseEvent.prototype.isPrimary
    expect(title()).toHaveTextContent('Лонгер')
  })

  it('adds the dish, then changes its last cart line', () => {
    const calls = spies()
    const { unmount } = render(<Page {...calls} start={{ dish: 'fries' }} />)
    press(screen, t('add'))
    expect(calls.onAdd.mock.lastCall.slice(0, 3)).toEqual([find('fries'), 1, []])
    unmount()
    render(<Page {...calls} start={{ dish: 'cheeseburger' }} cartItems={[
      { key: 'cheeseburger:', id: 'cheeseburger', quantity: 1, selected: [] },
      { key: 'cheeseburger:cheese', id: 'cheeseburger', quantity: 2, selected: ['cheese'] }
    ]} />)
    expect(screen.getByText('3 в корзине')).toBeInTheDocument()
    expect(tabs().getByRole('button', { name: 'Бургеры, в корзине: 3' })).toHaveTextContent('3')
    press(screen, t('increaseQuantity'))
    expect(calls.onAdd.mock.lastCall.slice(1, 3)).toEqual([1, ['cheese']])
    press(screen, t('decreaseQuantity'))
    expect(calls.onCartChange).toHaveBeenCalledWith('cheeseburger:cheese', 1)
  })

  it('stops the combo at the remaining stock', () => {
    render(<Page {...spies()} cartItems={[{ key: 'weekly-drop:', id: 'weekly-drop', quantity: 14, selected: [] }]} />)
    expect(screen.getByRole('button', { name: t('increaseQuantity') })).toBeDisabled()
  })

  it('offers extras with burgers and the builder in every category', () => {
    const calls = spies()
    render(<Page {...calls} start={{ dish: 'cheeseburger' }} />)
    press(screen, t('extras'))
    expect(calls.onOpen).toHaveBeenCalledWith(find('cheeseburger'), 1)
    press(screen, t('builderTitle'))
    expect(calls.onBuilder).toHaveBeenLastCalledWith('burgers')
    press(tabs(), 'Напитки')
    expect(screen.queryByRole('button', { name: t('extras') })).toBeNull()
    press(screen, t('builderTitle'))
    expect(calls.onBuilder).toHaveBeenLastCalledWith('drinks')
  })

  it('jumps to the dish picked in the finder and ignores arrows behind it', () => {
    render(<Page {...spies()} />)
    press(screen, t('search'))
    fireEvent.keyDown(window, { key: 'ArrowRight' })
    expect(title()).toHaveTextContent('Фри + Кола')
    const dialog = within(screen.getByRole('dialog'))
    press(dialog, 'Сладкое')
    press(dialog, /Вафли с бананом/)
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(title()).toHaveTextContent('Вафли с бананом')
  })
})
