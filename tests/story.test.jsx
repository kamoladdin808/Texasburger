import React from 'react'
import { MemoryRouter } from 'react-router-dom'
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { aboutBeats, beatName, contactBeats, dayClock, dayPart, restaurantClock } from '../src/story-beats'
import { copy } from '../src/copy'
import { AboutPage } from '../src/about'
import { ContactPage } from '../src/contact'

const props = { t: (key) => copy[key][1], local: (value) => value[1], language: 'ru' }

describe('stories', () => {
  it('names the scene for any scroll position', () => {
    expect(beatName(aboutBeats, 0)).toBe('grill')
    expect(beatName(aboutBeats, 1)).toBe('table')
    expect(beatName(contactBeats, .4)).toBe('hours')
  })
  it('runs the day from opening to midnight', () => {
    expect(dayClock(dayPart(aboutBeats.day))).toBe('11:00')
    expect(dayClock(dayPart(aboutBeats.table))).toBe('00:00')
    expect(dayClock(.5)).toBe('17:30')
  })
  it('knows the time in Urgench and whether the kitchen is open', () => {
    expect(restaurantClock(Date.UTC(2026, 0, 1, 6, 0))).toMatchObject({ text: '11:00', open: true })
    expect(restaurantClock(Date.UTC(2026, 0, 1, 5, 59))).toMatchObject({ text: '10:59', open: false })
    expect(restaurantClock(Date.UTC(2026, 0, 1, 18, 59))).toMatchObject({ text: '23:59', open: true })
    expect(restaurantClock(Date.UTC(2026, 0, 1, 19, 0))).toMatchObject({ text: '00:00', open: false })
  })
  it('keeps every contact and fact without 3D', () => {
    render(<MemoryRouter><ContactPage {...props} /></MemoryRouter>)
    expect(screen.getByRole('link', { name: '+998 88 187 86 88' })).toHaveAttribute('href', 'tel:+998881878688')
    expect(screen.getByTitle(copy.mapTitle[1])).toBeInTheDocument()
    render(<MemoryRouter><AboutPage {...props} /></MemoryRouter>)
    for (const key of ['value1', 'value2', 'value3']) expect(screen.getByText(copy[key][1])).toBeInTheDocument()
  })
})
