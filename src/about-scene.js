// The way of one order: the patty on the grill, the flip, the layers, a day of light, a table for everyone.
import * as THREE from 'three'
import { createRig } from './camera-rig'
import { createBurger, createSeeds, glowTexture, loadBurger } from './burger-model'
import { createGrill } from './grill'
import { createKit } from './scene-kit'
import { aboutBeats as at, dayPart, ramp } from './story-beats'

const { lerp, clamp, smoothstep } = THREE.MathUtils
const settle = (t) => 1 - (1 - t) ** 3
const landing = (t) => t < .62 ? 1 - (t / .62) ** 2 : Math.sin((t - .62) / .38 * Math.PI) * .06 * (1 - (t - .62) / .38)
const stops = {
  wide: [
    [0, 11, 13, -24, -.5, .17, -.02], [.1, 10, 16, -14, -.5, .17, 0],
    [at.flip + .03, 11, 34, 22, -.2, -.2, .04], [at.build - .03, 10.5, 30, 34, -.2, -.2, .04],
    [at.build + .07, 13.5, 9, 0, 0, .22, 0], [at.day - .03, 12.5, 7, -10, 0, .22, 0],
    [at.day + .05, 13, 6, 0, .1, 0, .05], [at.table - .03, 12, 9, 0, .1, 0, .05],
    [at.table + .08, 30, 27, 0, -1, .24, .05], [1, 28, 46, 34, -1, .26, .03]
  ],
  tall: [
    [0, 17, 16, -20, -.5, 0, -.12], [.1, 16, 18, -12, -.5, 0, -.12],
    [at.flip + .03, 17, 36, 18, -.2, 0, -.15], [at.build - .03, 16.5, 32, 28, -.2, 0, -.15],
    [at.build + .07, 23, 10, 0, 0, 0, -.2], [at.day - .03, 22, 8, -10, 0, 0, -.2],
    [at.day + .05, 21, 7, 0, .1, 0, -.04], [at.table - .03, 20, 9, 0, .1, 0, -.04],
    [at.table + .08, 40, 32, 0, -1, 0, -.1], [1, 38, 50, 34, -1, 0, -.1]
  ]
}
// Light through the day: part of the day, colour, strength.
const daylight = [[0, '#fff1d8', 3.1], [.35, '#ffe0b0', 3], [.58, '#ffa552', 2.9], [.74, '#ff6430', 2.2], [.86, '#7f9cff', 1.5], [1, '#9db4ff', 1.7]]
  .map(([part, color, power]) => ({ part, color: new THREE.Color(color), power }))

export async function prepareAboutScene() {
  const source = await loadBurger()
  return (canvas, options) => createAboutScene(source, canvas, options)
}

