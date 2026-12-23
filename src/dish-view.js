// A live 3D dish for sheets and the cart. set() compares the new dish with the one on screen:
// new ingredients drop in, removed ones fly off, the rest move to their new places.
import * as THREE from 'three'
import { loadBurger } from './burger-model'
import { createPantry, noise } from './food-parts'
import { createKitchen } from './menu-dishes'
import { createKit } from './scene-kit'

const { lerp, clamp } = THREE.MathUtils
const TAU = Math.PI * 2
const smooth = (t) => t * t * (3 - 2 * t)
const bounce = (t) => t < .62 ? (t / .62) ** 2 : 1 - .09 * Math.sin((t - .62) / .38 * Math.PI)

export async function prepareDishView() {
  const source = await loadBurger()
  return (canvas, options) => createDishView(source, canvas, options)
}

function createDishView(source, canvas, { compact, onLost }) {
  const kit = createKit(canvas, { compact, reach: 4.6, wallZ: -3.2 })
  const { scene, camera } = kit
  kit.wall.material.opacity = .22
  const pantry = createPantry(compact), kitchen = createKitchen(source, pantry, compact)
  const sway = new THREE.Group(), body = new THREE.Group()
  sway.add(body); scene.add(sway)

  let items = new Map(), gone = [], aspect = 1, started = false, row = false, hold = 0
  const state = { time: 0, hop: 1, land: 0, lookX: 0, lookY: 0, pointerX: 0, pointerY: 0 }
  const now = { wide: 4, tall: 3, x: 0, y: 1.4, z: 0, tiltX: 0, tiltY: 0 }, want = { ...now }

  // Shared geometry and material name an ingredient; equal ones are counted in order.
  function signature(object) {
    let first = null
    object.traverse((part) => { if (!first && part.isMesh) first = part })
    if (!first) return 'empty'
    return (object.userData.kind ?? '') + (first.geometry.userData.kept ? first.geometry.uuid : '') + [first.material].flat()[0].uuid
  }
  function discard(object) {
    object.removeFromParent()
    object.traverse((part) => { if (part.geometry && !part.geometry.userData.kept) part.geometry.dispose() })
  }

  function serve(dish) {
    const { parts, whole, play, tilt } = kitchen.serve(dish)
    play?.(1, 0)
    return { parts: whole ? [whole] : parts, tilt }
  }
  // In a row every dish is one piece, all standing on one line.
  function line(dishes) {
    const deep = dishes.length > 3
    return dishes.map((dish, i) => {
      const { parts, tilt } = serve(dish), inner = new THREE.Group(), holder = new THREE.Group()
      inner.rotation.set(tilt[0] * .6, tilt[1], 0)
      inner.add(...parts); holder.add(inner)
      const box = new THREE.Box3().setFromObject(holder), size = box.getSize(new THREE.Vector3()), middle = box.getCenter(new THREE.Vector3())
      inner.position.set(-middle.x, -box.min.y, -middle.z)
      holder.scale.setScalar(Math.min(2.9 / size.x, 2.7 / size.y))
      holder.position.set((i - (dishes.length - 1) / 2) * (deep ? 1.95 : 2.55), 0, deep ? (i % 2 ? -1.5 : .5) : 0)
      holder.userData.kind = dish.key
      return holder
    })
  }

  function set(dishes, inRow = false) {
    if (row !== inRow) { for (const one of items.values()) discard(one.object); items.clear(); row = inRow }
    const served = inRow ? { parts: line(dishes), tilt: [0, 0] } : serve(dishes[0])
    const next = new Map(), counts = {}, trial = new THREE.Group()
    let fresh = 0
    trial.rotation.set(served.tilt[0], served.tilt[1], 0)
    trial.add(...served.parts)
    const box = new THREE.Box3().setFromObject(trial), size = box.getSize(new THREE.Vector3()), middle = box.getCenter(new THREE.Vector3())
    for (const object of served.parts) {
      const name = inRow ? object.userData.kind : signature(object), key = name + '#' + (counts[name] = (counts[name] ?? 0) + 1)
      const home = { place: object.position.clone(), turn: object.quaternion.clone(), size: object.scale.x }, old = items.get(key)
      const one = { object, home, from: null, t: 0, wait: 0 }
      if (old && old.t > .5) {
        one.from = { place: old.object.position.clone(), turn: old.object.quaternion.clone(), size: old.object.scale.x }
      } else one.wait = .001 + fresh++ * (started ? .055 : Math.min(.07, 1.1 / served.parts.length)) + (started ? .12 : 0)
      if (old) { items.delete(key); discard(old.object) }
      body.add(object)
      object.traverse((part) => { part.frustumCulled = false })
      next.set(key, one)
    }
    let order = 0
    for (const one of items.values()) gone.push({ ...one, t: 0, place: one.object.position.clone(), side: order++ % 2 ? 1 : -1 })
    items = next
    Object.assign(want, { wide: size.x + size.z * .12, tall: size.y, x: middle.x, y: middle.y, z: middle.z, tiltX: served.tilt[0], tiltY: served.tilt[1] })
    if (!started) Object.assign(now, want)
    started = true
    hold++
    place()
    return kit.prepare().then(() => { hold-- })
  }

  function place() {
    const tan = Math.tan(THREE.MathUtils.degToRad(14))
    camera.position.set(0, 0, Math.max(now.tall / (.8 * 2 * tan), now.wide / (.84 * 2 * tan * aspect)) + 1)
    camera.lookAt(0, 0, 0)
    // The centre of the dish turns with its tilt, so it is taken back in the turned frame.
    body.rotation.set(now.tiltX, now.tiltY, 0)
    body.position.set(-now.x, -now.y, -now.z)
  }

  const turn = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), roll = new THREE.Vector3(1, .3, .6).normalize()
  kit.onFrame((delta) => {
    const slow = hold ? 0 : Math.min(delta, .05), damp = (rate) => 1 - Math.exp(-rate * delta)
    state.time += delta
    state.lookX = lerp(state.lookX, state.pointerX, damp(4))
    state.lookY = lerp(state.lookY, state.pointerY, damp(4))
    state.hop = Math.min(1, state.hop + slow / .6)
    state.land = lerp(state.land, 0, damp(9))
    for (const key in now) now[key] = lerp(now[key], want[key], damp(7))
    place()
    sway.rotation.y = Math.sin(state.time * .6) * (row ? .07 : .22) + state.lookX * (row ? .12 : .3)
    sway.rotation.x = state.lookY * .08
    sway.scale.set(1 + state.land * .03, 1 - state.land * .05, 1 + state.land * .03)
    let i = 0
    for (const one of items.values()) {
      const { object, home, from } = one, before = one.t
      i++
      if (one.wait > 0) { one.wait -= slow; object.visible = false; continue }
      object.visible = true
      one.t = Math.min(1, one.t + slow / (from ? .4 : .5))
      if (from) {
        const k = smooth(one.t)
        object.position.lerpVectors(from.place, home.place, k)
        object.quaternion.slerpQuaternions(from.turn, home.turn, k)
        object.scale.setScalar(lerp(from.size, home.size, k))
      } else {
        const k = bounce(one.t)
        object.position.copy(home.place)
        object.position.y += (1 - k) * now.tall * 1.7
        object.quaternion.copy(home.turn).premultiply(turn.setFromAxisAngle(roll, (1 - Math.min(1, one.t / .62)) * (noise(i, 3.3) - .5) * 1.6))
        object.scale.setScalar(home.size)
        if (before < .62 && one.t >= .62) state.land = 1
      }
      const jump = Math.sin(clamp(state.hop * 1.25 - (i % 5) * .05, 0, 1) * Math.PI)
      object.position.y += jump * (row ? .5 : .12 + i / items.size * .5)
      if (row) object.quaternion.premultiply(turn.setFromAxisAngle(up, Math.sin(state.time * .7 + i * 1.7) * .3))
    }
    gone = gone.filter((one) => {
      one.t += slow / .5
      if (one.t >= 1) { discard(one.object); return false }
      one.object.position.set(one.place.x + one.side * one.t * one.t * now.wide * 2.4, one.place.y + Math.sin(one.t * Math.PI) * .9, one.place.z + one.t)
      one.object.rotateZ(-one.side * slow * TAU)
      return true
    })
  })

  const lost = (event) => { event.preventDefault(); onLost?.() }
  canvas.addEventListener('webglcontextlost', lost)
  return {
    set,
    settle() { for (const one of items.values()) Object.assign(one, { t: 1, wait: 0 }) }, // stands finished, without dropping in
    hop() { state.hop = 0 },
    setProgress() {},
    setPointer(x, y) { state.pointerX = x; state.pointerY = y },
    resize(width, height) { aspect = kit.resize(width, height) || aspect; place() },
    run: kit.run,
    tune: kit.tune,
    dispose() {
      canvas.removeEventListener('webglcontextlost', lost)
      kit.dispose(); kitchen.dispose(); pantry.dispose()
      // Sheets open often, and a browser keeps only a few 3D contexts alive.
      canvas.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext()
    }
  }
}
