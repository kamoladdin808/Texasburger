// The night city under the delivery flight: an avenue stuck in traffic, clay houses, domes, minarets,
// the restaurant at one end and the customer's house at the other. Everything repeated is instanced.
import * as THREE from 'three'
import { gloss } from './device'

const { lerp } = THREE.MathUtils
const TAU = Math.PI * 2
export const noise = (i, k) => (Math.sin((i + 1) * k) * 43758.5453 % 1 + 1) % 1
export const matte = (color, extra) => new THREE.MeshStandardMaterial({ color, roughness: .9, ...extra })
export const glow = (color, extra) => new THREE.MeshBasicMaterial({ color, toneMapped: false, ...extra })
export const homeZ = -206

function paint(width, height, draw, repeat) {
  const canvas = document.createElement('canvas')
  canvas.width = width; canvas.height = height
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4
  if (repeat) { texture.wrapS = texture.wrapT = THREE.RepeatWrapping; texture.repeat.set(...repeat) }
  const run = () => { draw(canvas.getContext('2d'), width, height); texture.needsUpdate = true }
  run()
  return { texture, run }
}
export function lettering(text, width, height, colour, size) {
  const { texture, run } = paint(width, height, (pen) => {
    pen.clearRect(0, 0, width, height)
    pen.font = '700 ' + size + 'px Oswald, sans-serif'
    pen.textAlign = 'center'; pen.textBaseline = 'middle'
    pen.fillStyle = colour
    pen.fillText(text, width / 2, height * .54, width * .96)
  })
  document.fonts?.load('700 100px Oswald', text).then(run).catch(() => {})
  return texture
}
export const halo = () => paint(64, 64, (pen) => {
  const light = pen.createRadialGradient(32, 32, 0, 32, 32, 32)
  light.addColorStop(0, 'rgba(255,255,255,1)'); light.addColorStop(.18, 'rgba(255,255,255,.55)'); light.addColorStop(.5, 'rgba(255,255,255,.12)'); light.addColorStop(1, 'rgba(255,255,255,0)')
  pen.fillStyle = light
  pen.fillRect(0, 0, 64, 64)
}).texture

// Glazed tile: stars and diamonds in turquoise, cobalt and white, like the towers of Khorezm.
const tilework = (repeat) => paint(128, 128, (pen) => {
  pen.fillStyle = '#11878c'; pen.fillRect(0, 0, 128, 128)
  const diamond = (x, y, r, colour) => { pen.fillStyle = colour; pen.beginPath(); pen.moveTo(x, y - r); pen.lineTo(x + r, y); pen.lineTo(x, y + r); pen.lineTo(x - r, y); pen.fill() }
  for (const [x, y] of [[0, 0], [128, 0], [0, 128], [128, 128], [64, 64]]) { diamond(x, y, 56, '#17324f'); diamond(x, y, 42, '#35b8b2'); diamond(x, y, 25, '#f3ead2'); diamond(x, y, 13, '#17324f') }
}, repeat).texture
const brickwork = (repeat) => paint(64, 64, (pen) => {
  pen.fillStyle = '#a8744a'; pen.fillRect(0, 0, 64, 64)
  for (let y = 0; y < 8; y++) for (let x = 0; x < 5; x++) { pen.fillStyle = ['#b9835a', '#9c6840', '#c08b60', '#a8744a'][(x * 3 + y * 5) % 4]; pen.fillRect(x * 16 - (y % 2) * 8 + 1, y * 8 + 1, 14, 6) }
}, repeat).texture

export function createLights(points, size, map) {
  const geometry = new THREE.BufferGeometry(), tone = new THREE.Color()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points.flatMap((point) => point.slice(0, 3)), 3))
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(points.flatMap((point) => tone.set(point[3]).toArray()), 3))
  const lights = new THREE.Points(geometry, new THREE.PointsMaterial({ size, map, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false }))
  lights.frustumCulled = false
  return lights
}

