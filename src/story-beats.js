// Scroll beats of the pinned stories: About, Contact and the delivery on the home page. Scenes and captions share them.
export const aboutBeats = { grill: 0, flip: .15, build: .31, day: .55, table: .78 }
export const contactBeats = { call: 0, hours: .3, find: .64 }
export const deliveryBeats = { launch: 0, jam: .2, roofs: .4, hover: .54, drop: .67, order: .86 }

export const ramp = (value, from, to) => Math.min(1, Math.max(0, (value - from) / (to - from)))
export function beatName(beats, progress) {
  return Object.keys(beats).filter((name) => progress >= beats[name]).at(-1)
}
// The day passes while the light circles the burger: 0 is opening time, 1 is midnight.
export const dayPart = (progress) => ramp(progress, aboutBeats.day + .015, aboutBeats.table - .035)
export function dayClock(part) {
  const minutes = Math.round((11 + part * 13) * 6) * 10
  return String(Math.floor(minutes / 60) % 24).padStart(2, '0') + ':' + String(minutes % 60).padStart(2, '0')
}

// Urgench is UTC+5 all year round; the restaurant is open from 11:00 to midnight.
export function restaurantClock(now = Date.now()) {
  const date = new Date(now + 5 * 3600000)
  const hours = date.getUTCHours(), minutes = date.getUTCMinutes()
  return { hours, minutes, seconds: date.getUTCSeconds() + date.getUTCMilliseconds() / 1000, open: hours >= 11,
    text: String(hours).padStart(2, '0') + ':' + String(minutes).padStart(2, '0') }
}
