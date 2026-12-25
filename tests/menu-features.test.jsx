import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { BuilderSheet, DropSheet, MoodFinderSheet } from '../src/menu-features'
import { Deal } from '../src/home'
import { MenuCartSheet } from '../src/menu-sheets'
import { builder, findProduct, weeklyDrop } from '../src/data'
import { builderSelection, defaultBuilderConfig } from '../src/builder-utils'
import { cartLinePrice } from '../src/cart-utils'
import { copy } from '../src/copy'

vi.mock('gsap', () => {
  const tween = { kill: vi.fn() }
  const gsap = {
    set: vi.fn(),
    to: vi.fn((target, vars = {}) => {
      if (target && typeof target === 'object' && 'value' in target && typeof vars.value === 'number') {
        target.value = vars.value
        vars.onUpdate?.()
        vars.onComplete?.()
      }
      return tween
    }),
    fromTo: vi.fn(() => tween),
    killTweensOf: vi.fn(),
    context: vi.fn(callback => { callback(); return { revert: vi.fn() } })
  }
  return { default: gsap }
})

const t = key => copy[key]?.[1] ?? key
const local = values => values?.[1] ?? values?.[0]
const plain = text => String(text || '').replace(/\u00a0/g, ' ')
const Modal = ({ children, label }) => <div role="dialog" aria-label={label}>{children}</div>
const Stepper = ({ value }) => <span>{value}</span>
const clockLabel = (days, hours, minutes, seconds) => t('dropTimeLabel')
  .replace('{days}', days)
  .replace('{hours}', String(hours).padStart(2, '0'))
  .replace('{minutes}', String(minutes).padStart(2, '0'))
  .replace('{seconds}', String(seconds).padStart(2, '0'))

