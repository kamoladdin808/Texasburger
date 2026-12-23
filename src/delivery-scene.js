// Delivery, a flight in one take. The burger is a flying saucer: it lifts off the restaurant roof,
// smashes through the word, skims a traffic jam, stops over a house and lowers the order on a beam.
// Then the camera climbs and the whole city turns out to be full of beams.
import * as THREE from 'three'
import { gloss } from './device'
import { createBurger, createSeeds, loadBurger } from './burger-model'
import { createCity, createHouse, createLights, createRestaurant, createSky, glow, halo, homeZ, matte, noise } from './delivery-city'
import { wordTexture } from './fries'
import { createKit } from './scene-kit'
import { deliveryBeats as at, ramp } from './story-beats'

const { lerp, clamp, smoothstep, smootherstep, degToRad } = THREE.MathUtils
const TAU = Math.PI * 2
const porch = homeZ + .6, hoverY = 7.2, wordZ = -58, wordY = 17
const shade = (hex) => new THREE.Color(hex)
// The camera follows the ship: [at, lens, distance, pitch, yaw, height over the ship, shiftX, shiftY].
const shots = {
  wide: [[0, 34, 34, 3, -5, 3, 0, 0], [.09, 35, 31, 3, -2, 2, 0, 0], [.19, 44, 21, 9, 0, .6, 0, 0], [.27, 50, 17, 13, 7, 0, 0, 0], [.37, 52, 16, 8, -9, .8, 0, 0], [.46, 44, 20, 9, 5, 0, .06, 0], [at.hover, 30, 28, 3, -7, -1.5, .2, 0], [at.drop, 29, 29, 3, -10, -1.6, .21, 0], [at.order - .06, 29, 28, 5, 6, -1.7, .21, 0], [.93, 40, 44, 11, 12, 1, .17, .06], [1, 44, 54, 13, 17, 3, .16, .08]],
  tall: [[0, 36, 44, 3, 0, 4, 0, -.02], [.09, 37, 40, 3, 0, 3.4, 0, -.02], [.19, 46, 30, 10, 0, 1, 0, -.05], [.27, 52, 25, 13, 6, 0, 0, -.06], [.37, 54, 24, 8, -8, .8, 0, -.06], [.46, 46, 29, 9, 4, 0, 0, -.09], [at.hover, 30, 41, 3, -5, -1.6, 0, -.12], [at.drop, 30, 41, 3, -8, -1.6, 0, -.13], [at.order - .06, 30, 43, 5, 5, -1.6, 0, -.18], [.93, 42, 54, 11, 9, 0, 0, -.18], [1, 46, 62, 13, 13, 1, 0, -.16]]
}
// A smooth curve through the shots, so the camera never stops between them.
function shotAt(list, p, out) {
  let i = 0
  while (i < list.length - 2 && p > list[i + 1][0]) i++
  const a = list[i], b = list[i + 1], before = list[i - 1], after = list[i + 2], span = b[0] - a[0], t = clamp((p - a[0]) / span, 0, 1)
  const t2 = t * t, t3 = t2 * t
  for (let k = 1; k < 8; k++) {
    const ma = before ? (b[k] - before[k]) / (b[0] - before[0]) * span : 0, mb = after ? (after[k] - a[k]) / (after[0] - a[0]) * span : 0
    out[k] = (2 * t3 - 3 * t2 + 1) * a[k] + (t3 - 2 * t2 + t) * ma + (3 * t2 - 2 * t3) * b[k] + (t3 - t2) * mb
  }
  return out
}
// Where the ship is at any moment of the scroll.
function flightAt(p, small, out) {
  const go = smootherstep(p, .07, at.hover - .01), way = Math.sin(go * Math.PI)
  const up = smoothstep(p, 0, .11), height = lerp(lerp(6.3, 13.5, up), hoverY, smoothstep(p, .44, at.hover))
  out.set(Math.sin(go * TAU * 1.5) * way * (small ? 2.6 : 4.4), height - 5.2 * smoothstep(p, .21, .29) * (1 - smoothstep(p, .33, .42)), lerp(-4.6, porch, go))
  return out
}

export async function prepareDeliveryScene() {
  const source = await loadBurger()
  return (canvas, options) => createDeliveryScene(source, canvas, options)
}

