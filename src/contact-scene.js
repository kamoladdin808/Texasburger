// The burger rings like a phone; loose sesame turns into sound, then a working clock, then a map pin.
import * as THREE from 'three'
import { createRig } from './camera-rig'
import { createBurger, createSeeds, loadBurger } from './burger-model'
import { createKit } from './scene-kit'
import { contactBeats as at, ramp, restaurantClock } from './story-beats'

const { lerp, clamp, smoothstep } = THREE.MathUtils
const TAU = Math.PI * 2
const stops = {
  wide: [[0, 17, 8, -12, 0, .23, .02], [.12, 16, 6, 0, 0, .23, .02], [at.hours + .05, 20, 0, 0, 0, -.25, 0], [at.find - .05, 20, 0, 0, 0, -.25, 0], [at.find + .1, 22, 5, 0, -.6, .23, .01], [1, 21, 9, 12, -.6, .23, 0]],
  tall: [[0, 27, 8, -12, 0, 0, -.16], [.12, 26, 6, 0, 0, 0, -.16], [at.hours + .05, 35, 0, 0, 0, 0, -.13], [at.find - .05, 35, 0, 0, 0, 0, -.13], [at.find + .1, 32, 5, 0, -.6, 0, -.14], [1, 31, 9, 12, -.6, 0, -.14]]
}

export async function prepareContactScene() {
  const source = await loadBurger()
  return (canvas, options) => createContactScene(source, canvas, options)
}

// Outline of a map pin: an arc and two straight sides meeting at the tip.
const head = { y: .75, r: 2.75 }, tip = -4.7
function pinPoint(u) {
  const d = head.y - tip, side = Math.sqrt(d * d - head.r ** 2), open = Math.acos(head.r / d)
  const arc = (TAU - open * 2) * head.r, total = arc + side * 2, along = u * total
  if (along < arc) {
    const angle = -Math.PI / 2 + open + along / head.r
    return [Math.cos(angle) * head.r, head.y + Math.sin(angle) * head.r, angle + Math.PI / 2]
  }
  const left = along - arc < side, t = left ? (along - arc) / side : (along - arc - side) / side
  const x = Math.sin(open) * head.r, y = head.y - Math.cos(open) * head.r
  return left ? [lerp(-x, 0, t), lerp(y, tip, t), Math.atan2(tip - y, x)] : [lerp(0, x, t), lerp(tip, y, t), Math.atan2(y - tip, x)]
}

