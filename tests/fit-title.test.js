import { describe, expect, it } from 'vitest'
import { fitTitle } from '../src/fit-title'
import { lookOf, spriteOf } from '../src/menu-looks'
import { dropProduct, products } from '../src/data'
import { existsSync } from 'node:fs'

const measure = (line) => line.length * .5

describe('menu poster', () => {
  it('keeps a short name on one line and never leaves the box', () => {
    expect(fitTitle('Лонгер', 1000, 200, measure).lines).toEqual(['Лонгер'])
    for (const { name } of products) for (const text of Object.values(name)) {
      const { lines, size } = fitTitle(text, 350, 130, measure)
      expect(lines.join(' ')).toBe(text)
      expect(Math.max(...lines.map((line) => measure(line) * size))).toBeLessThanOrEqual(350.01)
      expect(lines.length * size).toBeLessThanOrEqual(130.01)
    }
  })
  it('has a picture for every dish and never repeats the colour of the neighbour', () => {
    const dishes = [dropProduct, ...products]
    dishes.forEach((dish, i) => {
      expect(existsSync('public' + spriteOf(dish)), dish.id).toBe(true)
      expect(lookOf(dish).ground, dish.id).not.toBe(lookOf(dishes[(i + 1) % dishes.length]).ground)
    })
  })
})