// Burger on an enamel plate with a ring of bulbs, a lamp underneath and an antenna on a pick.
function createSaucer(source, compact, map) {
  const craft = new THREE.Group()
  const { group, layers, pattyMaterial } = createBurger(source, { stride: compact ? 3 : 2, plain: compact })
  pattyMaterial.color.setRGB(.84, .8, .78)
  craft.add(group)
  const profile = [[.2, -.42], [1.15, -.36], [1.5, -.14], [2.4, .16], [3.1, .36], [3.24, .46], [3.2, .55], [3.02, .56], [2.2, .44], [1.4, .3], [.2, .3]].map(([x, y]) => new THREE.Vector2(x, y))
  const plate = new THREE.Mesh(new THREE.LatheGeometry(profile, 72), new THREE.MeshPhysicalMaterial(gloss({ color: '#d3200f', roughness: .28, clearcoat: .8, clearcoatRoughness: .15, side: THREE.DoubleSide })))
  plate.castShadow = plate.receiveShadow = true
  const rim = new THREE.Mesh(new THREE.TorusGeometry(3.2, .075, 10, 80), new THREE.MeshPhysicalMaterial(gloss({ color: '#fff0d8', roughness: .3, clearcoat: .6 })))
  rim.rotation.x = Math.PI / 2
  rim.position.y = .5
  const lamp = new THREE.Mesh(new THREE.CylinderGeometry(1, .86, .1, 40), glow('#ffd66b'))
  lamp.position.y = -.44
  const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(.125, 14, 10), glow('#fff'), 20)
  const dummy = new THREE.Object3D()
  for (let i = 0; i < bulbs.count; i++) {
    const angle = i / bulbs.count * TAU
    dummy.position.set(Math.cos(angle) * 2.78, .22, Math.sin(angle) * 2.78)
    dummy.updateMatrix()
    bulbs.setMatrixAt(i, dummy.matrix)
    bulbs.setColorAt(i, shade('#ffd66b'))
  }
  const pick = new THREE.Mesh(new THREE.CylinderGeometry(.035, .035, 1.5, 8), matte('#e8c48a'))
  pick.position.y = 3.15
  const tip = new THREE.Mesh(new THREE.SphereGeometry(.17, 18, 14), glow('#ff3b22'))
  tip.position.y = 3.95
  const shine = createLights([...Array.from({ length: 20 }, (_, i) => [Math.cos(i / 20 * TAU) * 2.8, .2, Math.sin(i / 20 * TAU) * 2.8, '#8a4a10']), [0, 3.95, 0, '#ff3018']], 1.5, map)
  craft.add(plate, rim, lamp, bulbs, pick, tip, shine)
  return { craft, layers, bulbs, tip }
}

function createBeam() {
  const geometry = new THREE.CylinderGeometry(.42, 1, 1, 48, 1, true)
  geometry.translate(0, -.5, 0)
  const material = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    uniforms: { power: { value: 0 }, time: { value: 0 } },
    vertexShader: 'varying vec2 u; varying float edge; void main(){ u = uv; vec4 p = modelViewMatrix * vec4(position, 1.); vec3 n = normalize(normalMatrix * normal); edge = abs(dot(n, normalize(-p.xyz))); gl_Position = projectionMatrix * p; }',
    fragmentShader: 'uniform float power, time; varying vec2 u; varying float edge; void main(){ float rings = .82 + .18 * sin((u.y * 9. + time * 1.6) * 6.2832); float a = pow(edge, 1.2) * mix(.42, .95, u.y) * rings * power; gl_FragColor = vec4(vec3(1., .78, .34) * a, a); }'
  })
  return { mesh: new THREE.Mesh(geometry, material), material }
}

