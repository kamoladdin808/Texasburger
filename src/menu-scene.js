// The menu stage: one dish at a time. Turning the page throws its ingredients to one side,
// and the next dish comes together from the other. A tap takes the dish apart to look inside.
import * as THREE from 'three'
import { loadBurger } from './burger-model'
import { createPantry, noise } from './food-parts'
import { createKitchen } from './menu-dishes'
import { createKit } from './scene-kit'

const { lerp, clamp } = THREE.MathUtils
const TAU = Math.PI * 2
const frame = [5.9, 3.9] // the largest dish, in world units
const kept = 12

export async function prepareMenuScene() {
  const source = await loadBurger()
  return (canvas, options) => createMenuScene(source, canvas, options)
}

function createMenuScene(source, canvas, { compact, onLost }) {
  const kit = createKit(canvas, { compact, reach: 4.6, wallZ: -3.4 })
  const { scene, camera, wall } = kit
  wall.material.opacity = .26
  const pantry = createPantry(compact), kitchen = createKitchen(source, pantry, compact)
  const made = new Map()

  function dish(id) {
    if (made.has(id)) { const old = made.get(id); made.delete(id); made.set(id, old); return old }
    const { parts, whole, play, apart, tilt, size, middle } = kitchen.cook(id)
    const group = new THREE.Group(), sway = new THREE.Group(), body = new THREE.Group()
    body.rotation.set(tilt[0], tilt[1], 0)
    body.add(...parts, ...(whole ? [whole] : []))
    group.add(sway); sway.add(body)
    let wide = size, centre = middle && new THREE.Vector3(...middle)
    if (!wide) {
      const box = new THREE.Box3().setFromObject(group), extent = box.getSize(new THREE.Vector3())
      wide = [Math.hypot(extent.x, extent.z * .35), extent.y]
      centre = box.getCenter(new THREE.Vector3())
    } else centre.applyEuler(body.rotation)
    body.position.copy(centre).negate()
    group.scale.setScalar(Math.min(frame[0] / wide[0], frame[1] / wide[1]))
    const back = centre.clone().applyQuaternion(body.quaternion.clone().invert())
    const homes = parts.map((part, i) => {
      const from = part.position.clone(), out = from.clone().sub(back)
      return {
        part, from, turn: part.quaternion.clone(), size: part.scale.x, late: parts.length > 1 ? noise(i, 4.3) * .5 + i / parts.length * .5 : 0,
        // Opened: layers rise apart, loose pieces drift outwards.
        open: new THREE.Vector3(out.x * .55 + (noise(i, 3.7) - .5) * .5, (out.y * 1.15 + (i / Math.max(1, parts.length - 1) - .5) * 1.1) * Math.min(1, 9 / parts.length), out.z * .6),
        fly: new THREE.Vector3(8 + noise(i, 7.7) * 5, (noise(i, 5.9) - .5) * 9, (noise(i, 9.7) - .35) * 5),
        axis: new THREE.Vector3(noise(i, 2.3) - .5, noise(i, 6.1) - .5, noise(i, 8.9) - .5).normalize(), spin: 2 + noise(i, 3.1) * 5
      }
    })
    group.traverse((part) => { part.frustumCulled = false })
    group.visible = false
    scene.add(group)
    const ready = { id, group, sway, homes, whole, play, apart }
    made.set(id, ready)
    return ready
  }
  function forget() {
    for (const [id, old] of made) {
      if (made.size <= kept) return
      if (old === now || leaving.some((one) => one.dish === old) || coming.includes(id)) continue
      scene.remove(old.group)
      old.group.traverse((part) => { if (part.geometry && !part.geometry.userData.kept) part.geometry.dispose() })
      made.delete(id)
    }
  }

  let gone = false, held = null, now = null, leaving = [], coming = [], idle = 0, aspect = 1, tight = false, area = null, wanted = null
  const state = { t: 0, side: 1, open: 0, opened: false, back: 1, hop: 1, drag: 0, pull: 0, lookX: 0, lookY: 0, pointerX: 0, pointerY: 0, time: 0 }
  const wait = window.requestIdleCallback ?? ((run) => setTimeout(run, 60)), stop = window.cancelIdleCallback ?? clearTimeout
  // Neighbours are cooked in advance, one per idle moment, so a swipe never waits.
  function prepare() {
    stop(idle); clearTimeout(idle) // it may be either kind, and a forgotten one would run forever
    if (gone) return
    const next = coming.find((id) => !made.has(id))
    if (!next || state.t < 1) { if (next) idle = setTimeout(prepare, 150); return }
    idle = wait(() => kit.prepare(dish(next).group).then(() => { if (gone) return; forget(); prepare() }))
  }

  const spot = new THREE.Vector3(), roll = new THREE.Quaternion(), along = new THREE.Vector3()
  const backOut = (t) => 1 + 2.1 * (t - 1) ** 3 + 1.1 * (t - 1) ** 2
  // `away` is how far each part is from its place: 0 at home, 1 off the screen. `side` is where it goes.
  function pose(one, t, side, coming) {
    const { group, sway, homes, whole } = one, hop = one === now ? Math.sin(state.hop * Math.PI) : 0, open = one === now ? state.open : 0
    const pull = one === now ? state.pull : 0, loose = Math.min(1, Math.abs(pull) * 1.5)
    group.visible = true
    sway.rotation.y = Math.sin(state.time * .55) * .2 + state.lookX * .32 + (one === now ? (1 - (1 - state.hop) ** 3) * TAU * (state.hop < 1 ? 1 : 0) : 0)
    sway.rotation.x = state.lookY * .1
    sway.position.set(pull * 3.2, Math.sin(state.time * 1.3) * .05 + hop * .55 + open * .16, 0)
    sway.scale.setScalar(1 - open * .4)
    for (const { part, from, turn, size, late, open: apart, fly, axis, spin } of homes) {
      const k = clamp((t - late * .42) / .58, 0, 1), away = coming ? 1 - backOut(k) : k * k * (1.6 - .6 * k)
      spot.copy(from).addScaledVector(apart, open + hop * .12)
      along.set(fly.x * side, fly.y, fly.z)
      spot.addScaledVector(along, away)
      along.set(fly.x * Math.sign(pull) * .35, fly.y * .3, fly.z * .25)
      spot.addScaledVector(along, loose * loose * (.3 + late))
      part.position.copy(spot)
      part.quaternion.copy(turn).premultiply(roll.setFromAxisAngle(axis, away * spin + loose * loose * 1.6 * (late - .3)))
      part.scale.setScalar(size * clamp(1.25 - Math.abs(away) * .55, .3, 1))
    }
    if (whole) whole.position.set(coming ? 0 : t * t * side * 13, 0, 0)
  }

  kit.onFrame((delta) => {
    const damp = (rate) => 1 - Math.exp(-rate * delta), slow = Math.min(delta, .05)
    state.time += delta
    state.lookX = lerp(state.lookX, state.pointerX, damp(4))
    state.lookY = lerp(state.lookY, state.pointerY, damp(4))
    state.pull = lerp(state.pull, state.drag, damp(18))
    state.open = lerp(state.open, state.opened ? 1 : 0, damp(7))
    state.hop = Math.min(1, state.hop + slow / .75)
    state.back = clamp(state.back + (state.opened ? -slow : slow) / 1.8, .1, 1)
    leaving = leaving.filter((one) => {
      one.t += slow / .55
      if (one.t >= 1) { one.dish.group.visible = false; return false }
      pose(one.dish, one.t, one.side, false)
      return true
    })
    if (wanted && area && Math.abs(wanted[0] - area[0]) + Math.abs(wanted[1] - area[1]) > .001) {
      area = area.map((edge, i) => lerp(edge, wanted[i], damp(8)))
      place()
    }
    // A new dish starts moving only when the graphics card has all of it.
    if (!now || now === held) return
    state.t = Math.min(1, state.t + slow / (now.play ? 2.1 : 1.05))
    pose(now, state.t, state.side, true)
    // Fries start as a whole potato: it is cut, fried and packed before your eyes.
    // Taken apart, they turn back into the potato.
    if (now.apart && state.open > .001) now.apart(1, state.time, state.open)
    now.play?.(lerp(-.12, 1, Math.min(state.t, state.back)), state.time)
  })

  function place() {
    const tan = Math.tan(THREE.MathUtils.degToRad(14)), small = aspect < .9
    const [tall, broad, middle] = tight ? [.8, .8, .5] : small ? [area ? area[1] - area[0] : .36, .9, area ? (area[0] + area[1]) / 2 : .42] : [.56, .46, .56]
    const distance = Math.max(frame[1] / (tall * 2 * tan), frame[0] / (broad * 2 * tan * aspect))
    camera.position.set(0, 0, distance)
    camera.lookAt(0, 0, 0)
    camera.setViewOffset(1000 * aspect, 1000, 0, (.5 - middle) * 1000, 1000 * aspect, 1000)
  }
  const lost = (event) => { event.preventDefault(); onLost?.() }
  canvas.addEventListener('webglcontextlost', lost)
  return {
    ids: kitchen.ids,
    show(id, step, neighbours = []) {
      coming = neighbours
      if (now?.id !== id) {
        const next = dish(id)
        leaving = leaving.filter((one) => one.dish !== next)
        if (now) leaving.push({ dish: now, t: 0, side: -step })
        now = next
        held = next
        next.group.visible = false
        kit.prepare(next.group).then(() => { if (held === next) held = null })
        Object.assign(state, { t: 0, side: step, open: 0, opened: false, back: 1, hop: 1, drag: 0, pull: 0 })
      }
      prepare()
      return kit.prepare(now.group)
    },
    settle() { state.t = 1 }, // the dish stands finished, without flying in
    // Phones: the free band between the name and the text, as shares of the height.
    setArea(top, bottom) {
      wanted = [top, Math.max(top + .16, bottom)]
      if (!area) { area = wanted; place() }
    },
    setOpen(value) { state.opened = value },
    setDrag(share) { state.drag = share },
    hop() { state.hop = 0 },
    // One finished dish on a clear canvas, for the small pictures (scripts/menu-sprites.mjs).
    still(id) {
      for (const old of made.values()) old.group.visible = false
      leaving = []; now = dish(id)
      Object.assign(state, { t: 1, open: 0, opened: false, back: 1, hop: 1, pull: 0, drag: 0 })
      wall.visible = false; tight = true; place()
    },
    setProgress() {},
    setPointer(x, y) { state.pointerX = x; state.pointerY = y },
    resize(width, height) { aspect = kit.resize(width, height) || aspect; place() },
    run: kit.run,
    tune: kit.tune,
    dispose() { gone = true; stop(idle); clearTimeout(idle); canvas.removeEventListener('webglcontextlost', lost); kit.dispose(); kitchen.dispose(); pantry.dispose() }
  }
}