export function createCity(compact, map) {
  const city = new THREE.Group(), dummy = new THREE.Object3D(), tone = new THREE.Color(), box = new THREE.BoxGeometry(1, 1, 1)
  // Each entry is [x, y, z, width, height, depth, turn, colour].
  const add = (geometry, material, items) => {
    const mesh = new THREE.InstancedMesh(geometry, material, items.length)
    items.forEach(([x, y, z, sx, sy, sz, turn = 0, colour], i) => {
      dummy.position.set(x, y, z); dummy.rotation.set(0, turn, 0); dummy.scale.set(sx, sy, sz); dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
      if (colour) mesh.setColorAt(i, tone.set(colour))
    })
    mesh.frustumCulled = false
    city.add(mesh)
    return mesh
  }

  const walls = [], roofs = [], panes = [], windowGlow = [], reach = compact ? 5 : 9
  const clay = ['#6d4836', '#7d5540', '#8f6349', '#5f4235', '#9a6c50']
  let n = 0
  for (let z = 6; z > -330; z -= 8.6) for (let k = 0; k < reach; k++) for (const side of [-1, 1]) {
    const i = n++
    if (noise(i, 8.8) < .1) continue
    const width = 5 + noise(i, 2.1) * 2.6, depth = 4.6 + noise(i, 3.7) * 2, height = 2.6 + noise(i, 5.3) ** 2 * 5.4
    let x = side * (13.4 + k * 8.6 + noise(i, 9.4) * 1.6)
    // Past the customer's house the avenue ends and the roofs close up.
    if (z < homeZ - 14) x -= side * 9
    const at = z + noise(i, 6.6) * 2
    walls.push([x, height / 2, at, width, height, depth, 0, clay[i % 5]])
    roofs.push([x, height + .1, at, width + .3, .2, depth + .3])
    for (let w = 0; w < 4; w++) if (noise(i * 5 + w, 3.1) > .45) {
      const y = w < 2 ? 1.5 : 4.2, off = (w % 2 ? 1 : -1) * width * .24, warm = noise(i + w, 4.4) > .3 ? '#ffb040' : '#ffe2a6'
      if (y + 1 > height) continue
      panes.push([x + off, y, at + depth / 2 + .04, .85, 1.15, 1, 0, warm])
      if (k < 3) windowGlow.push([x + off, y, at + depth / 2 + .3, '#8a4a12'])
      if (k === 0) panes.push([x - side * (width / 2 + .04), y, at + (w % 2 ? 1 : -1) * depth * .24, .85, 1.15, 1, -side * Math.PI / 2, warm])
    }
  }
  add(box, matte('#fff'), walls)
  add(box, matte('#4a2f24'), roofs)
  add(new THREE.PlaneGeometry(1, 1), glow('#fff', { fog: true }), panes)
  city.add(createLights(windowGlow, 3.4, map))

  // Minarets: brick shafts with bands of glazed tile and a lit lantern.
  const towers = Array.from({ length: compact ? 12 : 18 }, (_, i) => {
    const side = i % 2 ? 1 : -1
    return { x: side * (i < 8 ? 9.6 + noise(i, 2.7) * 2 : 24 + noise(i, 2.7) * 34), z: -72 - i * 14.5 - noise(i, 5.9) * 6, s: 1.5 + noise(i, 3.3) * .75 }
  }).filter(({ x, z }) => !(x > -14 && x < 40 && z < homeZ + 72 && z > homeZ - 12)) // keeps the last shot open
  const width = (y) => lerp(1.25, .66, y / 12)
  const tiles = new THREE.MeshPhysicalMaterial(gloss({ map: tilework([9, 1]), roughness: .28, clearcoat: .6 })), brick = matte('#fff', { map: brickwork([7, 14]) })
  add(new THREE.CylinderGeometry(.66, 1.25, 12, 28), brick, towers.map(({ x, z, s }) => [x, 6 * s, z, s, s, s]))
  for (const y of [1.5, 3.7, 5.9, 8.1, 10.3]) add(new THREE.CylinderGeometry(width(y + .5) + .04, width(y - .5) + .04, 1, 28), tiles, towers.map(({ x, z, s }) => [x, y * s, z, s, s, s]))
  add(new THREE.CylinderGeometry(1.02, .7, .7, 28), brick, towers.map(({ x, z, s }) => [x, 12.3 * s, z, s, s, s]))
  add(new THREE.CylinderGeometry(.55, .55, 1, 20), glow('#ffcf70'), towers.map(({ x, z, s }) => [x, 13.1 * s, z, s, s, s]))
  // Ribbed domes on drums.
  const ribs = new THREE.SphereGeometry(1, 64, 20, 0, TAU, 0, Math.PI / 2), points = ribs.attributes.position
  for (let i = 0; i < points.count; i++) {
    const x = points.getX(i), z = points.getZ(i), swell = 1 + .035 * Math.cos(Math.atan2(z, x) * 20)
    points.setXYZ(i, x * swell, points.getY(i) * 1.22, z * swell)
  }
  ribs.computeVertexNormals()
  const turquoise = new THREE.MeshPhysicalMaterial(gloss({ color: '#16a5a3', roughness: .26, clearcoat: .7 }))
  add(ribs, turquoise, towers.map(({ x, z, s }) => [x, 13.6 * s, z, .72 * s, .72 * s, .72 * s]))
  const domes = Array.from({ length: compact ? 9 : 14 }, (_, i) => ({ x: (i % 2 ? -1 : 1) * (17 + noise(i, 1.9) * 42), z: -26 - i * 22 - noise(i, 6.1) * 8, r: 3.6 + noise(i, 8.2) * 2.4 }))
  add(new THREE.CylinderGeometry(1, 1.03, 1, 36), matte('#fff', { map: brickwork([12, 3]) }), domes.map(({ x, z, r }) => [x, 3.6, z, r, 7.2, r]))
  add(new THREE.CylinderGeometry(1.03, 1.03, 1, 36), new THREE.MeshPhysicalMaterial(gloss({ map: tilework([16, 1]), roughness: .28, clearcoat: .6 })), domes.map(({ x, z, r }) => [x, 7, z, r, 1.3, r]))
  add(ribs, turquoise, domes.map(({ x, z, r }) => [x, 7.6, z, r * 1.05, r * 1.05, r * 1.05]))
  // Portals: a tall tiled frame around a glowing pointed arch.
  const portals = Array.from({ length: compact ? 4 : 7 }, (_, i) => [(i % 2 ? 1 : -1) * (19 + noise(i, 4.1) * 10), -44 - i * 38])
  const arch = new THREE.Shape()
  arch.moveTo(-1, 0); arch.lineTo(-1, 2); arch.quadraticCurveTo(-.95, 3.1, 0, 3.7); arch.quadraticCurveTo(.95, 3.1, 1, 2); arch.lineTo(1, 0)
  add(box, new THREE.MeshPhysicalMaterial(gloss({ map: tilework([4, 5]), roughness: .3, clearcoat: .5 })), portals.map(([x, z]) => [x, 5.4, z, 9, 10.8, 2]))
  add(new THREE.ShapeGeometry(arch, 12), glow('#e08a2e', { fog: true }), portals.map(([x, z]) => [x, 0, z + 1.05, 2.5, 2.3, 1]))

  const trees = []
  for (let i = 0; i < (compact ? 50 : 90); i++) {
    const height = 2.2 + noise(i, 4.8) * 2
    const x = i < 44 ? (i % 2 ? 1 : -1) * 8.6 : (i % 2 ? 1 : -1) * (15 + noise(i, 7.1) * 50)
    trees.push([x, height, i < 44 ? -22 - Math.floor(i / 2) * 7.7 : -20 - noise(i, 2.9) * 260, .75, height, .75])
  }
  add(new THREE.SphereGeometry(1, 10, 10), matte('#1f5a3e', { flatShading: true }), trees)

  // The avenue: nobody down there is moving.
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(700, 620), matte('#1b2a30'))
  ground.rotation.x = -Math.PI / 2
  ground.position.set(0, -.04, -170)
  ground.receiveShadow = true
  const road = new THREE.Mesh(new THREE.PlaneGeometry(14.6, 158), matte('#161b20', { roughness: .55 }))
  road.rotation.x = -Math.PI / 2
  road.position.set(0, 0, -89)
  road.receiveShadow = true
  city.add(ground, road)
  const dashes = [], cars = [], cabins = [], lamps = [], posts = [], carGlow = []
  for (let z = -14; z > -164; z -= 5) for (const x of [-3.6, 0, 3.6]) dashes.push([x, .02, z, .14, .02, x ? 2.2 : 5])
  const colours = ['#d9d9d6', '#20262b', '#7d1c14', '#2b4a66', '#c8b48a', '#f2f0ea', '#4b5358']
  for (let lane = 0; lane < 4; lane++) for (let k = 0; k < 24; k++) {
    const i = lane * 24 + k, x = [-5.4, -1.8, 1.8, 5.4][lane] + (noise(i, 2.4) - .5) * .5, z = -13 - k * 6.1 - noise(i, 7.3) * 1.3, away = lane > 1
    cars.push([x, .72, z, 1.9, .72, 4.1, 0, colours[Math.floor(noise(i, 5.7) * 7)]])
    cabins.push([x, 1.3, z + (away ? .25 : -.25), 1.6, .62, 2.1])
    for (const off of [-.7, .7]) carGlow.push([x + off, .8, z + 2.2, away ? '#ff2a14' : '#ffe6b0'])
  }
  add(box, matte('#8d8f86', { emissive: '#4a4a42' }), dashes)
  add(box, new THREE.MeshPhysicalMaterial(gloss({ color: '#fff', roughness: .35, clearcoat: .7 })), cars)
  add(box, new THREE.MeshPhysicalMaterial(gloss({ color: '#0f1a20', roughness: .15, clearcoat: 1 })), cabins)
  for (let z = -18; z > -160; z -= 14) for (const side of [-1, 1]) {
    posts.push([side * 7.7, 2.6, z, .12, 5.2, .12])
    lamps.push([side * 7, 5.1, z, '#ffb45a'])
  }
  add(box, matte('#2c3438'), posts)
  city.add(createLights(carGlow, 2.1, map), createLights(lamps, 6.5, map))
  return city
}

