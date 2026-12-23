// The burger on the pinned stage: whole, taken apart, on the grill, one to three patties high,
// then rolling across the screen, shuffling its layers and landing next to its fries and cola in the weekly combo.
import * as THREE from 'three'
import { createBurger, createSeeds, loadBurger } from './burger-model'
import { createCola } from './cola'
import { createFries } from './fries'
import { createGrill } from './grill'
import { isLoading } from './loader'
import { createKit } from './scene-kit'
import { beats, beatAt, comboEnd, ramp, stageEnd } from './stage-beats'

const { lerp, clamp, smoothstep } = THREE.MathUtils
const easeOutBack = (t) => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2
const at = Object.fromEntries(beats.map((beat) => [beat.id, beat.at]))
const focusStops = [4.5, 2.3, -.15, -1.95, -4]
const storey = .69

export async function prepareBurgerScene() {
  const source = await loadBurger()
  return (canvas, options) => createBurgerScene(source, canvas, options)
}

function createBurgerScene(source, canvas, { compact, onLost }) {
  const kit = createKit(canvas, { compact, reach: 6, wallZ: -2.6 })
  const { scene, camera, wall } = kit
  const { group, layers, extras, pattyMaterial } = createBurger(source, { stride: compact ? 2 : 1, storeys: 3 })
  const spin = new THREE.Group(), stage = new THREE.Group()
  group.position.y = -1.45
  spin.add(group)
  stage.add(spin)
  scene.add(stage)
  const grill = createGrill(compact)
  scene.add(grill.group)
  const { seeds, flights } = createSeeds(compact ? 36 : 80)
  scene.add(seeds)
  const raw = new THREE.Color(1.45, .78, .8), cooked = new THREE.Color(.84, .8, .78)
  const pattyIndex = layers.findIndex((layer) => layer.chapter === 'patty')
  const dummy = new THREE.Object3D(), spot = new THREE.Vector3()
  scene.updateMatrixWorld(true)
  const heel = new THREE.Box3().setFromObject(layers[0].object).min.y
  const fries = createFries(compact)
  fries.group.visible = false
  const cola = createCola(compact)
  cola.group.visible = false
  scene.add(fries.group, cola.group)
  let landing = null
  const state = { target: 0, progress: 0, pointerX: 0, pointerY: 0, lookX: 0, lookY: 0, turn: 0, turnSpeed: 0, dragging: false, hop: 1, intro: isLoading() ? 1 : 0, time: 0, extra: 0, stack: 0 }
  let aspect = 1

  kit.onFrame((delta) => {
    const damp = (rate) => 1 - Math.exp(-rate * delta)
    state.time += delta
    state.intro = Math.min(state.intro + delta / 1.7, 1)
    state.hop = Math.min(state.hop + delta / .75, 1)
    state.progress = lerp(state.progress, state.target, damp(9))
    state.lookX = lerp(state.lookX, state.pointerX, damp(4))
    state.lookY = lerp(state.lookY, state.pointerY, damp(4))
    if (!state.dragging) state.turnSpeed *= 1 - damp(2.2)
    state.turn += state.turnSpeed * delta

    const p = state.progress, portrait = aspect < .9
    const chapter = beats[beatAt(p)].id
    const open = smoothstep(p, .025, .1) * (1 - smoothstep(p, at.count - .045, at.count + .035))
    const grilling = smoothstep(p, at.grill - .025, at.grill + .02) * (1 - smoothstep(p, at.count - .05, at.count + .005))
    const counting = smoothstep(p, at.count - .02, at.count + .05)
    // The combo is a double, so the burger becomes one before it lands.
    const double = landing ? smoothstep(p, at.combo - .01, at.combo + .03) : 0
    state.stack = lerp(state.stack, lerp(state.extra * counting, 1, double), damp(6))
    const land = landing ? smoothstep(p, at.combo, landing.at) : 0

    const travel = clamp((p - at.bun - .01) / (at.grill - at.bun), 0, 1) * 4
    const index = Math.min(Math.floor(travel), 3)
    const focus = lerp(focusStops[index], focusStops[index + 1], smoothstep(travel - index, .55, 1))
    const flip = smoothstep(p, .53, .59)
    const lift = 3.4 * (1 - smoothstep(p, at.grill, at.grill + .04)) + Math.sin(flip * Math.PI) * 1.9 - .02

    // Layers slide apart like a shuffled deck, then snap back before the fall.
    const fan = smoothstep(p, at.make + .005, at.make + .045) * (1 - smoothstep(p, at.combo - .035, at.combo))

    layers.forEach((layer, i) => {
      const drop = clamp(state.intro * 2.1 - i * .15, 0, 1)
      const fall = (1 - easeOutBack(drop)) * 6.5
      const hop = Math.sin(state.hop * Math.PI) * (.16 + i * .085)
      const isPatty = i === pattyIndex
      layer.lit = lerp(layer.lit ?? 0, layer.chapter === chapter ? 1 : 0, damp(5))
      const raised = i > pattyIndex + 1 ? state.stack * storey : 0
      const away = isPatty ? lift * grilling : grilling * (layer.apart > -4 ? 8 : -8)
      layer.object.position.y = lerp(layer.y + raised, layer.apart + 1.45, open) + fall + hop + away
      // Lettuce passes the patty on its way up, so it swings around it.
      layer.object.position.x = layer.chapter === 'greens' ? Math.sin(open * Math.PI) * 2.6 : 0
      layer.object.position.y += fan * (i - 3.5) * .4
      layer.object.position.x += fan * ((i % 2 ? 1 : -1) * .85 + state.lookX * (i - 3.5) * .16)
      layer.object.visible = drop > 0
      layer.pour?.(open)
      const way = i % 2 ? -1 : 1
      layer.object.rotation.y = open * way * (.5 + state.time * .12)
      layer.object.rotation.x = open * (1 - grilling) * way * -.05 + layer.lit * (1 - grilling) * .2 + (isPatty ? flip * Math.PI : 0)
      layer.object.rotation.z = open * (1 - grilling) * Math.sin(state.time * .7 + i) * .035
      layer.object.scale.setScalar(1 + layer.lit * .1)
    })
    extras.forEach((extra, i) => {
      const t = clamp(state.stack - i, 0, 1), base = layers[pattyIndex]
      extra.visible = t > .01
      extra.position.set((1 - t) * (i % 2 ? -7 : 7), base.y + storey * (i + 1) + Math.sin(state.hop * Math.PI) * (.45 + i * .1) + fan * (.1 + i * .2), 0)
      extra.position.x += fan * (i % 2 ? .85 : -.85)
      extra.rotation.y = i * 1.3 + (1 - t) * 2
    })
    pattyMaterial.color.copy(cooked).lerp(raw, smoothstep(p, at.grill - .04, at.grill) * (1 - smoothstep(p, .46, .63)))

    const chapterIndex = beatAt(p)
    const aside = chapterIndex >= 1 && chapterIndex <= 4 ? (chapterIndex % 2 ? 1 : -1) : chapter === 'count' ? 1 : 0
    const shift = portrait ? 0 : aside * Math.min(aspect * 1.15, 2.05)
    stage.position.x = lerp(stage.position.x, shift, damp(3.6))
    const rest = lerp(portrait ? .05 : -.76, portrait ? -.35 : -.1, counting) - state.stack * .3
    stage.position.y = lerp(rest, -focus + (portrait ? .9 * (1 - grilling) : 0), open)
    const facing = state.turn + state.time * .16 * (1 - open) + state.lookX * .32 + p * 5
    spin.rotation.y = facing
    const tilt = lerp(lerp(.05, .13, open), .42, grilling) + state.lookY * .1
    stage.rotation.x = tilt
    stage.rotation.z = -state.lookX * .03
    stage.scale.setScalar(1)

    grill.show(grilling > .01)
    if (grilling > .01) {
      grill.group.position.set(stage.position.x, -.42 - (1 - grilling) * 6, 0)
      grill.group.rotation.x = tilt
      grill.update(state.time, grilling)
    }
    wall.material.opacity = .3 * Math.max(open, counting) * (1 - grilling) * (1 - (landing ? .8 * land : smoothstep(p, at.combo, stageEnd - .01)))

    const far = portrait ? Math.max(11.8 / Math.max(aspect, .42) * .7, 14.5) : 12.2
    const inside = portrait ? 15.5 : 10.6
    const counted = portrait ? 17.5 : 12
    camera.position.set(state.lookX * .35, lerp(1.1, .6, open) - state.lookY * .25, lerp(lerp(far, counted, counting), inside, open) + state.stack * (portrait ? 1.4 : 1.1))
    camera.lookAt(0, 0, 0)

    if (p > at.roll - .03) {
      const half = camera.position.z * Math.tan(THREE.MathUtils.degToRad(14)) * aspect
      const small = portrait ? .52 : .72, out = half + 2.7 * small
      const home = portrait ? 0 : Math.min(aspect * 1.15, 2.05), rested = rest + (portrait ? .75 : .15)
      if (p < at.roll + .012) {
        // Out to the right, off the counting scene.
        const t = smoothstep(p, at.roll - .03, at.roll + .012)
        stage.position.set(lerp(shift, half + 3, t * t), rest, 0)
        stage.rotation.z -= t * 1.2
      } else if (p < at.make - .03) {
        // In from the left: two somersaults and three bounces. The word opens up behind it.
        const t = ramp(p, at.roll + .012, at.make - .03)
        stage.scale.setScalar(small)
        stage.position.set(lerp(-out, out, t), -.55 + Math.abs(Math.sin(t * Math.PI * 3)) * (portrait ? .9 : 1.25), 0)
        stage.rotation.z = -t * Math.PI * 4
      } else if (p < at.combo) {
        const t = smoothstep(p, at.make - .03, at.make + .015)
        // The open burger is tall, so it steps back to fit, more so with extra patties.
        stage.scale.setScalar(1 - fan * ((portrait ? .34 : .2) + state.stack * .05))
        stage.position.set(home, lerp(8.5, rested, t) + fan * (portrait ? .75 : .05), 0)
        stage.rotation.z += (1 - t) * .7
      } else {
        // One calm arc: down beside the fries, or to the middle when there is no combo this week.
        const t = landing ? land : smoothstep(p, at.combo, stageEnd)
        const squash = Math.sin(ramp(t, .93, 1) * Math.PI) * .07
        if (!landing) {
          stage.scale.setScalar(lerp(1, .92, t))
          stage.position.set(lerp(home, 0, t), rested + Math.sin(t * Math.PI) * .8, 0)
        } else {
          camera.updateMatrixWorld()
          // Screen place to scene place, on the plane where everything stands.
          const find = (x) => {
            spot.set(x * 2 - 1, 1 - landing.floor * 2, .5).unproject(camera).sub(camera.position)
            return spot.multiplyScalar(-camera.position.z / spot.z).add(camera.position)
          }
          const size = landing.unit * 2 * half / aspect, h = (p - landing.at) / (comboEnd - .03 - landing.at)
          // All three hop when the combo is complete.
          const cheer = Math.sin(ramp(h, .94, 1) * Math.PI) * .35
          fries.group.position.copy(find(landing.fries))
          fries.group.position.y += cheer * size
          fries.group.scale.setScalar(size)
          fries.group.rotation.set(tilt, -.12 + state.lookX * .3, 0)
          fries.update(h, state.time)
          cola.group.position.copy(find(landing.cola))
          cola.group.position.y += cheer * size
          cola.group.scale.setScalar(size)
          // The lettering always looks at the guest.
          cola.group.rotation.set(tilt, Math.atan2(camera.position.x - cola.group.position.x, camera.position.z) + state.lookX * .3, 0)
          cola.update(h, state.time)
          find(landing.burger)
          stage.scale.setScalar(lerp(1, size, t))
          stage.scale.y *= 1 - squash
          stage.position.set(lerp(home, spot.x, t), lerp(rested, spot.y - heel * size * (1 - squash) + cheer * size, t) + Math.sin(t * Math.PI) * .8, 0)
        }
      }
      const edge = p < at.roll + .012 ? 0 : p < at.make - .03 ? clamp((stage.position.x / half + 1) / 2, 0, 1) : 1
      canvas.parentElement?.style.setProperty('--roll', edge.toFixed(4))
    }

    if (!landing || p < at.combo) fries.group.visible = cola.group.visible = false
    const scatter = Math.max(open * (1 - grilling), fan * .8)
    seeds.visible = scatter > .01
    if (seeds.visible) {
      flights.forEach((f, i) => {
        dummy.position.set(f.x * scatter, f.y * scatter + Math.sin(state.time * f.speed + f.spin) * .25 - focus * .3 * f.speed, f.z * scatter)
        dummy.rotation.set(state.time * f.speed + f.spin, f.spin * 2, state.time * f.speed * .7)
        dummy.scale.setScalar(f.size * scatter)
        dummy.updateMatrix()
        seeds.setMatrixAt(i, dummy.matrix)
      })
      seeds.instanceMatrix.needsUpdate = true
    }
  })

  const lost = (event) => { event.preventDefault(); onLost?.() }
  canvas.addEventListener('webglcontextlost', lost)
  return {
    setProgress(value) { state.target = value },
    setLanding(value) { landing = value },
    setCount(value) { state.extra = value - 1 },
    setPointer(x, y) { state.pointerX = x; state.pointerY = y },
    startDrag() { state.dragging = true; state.turnSpeed = 0 },
    drag(pixels, seconds) { const angle = pixels * .009; state.turn += angle; state.turnSpeed = clamp(angle / Math.max(seconds, .008), -9, 9) },
    endDrag() { state.dragging = false },
    hop() { state.hop = 0 },
    resize(width, height) { aspect = kit.resize(width, height) || aspect },
    run: kit.run,
    tune: kit.tune,
    dispose() { canvas.removeEventListener('webglcontextlost', lost); kit.dispose() }
  }
}
