import { describe, expect, it } from 'vitest'
import {
  cartLineDetails, cartLineKey, cartLinePrice, cleanCart, isLineAvailable
} from '../src/cart-utils'
import { builder, builders, categories, findProduct, products, weeklyDrop } from '../src/data'
import { builderSelection, defaultBuilderConfig } from '../src/builder-utils'
import { copy } from '../src/copy'

const t = key => copy[key]?.[1] ?? key
const localRu = values => values?.[1] ?? values?.[0]

describe('cart helpers', () => {
  it('turns anything the browser kept into a valid cart', () => {
    for (const junk of [undefined, null, 'x', {}, [null, 5, { id: 'gone', quantity: 1 }, { id: 'fries', quantity: 'NaN' }, { id: 'fries', quantity: -2 }]]) expect(cleanCart(junk)).toEqual([])
    expect(cleanCart([
      { key: 'odd', id: 'cheeseburger', quantity: 2.7, selected: ['sauce', 7, 'cheese'] },
      { id: 'cheeseburger', quantity: 500, selected: ['cheese', 'sauce'] },
      { id: 'fries', quantity: 1 }
    ])).toEqual([
      { key: 'cheeseburger:cheese,sauce', id: 'cheeseburger', quantity: 99, selected: ['cheese', 'sauce'] },
      { key: 'fries:', id: 'fries', quantity: 1, selected: [] }
    ])
  })

  it('stops selling the weekly combo after its deadline', () => {
    const end = new Date(weeklyDrop.endsAt).getTime()
    expect(isLineAvailable({ id: weeklyDrop.id }, new Date(end - 1000))).toBe(true)
    expect(isLineAvailable({ id: weeklyDrop.id }, new Date(end + 1000))).toBe(false)
    expect(isLineAvailable({ id: 'gone' })).toBe(false)
  })

  it('builds a deterministic line key regardless of extras order', () => {
    expect(cartLineKey('cheeseburger', ['sauce', 'cheese'])).toBe('cheeseburger:cheese,sauce')
    expect(cartLineKey('cheeseburger')).toBe('cheeseburger:')
  })

  it('prices regular products, extras, custom builds and the weekly drop', () => {
    expect(cartLinePrice('cheeseburger')).toBe(44000)
    expect(cartLinePrice('cheeseburger', ['sauce', 'cheese'])).toBe(53000)
    expect(cartLinePrice('double-cheeseburger')).toBe(62000)
    expect(cartLinePrice('missing')).toBe(0)
    expect(cartLinePrice(weeklyDrop.id)).toBe(69000)
    expect(cartLinePrice(weeklyDrop.id, ['cheese'])).toBe(75000)

    const defaultBuild = builderSelection(defaultBuilderConfig())
    expect(cartLinePrice(builder.id, defaultBuild)).toBe(53000)
    const customBuild = builderSelection({
      ...defaultBuilderConfig(), base: 'single', bun: 'pretzel', cheese: 'doublecheese',
      sauce: 'chipotle', heat: 'hot', toppings: ['bacon', 'onions']
    })
    expect(cartLinePrice(builder.id, customBuild)).toBe(67000)
  })

  it('has one build per category, and no plain build is cheaper than its menu dish', () => {
    expect(builders.map(item => item.category)).toEqual(categories)
    for (const item of builders) {
      expect(findProduct(item.id).category).toBe(item.category)
      if (item === builder) continue
      const price = cartLinePrice(item.id, builderSelection(defaultBuilderConfig(item), item))
      expect(products.filter(p => p.category === item.category).map(p => p.price)).toContain(price)
    }
  })

  it('describes extras, custom builds and the drop for cart rows', () => {
    expect(cartLineDetails({ id: 'double-cheeseburger', selected: [] }, t, localRu)).toEqual([])
    expect(cartLineDetails({ id: 'cheeseburger', selected: ['sauce', 'cheese'] }, t, localRu)).toEqual([
      'Дополнительный сыр', 'Фирменный соус'
    ])
    expect(cartLineDetails({ id: weeklyDrop.id, selected: [] }, t, localRu)).toEqual(['Комбо месяца'])
    expect(cartLineDetails({ id: weeklyDrop.id, selected: ['sauce'] }, t, localRu)).toEqual([
      'Комбо месяца', 'Фирменный соус'
    ])

    const selection = builderSelection({ ...defaultBuilderConfig(), toppings: ['bacon'] })
    const details = cartLineDetails({ id: builder.id, selected: selection }, t, localRu)
    expect(details).toEqual([
      'Две говяжьи котлеты', 'Булка бриошь', 'Чеддер', 'Фирменный соус', 'Мягко', 'Хрустящий бекон'
    ])
  })
})

it('never keeps more weekly combos than are left', () => {
  const lines = cleanCart([{ id: 'weekly-drop', quantity: 99 }, { id: 'weekly-drop', quantity: 99, selected: ['cheese'] }])
  expect(lines.reduce((sum, line) => sum + line.quantity, 0)).toBe(weeklyDrop.stockLeft)
})