const maker = (group) => (geometry, material, x, y, z, shadow = true) => {
  const mesh = new THREE.Mesh(geometry, material)
  mesh.position.set(x, y, z)
  mesh.castShadow = mesh.receiveShadow = shadow
  group.add(mesh)
  return mesh
}

// Where it all starts: lit windows, a striped awning, the sign on the roof and an open hatch.
export function createRestaurant(map) {
  const group = new THREE.Group(), put = maker(group), box = (x, y, z) => new THREE.BoxGeometry(x, y, z)
  put(box(15, 5, 8), matte('#8f1c12'), 0, 2.5, -4)
  put(box(15.6, .5, 8.6), matte('#fff0d8'), 0, 5.1, -4)
  put(box(12.6, 2.7, .1), glow('#ffb54a'), 0, 1.75, .04, false)
  for (let i = 0; i < 6; i++) put(box(.16, 2.8, .16), matte('#4a120c'), -6.3 + i * 2.52, 1.75, .12)
  for (let i = 0; i < 14; i++) {
    const strip = put(box(.96, .1, 2), matte(i % 2 ? '#fff0d8' : '#d3200f', { emissive: i % 2 ? '#3a2a18' : '#3a0804' }), -6.24 + i * .96, 3.5, .95)
    strip.rotation.x = .38
  }
  const sign = put(new THREE.PlaneGeometry(9, 1.8), glow('#fff', { map: lettering('TEXAS BURGER', 1024, 205, '#ffd23a', 190), transparent: true }), 0, 4.35, 2.05, false)
  const ring = put(new THREE.TorusGeometry(3.5, .16, 10, 60), glow('#ffcf5a'), 0, 5.42, -4.6, false)
  ring.rotation.x = Math.PI / 2
  group.add(createLights([[-3, 4.4, 2.4, '#6a3c08'], [3, 4.4, 2.4, '#6a3c08'], [0, 2, 1.4, '#7a4010']], 13, map))
  return { group, sign }
}

