import { describe, expect, it } from 'vitest'
import { products } from '../src/data'
import { filterMenuProducts, productBudgetId, productMoodIds } from '../src/finder-utils'

const localRu = values => values?.[1] ?? values?.[0]
const ids = list => list.map(product => product.id)

describe('finder helpers', () => {
  it('maps prices into inclusive bands (lower bound in, upper bound out)', () => {
    expect(productBudgetId({ price: 0 })).toBe('under30')
    expect(productBudgetId({ price: 29999 })).toBe('under30')
    expect(productBudgetId({ price: 30000 })).toBe('mid')
    expect(productBudgetId({ price: 59999 })).toBe('mid')
    expect(productBudgetId({ price: 60000 })).toBe('feast')
    expect(productBudgetId({ price: 98000 })).toBe('feast')
    expect(productBudgetId({ price: -1 })).toBe('')
  })

  it('keeps only known mood ids on a product', () => {
    expect(productMoodIds({ moods: ['spicy', 'unknown', 'light'] })).toEqual(['spicy', 'light'])
    expect(productMoodIds({})).toEqual([])
    expect(productMoodIds(products[0])).toEqual(['hearty'])
  })

  it('returns the full menu when no filters are set', () => {
    expect(products).toHaveLength(42)
    expect(ids(filterMenuProducts(products, {}, localRu, 'ru'))).toEqual(ids(products))
  })

  it('filters by mood, budget and their combination', () => {
    expect(ids(filterMenuProducts(products, { mood: 'spicy' }, localRu, 'ru'))).toEqual([
      'twister', 'hotdog-double', 'hotdog-signature'
    ])
    expect(ids(filterMenuProducts(products, { budget: 'under30' }, localRu, 'ru'))).toEqual([
      'hotdog-double', 'hotdog-classic', 'hotdog-two', 'idaho', 'fries'
    ])
    expect(ids(filterMenuProducts(products, { budget: 'feast' }, localRu, 'ru'))).toEqual([
      'double-cheeseburger', 'triple-cheeseburger', 'hotdog-shashlik-4', 'waffle-mix', 'waffle-strawberry'
    ])
    expect(ids(filterMenuProducts(products, { mood: 'spicy', budget: 'under30' }, localRu, 'ru'))).toEqual(['hotdog-double'])
    expect(ids(filterMenuProducts(products, { mood: 'sweet', budget: 'under30' }, localRu, 'ru'))).toEqual([])
    expect(ids(filterMenuProducts(products, { mood: 'sweet' }, localRu, 'ru'))).toEqual([
      'waffle-mix', 'waffle-banana', 'waffle-strawberry', 'waffle-chocolate'
    ])
  })

  it('matches localized names, descriptions and mood tags', () => {
    expect(ids(filterMenuProducts(products, { query: 'банан' }, localRu, 'ru'))).toEqual(['waffle-mix', 'waffle-banana'])
    expect(ids(filterMenuProducts(products, { query: 'вафли' }, localRu, 'ru'))).toEqual([
      'waffle-mix', 'waffle-banana', 'waffle-strawberry', 'waffle-chocolate'
    ])
    expect(ids(filterMenuProducts(products, { query: 'махито' }, localRu, 'ru'))).toEqual([
      'mojito-classic', 'mojito-orange', 'mojito-raspberry', 'mojito-ocean', 'mojito-berry', 'mojito-strawberry'
    ])
    expect(ids(filterMenuProducts(products, { query: 'шашлык' }, localRu, 'ru'))).toEqual([
      'hotdog-shashlik', 'hotdog-shashlik-2', 'hotdog-shashlik-3', 'hotdog-shashlik-4'
    ])
    expect(ids(filterMenuProducts(products, { query: 'брауни' }, localRu, 'ru'))).toEqual([])
  })

  it('applies search inside the active mood and budget filters', () => {
    expect(ids(filterMenuProducts(products, { mood: 'spicy', budget: 'under30', query: 'хот-дог' }, localRu, 'ru'))).toEqual(['hotdog-double'])
    expect(ids(filterMenuProducts(products, { mood: 'spicy', budget: 'under30', query: 'махито' }, localRu, 'ru'))).toEqual([])
    expect(ids(filterMenuProducts(products, { query: 'пицца' }, localRu, 'ru'))).toEqual([])
  })

  it('falls back to the first translation and English when no locale is supplied', () => {
    const list = [{ id: 'sample', price: 10000, moods: [], name: ['Sample', 'Образец', 'Namuna'], desc: ['Tasty test dish', 'Вкусное блюдо', 'Mazali taom'] }]
    expect(ids(filterMenuProducts(list, { query: 'tasty' }))).toEqual(['sample'])
    expect(ids(filterMenuProducts(list, { query: 'образец' }, localRu, 'ru'))).toEqual(['sample'])
    expect(ids(filterMenuProducts(list, { query: 'namuna' }))).toEqual([])
  })
})