function createAboutScene(source, canvas, { compact, onLost }) {
  const kit = createKit(canvas, { compact, reach: 8, wallZ: -30 })
  const { scene, camera, key, rim, fill, wall } = kit
  wall.visible = false
  const place = createRig(camera, stops)

  const { group, layers, pattyMaterial } = createBurger(source, { stride: compact ? 2 : 1 })
  const spin = new THREE.Group()
  group.position.y = -1.45
  spin.add(group)
  scene.add(spin)
  const pattyIndex = layers.findIndex((layer) => layer.chapter === 'patty')
  const patty = layers[pattyIndex]
  const baseBox = new THREE.Box3().setFromObject(layers[0].object)
  const ground = baseBox.min.y - layers[0].object.position.y + layers[0].y + (baseBox.min.y < -1 ? 0 : -1.45)

  // Four more patties share the grill with the one we follow.
  const meat = patty.object.children[0]
  const others = [[-4.5, 0], [4.5, 0], [-2.25, -4], [2.25, -4]].map(([x, z], i) => {
    const other = meat.clone()
    other.position.set(x, patty.y - 1.45, z)
    other.rotation.y = i * 1.9 + .6
    other.userData.z = z
    scene.add(other)
    return other
  })
  const grill = createGrill(compact, 17)
  scene.add(grill.group)

  const floor = new THREE.Mesh(new THREE.CircleGeometry(24, 48), new THREE.MeshStandardMaterial({ color: '#6b4630', roughness: .72, map: glowTexture('255,255,255'), transparent: true, depthWrite: false }))
  floor.rotation.x = -Math.PI / 2
  floor.position.y = ground
  floor.receiveShadow = true
  scene.add(floor)

  // The company: light copies on two rings around the first burger.
  const model = createBurger(source, { stride: compact ? 4 : 3, plain: true })
  model.pattyMaterial.color.setRGB(.84, .8, .78)
  const company = []
  for (const [count, radius, turn] of compact ? [[6, 5, 0]] : [[6, 5, 0], [9, 9.6, .3]]) {
    for (let i = 0; i < count; i++) {
      const guest = company.length ? model.group.clone() : model.group
      const angle = i / count * Math.PI * 2 + turn
      guest.position.set(Math.sin(angle) * radius, 0, Math.cos(angle) * radius)
      guest.userData = { turn: company.length * 1.7, tilt: Math.sin(company.length * 7) * .03 }
      company.push(guest)
      scene.add(guest)
    }
  }

  const { seeds, flights } = createSeeds(compact ? 40 : 90)
  scene.add(seeds)
  const raw = new THREE.Color(1.45, .78, .8), cooked = new THREE.Color(.84, .8, .78)
  const warm = key.color.clone(), light = new THREE.Color(), dummy = new THREE.Object3D()
  const state = { target: 0, progress: 0, pointerX: 0, pointerY: 0, lookX: 0, lookY: 0, turn: 0, turnSpeed: 0, dragging: false, hop: 1, toss: 1, flips: 0, time: 0, intro: 0 }
  let aspect = 1

  kit.onFrame((delta) => {
    const damp = (rate) => 1 - Math.exp(-rate * delta)
    state.time += delta
    state.intro = Math.min(state.intro + delta / 1.6, 1)
    state.hop = Math.min(state.hop + delta / .75, 1)
    state.toss = Math.min(state.toss + delta / .85, 1)
    state.progress = lerp(state.progress, state.target, damp(7))
    state.lookX = lerp(state.lookX, state.pointerX, damp(4))
    state.lookY = lerp(state.lookY, state.pointerY, damp(4))
    if (!state.dragging) state.turnSpeed *= 1 - damp(2.2)
    state.turn += state.turnSpeed * delta

    const p = state.progress
    const grilling = 1 - smoothstep(p, at.build - .03, at.build + .035)
    const build = ramp(p, at.build, at.build + .15)
    const day = dayPart(p), daily = smoothstep(p, at.day - .03, at.day + .02) * (1 - smoothstep(p, at.table - .03, at.table + .03))
    const crowd = ramp(p, at.table - .01, at.table + .13)

    // The patty turns with the scroll, and once more whenever it is tossed.
    const flip = smoothstep(p, at.flip, at.flip + .075), toss = settle(state.toss)
    const jump = Math.sin(flip * Math.PI) * 2.1 + Math.sin(state.toss * Math.PI) * 1.9 * grilling
    const hop = Math.sin(state.hop * Math.PI)
    layers.forEach((layer, i) => {
      const { object } = layer
      if (i === pattyIndex) {
        object.position.y = layer.y + jump + hop * .5 * (1 - grilling) + (1 - settle(state.intro)) * 7
        object.rotation.x = (flip + state.flips - 1 + toss) * Math.PI
        return
      }
      const order = i < pattyIndex ? i * .16 : .3 + (i - pattyIndex) * .13
      const t = settle(clamp(build * 2 - order, 0, 1)), away = 1 - t, angle = i * 2.4 + .5
      object.visible = t > .001
      object.position.set(Math.sin(angle) * 9 * away, layer.y + (i < pattyIndex ? -4 : 6) * away + hop * (.16 + i * .085), Math.cos(angle) * 5 * away)
      object.rotation.set(away * 1.4, away * 3 * (i % 2 ? 1 : -1), away * .8)
      layer.pour?.(0)
    })
    pattyMaterial.color.copy(raw).lerp(cooked, smoothstep(p, .05, at.flip + .1))
    others.forEach((other, i) => {
      const own = smoothstep(p, at.flip + .02 + i * .012, at.flip + .09 + i * .012)
      other.visible = grilling > .01
      other.position.y = patty.y - 1.45 + Math.sin(own * Math.PI) * 1.7 + (1 - settle(clamp(state.intro * 1.6 - .15 * (i + 1), 0, 1))) * 7 - (1 - grilling) * 9
      other.rotation.x = own * Math.PI
    })
    spin.rotation.y = state.turn + (1 - grilling) * state.time * .14
    spin.rotation.z = -state.lookX * .03 * (1 - grilling)

    grill.show(grilling > .01)
    if (grilling > .01) {
      grill.group.position.y = patty.y - 1.45 - .45 - (1 - grilling) * 9
      grill.update(state.time, grilling)
    }
    floor.material.opacity = smoothstep(p, at.build + .08, at.build + .16)
    floor.visible = floor.material.opacity > .01

    let stop = 0
    while (stop < daylight.length - 2 && day > daylight[stop + 1].part) stop++
    const a = daylight[stop], b = daylight[stop + 1], blend = ramp(day, a.part, b.part)
    light.copy(a.color).lerp(b.color, blend)
    key.color.copy(warm).lerp(light, daily)
    // After sunset the moon takes over from the left.
    const sun = day < .8 ? lerp(.3, 2.95, day / .8) : lerp(.5, 1.05, (day - .8) / .2)
    key.position.set(lerp(-8.8, -Math.cos(sun) * 12, daily), lerp(9.6, Math.max(.2, Math.sin(sun)) * 12, daily), lerp(13.6, 7, daily))
    key.intensity = lerp(lerp(2.4, 1.5, grilling), lerp(a.power, b.power, blend), daily)
    const night = daily * smoothstep(day, .7, .9)
    scene.environmentIntensity = lerp(lerp(.32, .2, grilling), .1, night)
    fill.intensity = lerp(.7, .12, Math.max(night, grilling * .7))
    rim.intensity = 2.2 + grilling * 1.2

    company.forEach((guest, i) => {
      const t = clamp(crowd * (company.length * .16 + 1) - i * .16, 0, 1)
      const wave = clamp((state.hop * 1.6 - .08 * i) / .6, 0, 1)
      guest.visible = t > 0
      guest.position.y = -1.45 + landing(t) * 15 + Math.sin(wave * Math.PI) * .7
      guest.rotation.set(0, guest.userData.turn + state.time * .1 * (i % 2 ? 1 : -1), guest.userData.tilt + (1 - t) * .6)
    })

    const swirl = Math.sin(ramp(p, at.build - .01, at.day) * Math.PI)
    seeds.visible = swirl > .01
    if (seeds.visible) {
      flights.forEach((f, i) => {
        const angle = f.spin + state.time * f.speed * .25 + p * 9, reach = 3 + Math.hypot(f.x, f.z) * .7
        dummy.position.set(Math.sin(angle) * reach, f.y * .55 + Math.sin(state.time * f.speed + f.spin) * .3, Math.cos(angle) * reach)
        dummy.rotation.set(state.time * f.speed + f.spin, f.spin * 2, state.time * f.speed * .7)
        dummy.scale.setScalar(f.size * swirl)
        dummy.updateMatrix()
        seeds.setMatrixAt(i, dummy.matrix)
      })
      seeds.instanceMatrix.needsUpdate = true
    }
    place(p, aspect, state.lookX, state.lookY)
  })

  const lost = (event) => { event.preventDefault(); onLost?.() }
  canvas.addEventListener('webglcontextlost', lost)
  return {
    setProgress(value) { state.target = value },
    setPointer(x, y) { state.pointerX = x; state.pointerY = y },
    startDrag() { state.dragging = true; state.turnSpeed = 0 },
    drag(pixels, seconds) { const angle = pixels * .009; state.turn += angle; state.turnSpeed = clamp(angle / Math.max(seconds, .008), -9, 9) },
    endDrag() { state.dragging = false },
    tap() {
      if (state.progress >= at.build) state.hop = 0
      else if (state.toss === 1) { state.toss = 0; state.flips++ }
    },
    resize(width, height) { aspect = kit.resize(width, height) || aspect },
    run: kit.run,
    tune: kit.tune,
    dispose() { canvas.removeEventListener('webglcontextlost', lost); kit.dispose() }
  }
}