// The customer's house; the door opens when the order lands.
export function createHouse() {
  const house = new THREE.Group(), wood = matte('#7a4a2b'), put = maker(house)
  put(new THREE.BoxGeometry(8.2, 3.3, 4), matte('#c58f61'), 0, 1.65, -5.2)
  put(new THREE.BoxGeometry(8.7, .24, 4.5), wood, 0, 3.4, -5.2)
  put(new THREE.BoxGeometry(9, .2, 7), matte('#a06f4a'), 0, .06, -3.6)
  put(new THREE.BoxGeometry(8.22, .5, .06), new THREE.MeshPhysicalMaterial(gloss({ map: tilework([14, 1]), roughness: .3, clearcoat: .5 })), 0, 2.95, -3.18)
  put(new THREE.PlaneGeometry(1.4, 2.3), glow('#ffb84d'), 0, 1.3, -3.18, false)
  const door = new THREE.Group(), leaf = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.3, .09), matte('#137f80', { roughness: .5 }))
  leaf.position.x = .7
  door.position.set(-.7, 1.3, -3.12)
  door.add(leaf)
  house.add(door)
  const panes = glow('#ffc264')
  for (const side of [-1, 1]) {
    put(new THREE.BoxGeometry(1.42, 1.32, .08), wood, side * 2.6, 1.6, -3.18)
    put(new THREE.PlaneGeometry(1.16, 1.06), panes, side * 2.6, 1.6, -3.12, false)
    put(new THREE.BoxGeometry(.07, 1.06, .04), wood, side * 2.6, 1.6, -3.1)
    put(new THREE.CylinderGeometry(.5, .38, .8, 18), matte('#b5623a'), side * 4, .55, -.9)
    put(new THREE.SphereGeometry(.72, 12, 10), matte('#2c7a4c', { flatShading: true }), side * 4, 1.4, -.9)
  }
  return { house, door, panes }
}