describe('BuilderSheet', () => {
  it('opens on the given category and builds something else without losing choices', () => {
    const onAdd = vi.fn()
    const { container } = render(<BuilderSheet t={t} local={local} language="ru" category="waffles" Modal={Modal} onClose={vi.fn()} onAdd={onAdd} />)
    const total = () => plain(container.querySelector('.builder-total strong').textContent)
    expect(screen.getByRole('button', { name: 'Вафли' })).toHaveAttribute('aria-pressed', 'true')
    fireEvent.click(screen.getByRole('radio', { name: /^Клубника/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Хот-доги' }))
    expect(screen.getByRole('radio', { name: /Одна сосиска/ })).toBeChecked()
    expect(total()).toContain('19 000')
    fireEvent.click(screen.getByRole('button', { name: 'Вафли' }))
    expect(screen.getByRole('radio', { name: /^Клубника/ })).toBeChecked()
    expect(total()).toContain('65 000')
    Object.defineProperty(MouseEvent.prototype, 'isPrimary', { configurable: true, get: () => true })
    const swipe = (from, to) => ['pointerdown', 'pointermove', 'pointerup'].forEach((type, i) =>
      fireEvent(container.querySelector('.builder-content'), new MouseEvent(type, { bubbles: true, clientX: i ? to : from })))
    swipe(300, 100)
    expect(screen.getByRole('button', { name: 'Напитки' })).toHaveAttribute('aria-pressed', 'true')
    swipe(100, 300)
    delete MouseEvent.prototype.isPrimary
    expect(screen.getByRole('button', { name: 'Вафли' })).toHaveAttribute('aria-pressed', 'true')
    fireEvent.click(screen.getByRole('button', { name: t('add') }))
    expect(onAdd).toHaveBeenCalledWith(findProduct('custom-waffle'), 1, ['base.chocolate', 'fruit.strawberry'])
  })

  it('recalculates the price and adds the chosen configuration', () => {
    const onAdd = vi.fn()
    const onClose = vi.fn()
    const { container } = render(<BuilderSheet t={t} local={local} language="ru" Modal={Modal} onClose={onClose} onAdd={onAdd} />)
    const total = () => plain(container.querySelector('.builder-total strong').textContent)

    expect(screen.getByRole('dialog', { name: copy.builderTitle[1] })).toBeInTheDocument()
    expect(total()).toBe('53 000 сум')
    expect(screen.getByRole('radio', { name: /Две говяжьи котлеты/ })).toBeChecked()
    expect(screen.getByRole('checkbox', { name: /Хрустящий бекон/ })).not.toBeChecked()
    // The six steps expose one group each through their fieldset legends.
    expect(screen.getAllByRole('group')).toHaveLength(builder.steps.length)

    fireEvent.click(screen.getByRole('radio', { name: /Одна говяжья котлета/ }))
    expect(total()).toBe('41 000 сум')

    fireEvent.click(screen.getByRole('checkbox', { name: /Хрустящий бекон/ }))
    fireEvent.click(screen.getByRole('checkbox', { name: /Солёные огурцы/ }))
    expect(total()).toBe('50 000 сум')

    fireEvent.click(screen.getByRole('checkbox', { name: /Солёные огурцы/ }))
    expect(screen.getByRole('checkbox', { name: /Солёные огурцы/ })).not.toBeChecked()
    expect(total()).toBe('48 000 сум')

    fireEvent.click(screen.getByRole('radio', { name: /По-техасски остро/ }))
    expect(total()).toBe('50 000 сум')

    fireEvent.click(screen.getByRole('button', { name: copy.add[1] }))
    expect(onAdd).toHaveBeenCalledTimes(1)
    expect(onAdd).toHaveBeenCalledWith(findProduct(builder.id), 1, [
      'base.single', 'bun.brioche', 'cheese.cheddar', 'heat.hot', 'sauce.house', 'toppings.bacon'
    ])
    expect(onClose).toHaveBeenCalledTimes(1)
  })
})

describe('MoodFinderSheet', () => {
  const renderSheet = (onPick = vi.fn()) => {
    const view = render(<MoodFinderSheet t={t} local={local} language="ru" Modal={Modal} onClose={vi.fn()} onPick={onPick} />)
    return { ...view, onPick }
  }

  it('filters by mood, budget and search, then reports the picked dish', () => {
    const { onPick } = renderSheet()
    const dialog = screen.getByRole('dialog', { name: copy.finderTitle[1] })
    const moodGroup = within(dialog).getByRole('group', { name: copy.moodLabel[1] })
    const budgetGroup = within(dialog).getByRole('group', { name: copy.budgetLabel[1] })

    expect(within(dialog).getByText('Подходит блюд: 42')).toBeInTheDocument()
    expect(within(dialog).getByRole('button', { name: copy.anyMood[1] })).toHaveAttribute('aria-pressed', 'true')
    expect(within(dialog).getByRole('button', { name: copy.anyBudget[1] })).toHaveAttribute('aria-pressed', 'true')

    fireEvent.click(within(moodGroup).getByRole('button', { name: 'Сладкое' }))
    expect(within(dialog).getByText('Подходит блюд: 4')).toBeInTheDocument()
    expect(within(dialog).getByRole('button', { name: /Вафли Микс/ })).toBeInTheDocument()
    expect(within(dialog).getByRole('button', { name: 'Сладкое' })).toHaveAttribute('aria-pressed', 'true')

    fireEvent.click(within(budgetGroup).getByRole('button', { name: 'До 30 000 сум' }))
    expect(within(dialog).getByText('Подходит блюд: 0')).toBeInTheDocument()
    expect(within(dialog).getByText(copy.noResults[1])).toBeInTheDocument()

    fireEvent.click(within(dialog).getAllByRole('button', { name: copy.reset[1] })[0])
    expect(within(dialog).getByText('Подходит блюд: 42')).toBeInTheDocument()
    expect(within(dialog).getByRole('button', { name: copy.anyMood[1] })).toHaveAttribute('aria-pressed', 'true')
    expect(within(dialog).getByRole('button', { name: copy.anyBudget[1] })).toHaveAttribute('aria-pressed', 'true')

    fireEvent.change(within(dialog).getByRole('searchbox', { name: copy.finderSearch[1] }), { target: { value: 'банан' } })
    expect(within(dialog).getByText('Подходит блюд: 2')).toBeInTheDocument()
    const banana = within(dialog).getByRole('button', { name: /Вафли с бананом/ })
    expect(within(dialog).queryByRole('button', { name: /Махито Классик/ })).toBeNull()
    fireEvent.click(banana)
    expect(onPick).toHaveBeenCalledTimes(1)
    expect(onPick.mock.calls[0][0]).toMatchObject({ id: 'waffle-banana' })
  })

  it('toggles a selected chip back to all and narrows search through descriptions', () => {
    renderSheet()
    const dialog = screen.getByRole('dialog', { name: copy.finderTitle[1] })
    const spicy = within(dialog).getByRole('button', { name: 'С огоньком' })

    fireEvent.click(spicy)
    expect(within(dialog).getByText('Подходит блюд: 3')).toBeInTheDocument()
    fireEvent.click(spicy)
    expect(spicy).toHaveAttribute('aria-pressed', 'false')
    expect(within(dialog).getByText('Подходит блюд: 42')).toBeInTheDocument()

    const search = within(dialog).getByRole('searchbox', { name: copy.finderSearch[1] })
    fireEvent.change(search, { target: { value: 'махито' } })
    expect(within(dialog).getByText('Подходит блюд: 6')).toBeInTheDocument()
    expect(within(dialog).getByRole('button', { name: /Махито Классик/ })).toBeInTheDocument()

    fireEvent.change(search, { target: { value: 'пицца' } })
    expect(within(dialog).getByText(copy.noResults[1])).toBeInTheDocument()
    expect(within(dialog).getByText(copy.noResultsText[1])).toBeInTheDocument()
  })
})

describe('weekly drop components', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-12-22T12:00:00+05:00'))
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('shows the drop sheet with clock, discount, stock and adds it to the cart', () => {
    const onAdd = vi.fn()
    const onClose = vi.fn()
    const { container } = render(<DropSheet t={t} local={local} language="ru" Modal={Modal} onClose={onClose} onAdd={onAdd} inCart={2} />)

    expect(screen.getByRole('dialog', { name: copy.dropOfWeek[1] })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Чизбургер Двойной + Фри + Кола' })).toBeInTheDocument()
    expect(plain(container.querySelector('.drop-price-row').textContent)).toContain('84 000 сум')
    expect(plain(container.querySelector('.drop-price-row').textContent)).toContain('69 000 сум')
    expect(container.querySelector('.drop-sheet-discount').getAttribute('aria-label')).toBe(t('saveAmount').replace('{amount}', '18%'))
    expect(container.querySelector('.drop-stock-bar i').style.width).toBe('30%')
    const stock = plain(container.querySelector('.drop-stock-label').textContent)
    expect(stock).toContain(t('stockLeft').replace('{left}', 12).replace('{total}', 40))
    expect(stock).toContain(t('inCartMany').replace('{count}', 2))

    const clock = container.querySelector('.drop-clock')
    expect(clock).toHaveAttribute('role', 'timer')
    expect(clock).toHaveAttribute('aria-label', clockLabel(40, 11, 59, 0))

    fireEvent.click(screen.getByRole('button', { name: new RegExp(t('grabDrop')) }))
    expect(onAdd).toHaveBeenCalledWith(expect.objectContaining({ id: weeklyDrop.id, price: weeklyDrop.price }), 1, [])
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('marks the drop as sold out when the cart holds all remaining portions', () => {
    render(<DropSheet t={t} local={local} language="ru" Modal={Modal} onClose={vi.fn()} onAdd={vi.fn()} inCart={weeklyDrop.stockLeft} />)
    expect(screen.getByText(t('dropSoldOut'))).toBeInTheDocument()
    expect(screen.getByText(t('dropSoldOutText'))).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: new RegExp(t('grabDrop')) })).toBeNull()
  })

  it('shows the ended state after the deadline', () => {
    vi.setSystemTime(new Date('2027-02-01T00:00:00+05:00'))
    const { container } = render(<DropSheet t={t} local={local} language="ru" Modal={Modal} onClose={vi.fn()} onAdd={vi.fn()} />)
    expect(screen.getByText(t('dropEnded'))).toBeInTheDocument()
    expect(screen.getByText(t('dropEndedText'))).toBeInTheDocument()
    expect(container.querySelector('.drop-add')).toBeNull()
  })

  it('opens the sheet from the homepage combo and hides it after the deadline', () => {
    const onOpen = vi.fn()
    const { unmount } = render(<Deal t={t} language="ru" onDrop={onOpen} />)
    fireEvent.click(screen.getByRole('button', { name: t('dealAction') }))
    expect(onOpen).toHaveBeenCalledTimes(1)
    unmount()

    vi.setSystemTime(new Date('2027-02-01T00:00:00+05:00'))
    const { container } = render(<Deal t={t} language="ru" onDrop={vi.fn()} />)
    expect(container).toBeEmptyDOMElement()
  })
})

describe('MenuCartSheet custom lines', () => {
  it('shows build details, the drop label and the combined total', () => {
    const selected = builderSelection({ ...defaultBuilderConfig(), toppings: ['bacon'] })
    const items = [
      { key: 'custom-texas:selected', id: builder.id, quantity: 1, selected },
      { key: 'weekly-drop:', id: weeklyDrop.id, quantity: 2, selected: [] }
    ]
    const { container } = render(<MemoryRouter>
      <MenuCartSheet items={items} change={vi.fn()} onAdd={vi.fn()} onClose={vi.fn()} onClear={vi.fn()}
        getPrice={(product, picked) => cartLinePrice(product.id, picked)} t={t} local={local} language="ru"
        Modal={Modal} Stepper={Stepper} />
    </MemoryRouter>)
    const lines = [...container.querySelectorAll('.menu-cart-item-info')].map(node => plain(node.textContent))

    expect(lines[0]).toContain('Свой бургер')
    expect(lines[0]).toContain('Хрустящий бекон')
    expect(lines[0]).toContain('60 000 сум')
    expect(lines[1]).toContain('Чизбургер Двойной + Фри + Кола')
    expect(lines[1]).toContain(t('dropOfWeek'))
    expect(lines[1]).toContain('138 000 сум')
    expect(plain(container.querySelector('.menu-cart-total').textContent)).toContain('198 000 сум')
  })
})