// Dozens of far-off colleagues: a simple burger, a plate and a beam each, drawn together.
function createFleet(count) {
  const group = new THREE.Group(), beam = createBeam()
  const add = (geometry, material, lift) => {
    const mesh = new THREE.InstancedMesh(geometry, material, count)
    mesh.frustumCulled = false
    mesh.userData.lift = lift
    group.add(mesh)
    return mesh
  }
  const bun = new THREE.SphereGeometry(1.7, 24, 12, 0, TAU, 0, Math.PI / 2)
  bun.scale(1, .75, 1)
  const parts = [
    add(bun, matte('#d98a3c', { roughness: .5 }), 1.75), add(new THREE.CylinderGeometry(1.75, 1.75, .5, 24), matte('#5b2f1c'), 1.2),
    add(new THREE.CylinderGeometry(1.95, 1.9, .16, 4), matte('#ffb01c'), 1.55), add(new THREE.CylinderGeometry(2, 1.9, .2, 14), matte('#58a03a', { flatShading: true }), .85),
    add(new THREE.CylinderGeometry(3.2, 1.4, .75, 32), matte('#d3200f', { roughness: .35 }), .15), add(new THREE.CylinderGeometry(1, .9, .1, 20), glow('#ffd66b'), -.3)
  ]
  beam.material.vertexShader = beam.material.vertexShader.replaceAll('modelViewMatrix *', 'modelViewMatrix * instanceMatrix *').replace('normalMatrix * normal', 'normalMatrix * vec3(normal.x, 0., normal.z)')
  const beams = add(beam.mesh.geometry, beam.material, -.3)
  const ships = Array.from({ length: count }, (_, i) => ({
    x: ((i * .618) % 1 - .5) * (50 + i / count * 120), z: homeZ - 20 - i * (100 / count), y: 13 + noise(i, 5.5) * 7, late: noise(i, 2.6)
  }))
  const dummy = new THREE.Object3D()
  return { group, update(power, time) {
    group.visible = power > 0
    if (!group.visible) return
    ships.forEach((ship, i) => {
      const t = smoothstep(power, ship.late * .55, ship.late * .55 + .45), y = ship.y + (1 - t) * 40 + Math.sin(time * 1.2 + i) * .4
      for (const mesh of parts) {
        dummy.position.set(ship.x, y + mesh.userData.lift, ship.z); dummy.rotation.set(0, time * .5 + i, 0); dummy.scale.setScalar(t > 0 ? 1 : .0001); dummy.updateMatrix()
        mesh.setMatrixAt(i, dummy.matrix)
      }
      const open = smoothstep(t, .8, 1)
      dummy.position.set(ship.x, y - .3, ship.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(3 * open + .001, y * open + .001, 3 * open + .001); dummy.updateMatrix()
      beams.setMatrixAt(i, dummy.matrix)
    })
    for (const mesh of group.children) mesh.instanceMatrix.needsUpdate = true
    beam.material.uniforms.power.value = 1.5
    beam.material.uniforms.time.value = time
  } }
}

// The word as a row of solid letters standing over the avenue. The ship knocks them apart.
function createWord() {
  const group = new THREE.Group(), depth = 10, front = shade('#ffc400'), edge = shade('#b34a06'), tone = new THREE.Color()
  const letters = []
  let wanted = ''
  const clear = () => {
    for (const { mesh } of letters) { mesh.geometry.dispose(); mesh.material.map.dispose(); mesh.material.dispose(); mesh.dispose(); group.remove(mesh) }
    letters.length = 0
  }
  const build = (word) => {
    clear()
    const font = '700 200px Oswald, sans-serif', ruler = document.createElement('canvas').getContext('2d')
    ruler.font = font
    const glyphs = [...word.toUpperCase()], widths = glyphs.map((glyph) => ruler.measureText(glyph).width + 14), total = widths.reduce((sum, width) => sum + width, 0)
    let x = -total / 2
    glyphs.forEach((glyph, i) => {
      const canvas = document.createElement('canvas')
      canvas.width = Math.ceil(widths[i]) + 24; canvas.height = 250
      const pen = canvas.getContext('2d')
      pen.font = font; pen.textAlign = 'center'; pen.textBaseline = 'alphabetic'; pen.lineWidth = 11; pen.fillStyle = pen.strokeStyle = '#fff'
      pen.strokeText(glyph, canvas.width / 2, 205); pen.fillText(glyph, canvas.width / 2, 205)
      const map = new THREE.CanvasTexture(canvas)
      map.anisotropy = 4
      const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(canvas.width / total, 250 / total), glow('#fff', { map, alphaTest: .5, side: THREE.DoubleSide, fog: false }), depth)
      const slice = new THREE.Matrix4()
      for (let k = 0; k < depth; k++) {
        mesh.setMatrixAt(k, slice.makeTranslation(0, 0, -k * .0042))
        mesh.setColorAt(k, k ? tone.copy(edge).multiplyScalar(1 - k * .05) : front)
      }
      mesh.frustumCulled = false
      group.add(mesh)
      letters.push({ mesh, x: (x + widths[i] / 2) / total, way: noise(i, 6.7) - .5, spin: noise(i, 4.3) - .5 })
      x += widths[i]
    })
  }
  return { group, set(word) {
    if (word === wanted) return
    wanted = word
    build(word)
    document.fonts?.load('700 200px Oswald', word.toUpperCase()).then(() => { if (wanted === word) build(word) }).catch(() => {})
  }, update(hit, shipX, time) {
    group.visible = hit < 1
    letters.forEach(({ mesh, x, way, spin }, i) => {
      const side = Math.sign(x - shipX || 1), near = 1 / (1 + Math.abs(x - shipX) * 5), force = hit * (1.1 + near * 1.6)
      mesh.position.set(x + side * force * .42 + way * force * .2, Math.sin(time * 1.4 + i * .8) * .005 + force * .22 * (.4 + near) - force * force * .3, force * .3 * near)
      mesh.rotation.set(force * spin * 5, side * force * 1.6, force * way * 6)
    })
  }, clear }
}