// Sky, stars and a moon made of cheese. The group travels with the camera.
export function createSky(map) {
  const sky = new THREE.Group()
  const dome = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 40), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, depthTest: false,
    vertexShader: 'varying float h; void main(){ h = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'varying float h; void main(){ vec3 c = mix(vec3(.90,.40,.13), vec3(.46,.20,.13), smoothstep(.0,.07,h)); c = mix(c, vec3(.05,.17,.23), smoothstep(.05,.2,h)); c = mix(c, vec3(.015,.04,.075), smoothstep(.17,.55,h)); gl_FragColor = vec4(c, 1.); }'
  }))
  dome.renderOrder = -3
  const stars = createLights(Array.from({ length: 320 }, (_, i) => {
    const angle = -Math.PI + noise(i, 3.3) * TAU, height = .16 + noise(i, 7.9) * .8, flat = Math.sqrt(1 - height * height)
    return [Math.cos(angle) * flat * 380, height * 380, Math.sin(angle) * flat * 380, noise(i, 5.1) > .7 ? '#ffe9c4' : '#7f9aa8']
  }), 5.5, map)
  stars.renderOrder = -2
  const cheese = paint(512, 256, (pen, w, h) => {
    pen.fillStyle = '#ffdc82'; pen.fillRect(0, 0, w, h)
    for (let i = 0; i < 46; i++) {
      const x = noise(i, 2.2) * w, y = noise(i, 6.4) * h, r = 5 + noise(i, 9.1) ** 2 * 24
      pen.fillStyle = '#e0a63c'; pen.beginPath(); pen.arc(x, y, r, 0, 7); pen.fill()
      pen.fillStyle = '#f0bd55'; pen.beginPath(); pen.arc(x + r * .14, y + r * .16, r * .84, 0, 7); pen.fill()
    }
  }).texture
  const moon = new THREE.Mesh(new THREE.SphereGeometry(30, 48, 32), glow('#fff', { map: cheese, fog: false, depthWrite: false }))
  moon.position.set(66, 92, -330)
  moon.renderOrder = -1
  const shine = new THREE.Sprite(new THREE.SpriteMaterial({ map, color: '#c98a35', blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false, toneMapped: false }))
  shine.position.copy(moon.position)
  shine.scale.setScalar(190)
  shine.renderOrder = -2
  sky.add(dome, stars, shine, moon)
  sky.traverse((part) => { part.frustumCulled = false })
  return { sky, moon }
}
