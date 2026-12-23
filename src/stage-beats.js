// Scroll beats of the pinned stage. Colours and captions follow the same list.
export const beats = [
  { id: 'hero', at: 0, bg: '#d3200f', shape: '#a8140a', ink: '#fff' },
  { id: 'bun', at: .085, bg: '#ffc400', shape: '#ff9f0a', ink: '#15110f' },
  { id: 'veg', at: .165, bg: '#fff0da', shape: '#ffcf9e', ink: '#15110f' },
  { id: 'greens', at: .245, bg: '#0f5a34', shape: '#0a4226', ink: '#fff' },
  { id: 'cheese', at: .325, bg: '#d3200f', shape: '#a8140a', ink: '#fff' },
  { id: 'grill', at: .415, bg: '#15110f', shape: '#3a1006', ink: '#fff' },
  { id: 'count', at: .69, bg: '#ffc400', shape: '#ff9f0a', ink: '#15110f' },
  { id: 'roll', at: .83, bg: '#fff0da', shape: '#ffcf9e', ink: '#15110f' },
  { id: 'make', at: .97, bg: '#0f5a34', shape: '#0a4226', ink: '#fff' },
  { id: 'combo', at: 1.1, bg: '#ffc400', shape: '#ffc400', ink: '#15110f' }
]
export const wipe = .022
// Where the stage lets go. With the weekly combo it waits until the potato has become fries.
export const stageEnd = 1.16, comboEnd = 1.43
export const ramp = (value, from, to) => Math.min(1, Math.max(0, (value - from) / (to - from)))
export function beatAt(progress) {
  let current = 0
  beats.forEach((beat, index) => { if (progress >= beat.at) current = index })
  return current
}
