import React from 'react'
import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { Delivery } from '../src/delivery'
import { deliveryTexts } from '../src/delivery-terms'
import { copy } from '../src/copy'
import { restaurantDetails } from '../src/data'

describe('delivery block', () => {
  it('shows how to order without 3D in every language', () => {
    for (const index of [0, 1, 2]) {
      const t = (key) => copy[key][index]
      const terms = deliveryTexts(t, ['en', 'ru', 'uz'][index])
      expect(terms.time + terms.price).not.toMatch(/[{}]/)
      const { unmount } = render(<MemoryRouter><Delivery t={t} language={['en', 'ru', 'uz'][index]} flying={false} /></MemoryRouter>)
      expect(screen.getByRole('heading', { name: t('deliveryWhere') })).toBeTruthy()
      expect(screen.getByRole('link', { name: restaurantDetails.phone }).getAttribute('href')).toBe('tel:' + restaurantDetails.phoneDigits)
      expect(screen.getByText((terms.time + '. ' + terms.price).replace(/\s/g, ' '))).toBeTruthy()
      unmount()
    }
  })
})
