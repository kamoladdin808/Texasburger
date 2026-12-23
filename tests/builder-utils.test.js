import { describe, expect, it } from 'vitest'
import {
  builderConfig, builderPrice, builderSelection, builderSummary,
  defaultBuilderConfig, toggleBuilderOption
} from '../src/builder-utils'

describe('builder helpers', () => {
  it('starts with a complete default build', () => {
    const config = defaultBuilderConfig()
    expect(config).toEqual({
      base: 'double', bun: 'brioche', cheese: 'cheddar',
      sauce: 'house', heat: 'mild', toppings: []
    })
    expect(builderSelection(config)).toEqual([
      'base.double', 'bun.brioche', 'cheese.cheddar', 'heat.mild', 'sauce.house'
    ])
    expect(builderPrice(builderSelection(config))).toBe(53000)
  })

  it('builds a deterministic selection regardless of topping order', () => {
    const one = { ...defaultBuilderConfig(), base: 'single', toppings: ['bacon', 'jalapenos'] }
    const two = { ...one, toppings: ['jalapenos', 'bacon'] }
    expect(builderSelection(one)).toEqual(builderSelection(two))
    expect(builderSelection(one)).toContain('toppings.bacon')
    expect(builderSelection(one)).toContain('toppings.jalapenos')
  })

  it('adds option prices to the patty base', () => {
    const config = {
      ...defaultBuilderConfig(), base: 'single', bun: 'pretzel', cheese: 'doublecheese',
      sauce: 'chipotle', heat: 'hot', toppings: ['bacon', 'onions']
    }
    // 41,000 + 4,000 + 6,000 + 3,000 + 2,000 + 7,000 + 4,000
    expect(builderPrice(builderSelection(config))).toBe(67000)
    const withoutToppings = { ...defaultBuilderConfig(), base: 'single', toppings: [] }
    expect(builderPrice(builderSelection(withoutToppings))).toBe(41000)
  })

  it('round-trips selections and restores defaults for missing or unknown tokens', () => {
    const config = { ...defaultBuilderConfig(), base: 'smoky', toppings: ['pickles'] }
    expect(builderConfig(builderSelection(config))).toEqual(config)

    const recovered = builderConfig(['base.unknown', 'cheese.pepperjack', 'toppings.bacon', 'toppings.unknown', 'junk'])
    expect(recovered).toEqual({
      base: 'double', bun: 'brioche', cheese: 'pepperjack',
      sauce: 'house', heat: 'mild', toppings: ['bacon']
    })
    expect(builderPrice(['base.unknown', 'cheese.pepperjack', 'toppings.bacon'])).toBe(63000)
  })

  it('treats an explicitly empty topping list as no toppings', () => {
    const selection = builderSelection({ ...defaultBuilderConfig(), toppings: [] })
    expect(selection.some(token => token.startsWith('toppings.'))).toBe(false)
    expect(builderConfig(selection).toppings).toEqual([])
  })

  it('returns ordered option details for the cart summary', () => {
    const config = { ...defaultBuilderConfig(), toppings: ['bacon', 'pickles'] }
    expect(builderSummary(builderSelection(config)).map(({ option }) => option.id)).toEqual([
      'double', 'brioche', 'cheddar', 'house', 'mild', 'pickles', 'bacon'
    ])
  })

  it('toggles single and multiple choices without mutating the previous config', () => {
    const start = defaultBuilderConfig()
    const single = toggleBuilderOption(start, 'base', 'single')
    expect(single.base).toBe('single')
    expect(start.base).toBe('double')

    const added = toggleBuilderOption(start, 'toppings', 'bacon')
    expect(added.toppings).toEqual(['bacon'])
    expect(start.toppings).toEqual([])

    const removed = toggleBuilderOption(added, 'toppings', 'bacon')
    expect(removed.toppings).toEqual([])
    expect(added.toppings).toEqual(['bacon'])

    expect(toggleBuilderOption(start, 'missing', 'bacon')).toBe(start)
    expect(toggleBuilderOption(start, 'base', 'missing')).toBe(start)
  })
})