function createContactScene(source, canvas, { compact, onLost }) {
  const kit = createKit(canvas, { compact, reach: 7, wallZ: -30 })
  const { scene, camera, wall, rim } = kit
  wall.visible = false
  rim.intensity = 3.4
  const place = createRig(camera, stops)
  const { group, layers, pattyMaterial } = createBurger(source, { stride: compact ? 2 : 1 })
  pattyMaterial.color.setRGB(.84, .8, .78)
  const spin = new THREE.Group(), body = new THREE.Group()
  group.position.y = -1.35
  spin.add(group)
  body.add(spin)
  scene.add(body)

  const total = compact ? 300 : 420
  const { seeds, flights } = createSeeds(total)
  scene.add(seeds)
  const grains = flights.map((f, i) => ({ ...f, x: f.x, y: f.y, z: 0, angle: f.spin, grow: 0, rate: 2.6 + (i * .618 % 1) * 4 }))
  const ripple = new THREE.Mesh(new THREE.RingGeometry(.94, 1, 72), new THREE.MeshBasicMaterial({ color: '#ff4a2e', transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }))
  const ripples = [0, 1, 2].map((i) => {
    const ring = i ? ripple.clone() : ripple
    ring.material = i ? ripple.material.clone() : ripple.material
    ring.rotation.x = -Math.PI / 2
    ring.position.y = tip
    scene.add(ring)
    return ring
  })

  // Where grain i belongs: [x, y, direction, size, depth].
  const sound = (i, time, force) => {
    const ring = i % 4, life = (time * .42 + ring / 4) % 1, angle = i / total * TAU * 4.03 + ring
    const reach = 2.5 + life * 4.6
    return [Math.cos(angle) * reach, Math.sin(angle) * reach, angle + Math.PI / 2, Math.sin(life * Math.PI) * (1.1 + force * 1.5), -.6]
  }
  const hand = (step, rows, from, gap, turn) => {
    const angle = Math.PI / 2 - turn * TAU, reach = from + Math.floor(step / rows) * gap, off = (step % rows - (rows - 1) / 2) * .15
    return [Math.cos(angle) * reach - Math.sin(angle) * off, Math.sin(angle) * reach + Math.cos(angle) * off, angle, 1.9, .9]
  }
  const clock = (i, now) => {
    if (i < 72) {
      const angle = Math.PI / 2 - Math.floor(i / 6) / 12 * TAU, reach = 3.2 + Math.floor(i % 6 / 2) * .24, off = (i % 2 - .5) * .16
      return [Math.cos(angle) * reach - Math.sin(angle) * off, Math.sin(angle) * reach + Math.cos(angle) * off, angle, 2, 0]
    }
    if (i < 120) {
      const tick = i - 72, angle = Math.PI / 2 - (tick + Math.floor(tick / 4) + 1) / 60 * TAU
      return [Math.cos(angle) * 3.6, Math.sin(angle) * 3.6, angle, 1.4, 0]
    }
    if (i < 141) return hand(i - 120, 3, 1.05, .19, (now.hours % 12 + now.minutes / 60) / 12)
    if (i < 163) return hand(i - 141, 2, 1.05, .19, (now.minutes + now.seconds / 60) / 60)
    if (i < 176) return hand(i - 163, 1, 1.05, .19, Math.floor(now.seconds) / 60)
    const angle = i * 2.39996, reach = 4.5 + (i * .618 % 1) * 3.2
    return [Math.cos(angle) * reach, Math.sin(angle) * reach, angle, 0, -2]
  }
  const pin = (i, time) => {
    const row = i % 3, [x, y, angle] = pinPoint((i / total + time * .012) % 1)
    const out = (row - 1) * .13
    return [x + Math.sin(angle) * out, y - Math.cos(angle) * out, angle, 1.7, (row - 1) * .14]
  }

  const cursor = new THREE.Vector3(), dummy = new THREE.Object3D()
  const state = { target: 0, progress: 0, pointerX: 9, pointerY: 9, lookX: 0, lookY: 0, turn: 0, turnSpeed: 0, dragging: false, hop: 1, ring: 0, burst: 0, time: 0, intro: 0 }
  let aspect = 1
  kit.onFrame((delta) => {
    const damp = (rate) => 1 - Math.exp(-rate * delta)
    state.time += delta
    state.intro = Math.min(state.intro + delta / 1.4, 1)
    state.hop = Math.min(state.hop + delta / .75, 1)
    state.burst *= 1 - damp(3)
    state.progress = lerp(state.progress, state.target, damp(7))
    const seen = Math.abs(state.pointerX) <= 1
    state.lookX = lerp(state.lookX, seen ? state.pointerX : 0, damp(4))
    state.lookY = lerp(state.lookY, seen ? state.pointerY : 0, damp(4))
    if (!state.dragging) state.turnSpeed *= 1 - damp(2.2)
    state.turn += state.turnSpeed * delta
    // Two short rings, then a pause, like a phone.
    state.ring = (state.ring + delta) % 3.4

    const p = state.progress, now = restaurantClock()
    const calling = 1 - smoothstep(p, at.hours - .06, at.hours), finding = smoothstep(p, at.find - .02, at.find + .1)
    const beat = p < at.hours - .02 ? 'call' : p < at.find ? 'hours' : 'find'
    const buzz = calling * (state.ring < .55 || (state.ring > .8 && state.ring < 1.35) ? 1 : 0)
    const drop = clamp((finding - .35) / .65, 0, 1), fall = drop < .7 ? 1 - (drop / .7) ** 2 : -Math.sin((drop - .7) / .3 * Math.PI) * .03
    const lift = finding * fall * 2.2 * (drop > 0 || finding > .35 ? 1 : finding / .35)

    const size = lerp(lerp(.47, 1, calling), .8, finding) * (.3 + .7 * (1 - (1 - state.intro) ** 3))
    body.scale.setScalar(lerp(body.scale.x, size, damp(9)))
    body.position.y = finding * head.y + lift + (1 - (1 - (1 - state.intro) ** 3)) * 7
    body.position.x = Math.sin(state.time * 70) * .05 * buzz
    body.rotation.z = Math.sin(state.time * 52) * .06 * buzz - state.lookX * .04
    body.rotation.x = .1 + state.lookY * .12
    spin.rotation.y = state.turn + state.time * .22
    const hop = Math.sin(state.hop * Math.PI)
    layers.forEach((layer, i) => { layer.object.position.y = layer.y + hop * (.2 + i * .13) + buzz * Math.abs(Math.sin(state.time * 46 + i)) * .03 * i })

    place(p, aspect, state.lookX, state.lookY)
    camera.updateMatrixWorld()
    if (seen) {
      cursor.set(state.pointerX, -state.pointerY, .5).unproject(camera).sub(camera.position)
      cursor.multiplyScalar(-camera.position.z / cursor.z).add(camera.position)
    }
    grains.forEach((grain, i) => {
      let [x, y, angle, grow, z] = beat === 'call' ? sound(i, state.time, buzz) : beat === 'hours' ? clock(i, now) : pin(i, state.time)
      if (beat === 'find') y += lift
      if (state.burst > .01) { x *= 1 + state.burst * (.4 + grain.speed * .6); y *= 1 + state.burst * (.4 + grain.speed * .6) }
      if (seen) {
        // The swarm parts around the cursor.
        const dx = x - cursor.x, dy = y - cursor.y, gap = Math.hypot(dx, dy)
        if (gap < 1.4) { const push = (1.4 - gap) * .8 / Math.max(gap, .05); x += dx * push; y += dy * push }
      }
      const pull = damp(grain.rate)
      grain.x = lerp(grain.x, x, pull); grain.y = lerp(grain.y, y, pull); grain.z = lerp(grain.z, z, pull)
      grain.grow = lerp(grain.grow, grow, damp(6))
      grain.angle += Math.atan2(Math.sin(angle - grain.angle), Math.cos(angle - grain.angle)) * pull
      dummy.position.set(grain.x, grain.y, grain.z)
      dummy.rotation.set(0, Math.PI / 2, 0)
      dummy.rotation.order = 'ZYX'
      dummy.rotation.z = grain.angle
      dummy.scale.setScalar(Math.max(grain.grow, .001))
      dummy.updateMatrix()
      seeds.setMatrixAt(i, dummy.matrix)
    })
    seeds.instanceMatrix.needsUpdate = true

    const landed = ramp(drop, .68, .8)
    ripples.forEach((ring, i) => {
      const life = (state.time * .4 + i / 3) % 1
      ring.visible = landed > 0
      ring.scale.setScalar(.3 + life * 5.5)
      ring.material.opacity = landed * (1 - life) * .9
    })
  })

  const lost = (event) => { event.preventDefault(); onLost?.() }
  canvas.addEventListener('webglcontextlost', lost)
  return {
    setProgress(value) { state.target = value },
    setPointer(x, y) { state.pointerX = x; state.pointerY = y },
    startDrag() { state.dragging = true; state.turnSpeed = 0 },
    drag(pixels, seconds) { const angle = pixels * .009; state.turn += angle; state.turnSpeed = clamp(angle / Math.max(seconds, .008), -9, 9) },
    endDrag() { state.dragging = false },
    tap() { state.hop = 0; state.burst = 1 },
    ring() { state.ring = 0 },
    resize(width, height) { aspect = kit.resize(width, height) || aspect },
    run: kit.run,
    tune: kit.tune,
    dispose() { canvas.removeEventListener('webglcontextlost', lost); kit.dispose() }
  }
}