function createOrder() {
  const order = new THREE.Group(), red = new THREE.MeshPhysicalMaterial(gloss({ color: '#d3200f', roughness: .5, clearcoat: .15 }))
  const bag = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.75, 1.05), red)
  bag.position.y = .875
  const fold = new THREE.Mesh(new THREE.BoxGeometry(1.72, .34, 1.07), matte('#fff0d8', { roughness: .6 }))
  fold.position.y = 1.62
  const word = new THREE.Mesh(new THREE.PlaneGeometry(1.4, .525), new THREE.MeshStandardMaterial({ map: wordTexture(), transparent: true, roughness: .6 }))
  word.position.set(0, .82, .535)
  const handle = new THREE.Mesh(new THREE.TorusGeometry(.32, .045, 8, 24, Math.PI), matte('#fff0d8'))
  handle.position.y = 1.78
  for (const part of [bag, fold, handle]) part.castShadow = true
  order.add(bag, fold, word, handle)
  return order
}

function createDeliveryScene(source, canvas, { compact, onLost }) {
  const kit = createKit(canvas, { compact, reach: 8, wallZ: -60 })
  const { scene, camera, wall, key, rim, fill } = kit
  wall.visible = false
  camera.far = 900
  key.intensity = 1.9
  const sun = key.position.clone()
  scene.add(key.target)
  rim.color.set('#ff7a36'); rim.intensity = 3.4
  fill.color.set('#6fb8d8'); fill.intensity = .9
  scene.fog = new THREE.Fog('#10303d', 40, 190)

  const map = halo()
  const { sky, moon } = createSky(map)
  const city = createCity(compact, map), restaurant = createRestaurant(map), { house, door, panes } = createHouse()
  house.position.z = homeZ
  const word = createWord(), fleet = createFleet(compact ? 14 : 30)
  scene.add(sky, city, restaurant.group, house, word.group, fleet.group)

  const { craft, layers, bulbs, tip } = createSaucer(source, compact, map)
  const spin = new THREE.Group(), ship = new THREE.Group()
  spin.add(craft)
  ship.add(spin)
  const beam = createBeam(), order = createOrder(), { seeds, flights } = createSeeds(compact ? 40 : 90)
  const pool = new THREE.PointLight('#ffc35a', 0, 26, 1.5)
  scene.add(ship, beam.mesh, order, seeds, pool)

  const dummy = new THREE.Object3D(), warm = shade('#ffcf5a'), hot = shade('#fff6d8'), dim = shade('#8a3a12'), tint = new THREE.Color()
  const place = new THREE.Vector3(), ahead = new THREE.Vector3(), focus = new THREE.Vector3(), shot = []
  const state = { target: 0, progress: 0, pointerX: 0, pointerY: 0, lookX: 0, lookY: 0, turn: 0, turnSpeed: 0, dragging: false, hop: 1, time: 0, rush: 0, bank: 0 }
  let aspect = 1, before = null
  kit.onFrame((delta) => {
    const damp = (rate) => 1 - Math.exp(-rate * delta)
    state.time += delta
    state.hop = Math.min(state.hop + delta / .8, 1)
    state.progress = lerp(state.progress, state.target, damp(6))
    state.lookX = lerp(state.lookX, state.pointerX, damp(4))
    state.lookY = lerp(state.lookY, state.pointerY, damp(4))
    if (!state.dragging) state.turnSpeed *= 1 - damp(2.2)
    state.turn += state.turnSpeed * delta
    const p = state.progress, time = state.time, small = aspect < .9, hop = Math.sin(state.hop * Math.PI)

    flightAt(p, small, place)
    flightAt(Math.min(p + .012, 1), small, ahead)
    // How fast the scroll carries it: drives the lean, the trail and the tremble of the camera.
    state.rush = lerp(state.rush, clamp(Math.abs(place.z - (before ?? place.z)) / Math.max(delta, .004) / 55, 0, 1), damp(5))
    before = place.z
    const cruise = smoothstep(p, .1, .17) * (1 - smoothstep(p, at.hover - .08, at.hover - .02))
    state.bank = lerp(state.bank, clamp((ahead.x - place.x) * -.42, -.5, .5) * cruise, damp(7))
    ship.position.set(place.x + Math.sin(time * .9) * .14, place.y + Math.sin(time * 1.6) * .16 + hop * 1.1, place.z)
    ship.rotation.set(.08 - cruise * (.16 + state.rush * .14) + state.lookY * .08, 0, state.bank - state.lookX * .06 + Math.sin(time * 1.1) * .025)
    spin.rotation.y = state.turn + time * .45 + p * 7 + (1 - (1 - state.hop) ** 3) * TAU
    layers.forEach((layer, i) => { layer.object.position.y = layer.y + hop * i * .11 })
    for (let i = 0; i < bulbs.count; i++) {
      const wave = (Math.sin((i / bulbs.count * 3 - time * 1.5) * TAU) + 1) / 2
      bulbs.setColorAt(i, tint.copy(dim).lerp(wave > .5 ? hot : warm, wave))
    }
    bulbs.instanceColor.needsUpdate = true
    tip.scale.setScalar(.8 + .45 * (Math.sin(time * 5) > 0 ? 1 : 0))
    restaurant.sign.material.color.setScalar(Math.sin(time * 31) * Math.sin(time * 2.3) > .93 ? .55 : 1)
    moon.rotation.y = time * .02

    // The word fills the screen at the start and breaks as the ship goes through.
    const span = small ? 23 : clamp(aspect * 33, 34, 62)
    word.group.position.set(0, small ? wordY + 3.2 : wordY, wordZ)
    word.group.scale.setScalar(span)
    word.update(ramp(ship.position.z, wordZ + 5, wordZ - 34), ship.position.x / span, time)

    const shine = smoothstep(p, at.hover, at.hover + .08), down = smoothstep(p, at.drop - .02, at.order - .09), landed = ramp(p, at.order - .1, at.order - .05)
    const length = ship.position.y - .4, power = shine * (1 + .25 * smoothstep(p, at.order, at.order + .08))
    beam.mesh.visible = power > .01
    beam.mesh.position.set(ship.position.x, length, ship.position.z)
    beam.mesh.scale.set(2.35 * shine, length * shine, 2.35 * shine)
    beam.material.uniforms.power.value = power * (.94 + Math.sin(time * 23) * .04)
    beam.material.uniforms.time.value = time
    pool.position.set(ship.position.x, lerp(ship.position.y - 1.6, 2.4, shine), ship.position.z + shine * .8)
    pool.intensity = 60 * (1 - shine) + power * 50
    order.visible = down > .001
    const touch = Math.sin(landed * Math.PI) * .12, grow = lerp(.35, 1, ramp(down, 0, .2))
    order.position.set(lerp(ship.position.x, 0, down), lerp(ship.position.y - 1.6, .16, down), porch)
    order.rotation.set(0, lerp(-3.4, .16, down), Math.sin(time * 1.8) * .1 * (1 - down))
    order.scale.set((1 + touch) * grow, (1 - touch) * grow, (1 + touch) * grow)
    door.rotation.y = -smoothstep(p, at.order - .08, at.order) * 1.9
    panes.color.set('#ffc264').multiplyScalar(lerp(.35, 1.1, smoothstep(p, at.drop, at.drop + .06)))
    fleet.update(ramp(p, at.order - .02, .97), time)

    // Sesame: a wake behind the ship in flight, then a slow swirl inside the beam.
    const wake = cruise * (.35 + state.rush * .65)
    seeds.visible = wake > .02 || power > .01
    if (seeds.visible) {
      flights.forEach((f, i) => {
        const angle = f.spin + time * f.speed * .7
        if (wake > .02) {
          const life = (time * (.5 + state.rush) * f.speed + i * .618) % 1, reach = 1.4 + life * 2.6
          dummy.position.set(ship.position.x + Math.cos(f.spin) * reach, ship.position.y + .8 + Math.sin(f.spin) * reach * .7, ship.position.z + 1 + life * 17)
          dummy.scale.setScalar(Math.sin(life * Math.PI) * 1.25 * wake + .001)
        } else {
          const life = (time * .13 * f.speed + i * .618) % 1, reach = lerp(2, .8, life) * (.25 + (i * .37 % 1) * .7)
          dummy.position.set(ship.position.x + Math.cos(angle) * reach, .2 + life * (length - .4), porch + Math.sin(angle) * reach)
          dummy.scale.setScalar(Math.sin(life * Math.PI) * 1.3 * power + .001)
        }
        dummy.rotation.set(angle, f.spin, time * f.speed)
        dummy.updateMatrix()
        seeds.setMatrixAt(i, dummy.matrix)
      })
      seeds.instanceMatrix.needsUpdate = true
    }

    shotAt(small ? shots.tall : shots.wide, p, shot)
    // A short phone has less room above the order details.
    if (small) shot[7] -= clamp((aspect - .5) * 2, 0, .14) * smoothstep(p, at.drop + .1, at.order)
    focus.set(place.x * .55, place.y + shot[5], place.z)
    const pitch = degToRad(shot[3] - state.lookY * 2.5), yaw = degToRad(shot[4] + state.lookX * 4), tremble = state.rush * cruise * .05
    camera.fov = shot[1]
    camera.position.set(focus.x + Math.sin(yaw) * Math.cos(pitch) * shot[2] + Math.sin(time * 37) * tremble, focus.y + Math.sin(pitch) * shot[2] + Math.sin(time * 43) * tremble, focus.z + Math.cos(yaw) * Math.cos(pitch) * shot[2])
    camera.up.set(Math.sin(state.bank * .32), Math.cos(state.bank * .32), 0)
    camera.lookAt(focus)
    camera.setViewOffset(1000 * aspect, 1000, -shot[6] * 1000 * aspect, -shot[7] * 1000, 1000 * aspect, 1000)
    sky.position.copy(camera.position)
    key.position.copy(place).add(sun)
    key.target.position.copy(place)
    const climb = smoothstep(p, at.order, 1)
    scene.fog.near = (small ? 55 : 40) + climb * 30; scene.fog.far = (small ? 205 : 190) + climb * 50
  })

  const lost = (event) => { event.preventDefault(); onLost?.() }
  canvas.addEventListener('webglcontextlost', lost)
  return {
    setProgress(value) { state.target = value },
    setWord(value) { word.set(value); kit.prepare(word.group) },
    setPointer(x, y) { state.pointerX = x; state.pointerY = y },
    startDrag() { state.dragging = true; state.turnSpeed = 0 },
    drag(pixels, seconds) { const angle = pixels * .009; state.turn += angle; state.turnSpeed = clamp(angle / Math.max(seconds, .008), -9, 9) },
    endDrag() { state.dragging = false },
    tap() { state.hop = 0 },
    resize(width, height) { aspect = kit.resize(width, height) || aspect },
    run: kit.run,
    tune: kit.tune,
    dispose() { canvas.removeEventListener('webglcontextlost', lost); word.clear(); kit.dispose() }
  }
}
