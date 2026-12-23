// Where fries come from: a potato drops in, gets cut in the air, browns and jumps into the red box.
// Every stick is one mesh with two shapes: its piece of the whole potato, and the finished fry.
// Box and fries follow the Blender ones (blender/dishes.py) and use the same units as the burger.
import * as THREE from 'three'
import { gloss } from './device'
import { shared } from './shared-geometry'
import { ramp } from './stage-beats'

const { lerp, smoothstep } = THREE.MathUtils
const color = (hex) => new THREE.Color(hex)
const noise = (i, k) => (Math.sin((i + 1) * k) * 43758.5453 % 1 + 1) % 1
const potato = { x: 1.16, y: 1.62, z: .98 }
const around = 16, sides = 9
// Little dents with dark buds: without them a potato looks like an egg.
const eyes = [[.5, .5, .75], [-.55, .1, .85], [.1, -.6, .8], [.75, -.2, -.6], [-.4, .7, -.6], [-.7, -.55, .4], [.9, .1, .35], [.05, .15, 1], [-.1, -.3, -1], [.35, .9, .2]]
  .map((eye) => { const size = Math.hypot(...eye); return eye.map((value) => value / size) })
const dent = (x, y, z) => {
  const a = x / potato.x, b = y / potato.y, c = z / potato.z, size = Math.hypot(a, b, c) || 1
  return Math.max(...eyes.map((eye) => smoothstep((a * eye[0] + b * eye[1] + c * eye[2]) / size, .955, 1))) * smoothstep(size, .8, 1)
}
const lumps = (x, y, z) => 1 + .085 * Math.sin(x * 2.3 + y * .9 + 1) + .07 * Math.sin(y * 2.4 + z * 1.7) + .05 * Math.sin(z * 4 - y * 1.3) + .025 * Math.sin(x * 6 + y * 4) - .075 * dent(x, y, z)
const slope = (x, y, z) => { const e = .02, base = lumps(x, y, z); return [lumps(x + e, y, z) - base, lumps(x, y + e, z) - base, lumps(x, y, z + e) - base].map((value) => value / e) }
const skin = color('#a9713c'), peel = color('#7d4d25'), flesh = color('#f6e3a4'), gold = color('#f5c55c'), brown = color('#c87a22')

// Points around a square, and the same points around a rounded square.
const ring = Array.from({ length: around }, (_, i) => {
  const side = Math.floor(i / 4), t = i % 4 / 2 - 1
  const [x, z] = [[1, t], [-t, 1], [-1, -t], [t, -1]][side]
  const angle = Math.atan2(z, x), reach = (Math.abs(Math.cos(angle)) ** 9 + Math.abs(Math.sin(angle)) ** 9) ** (-1 / 9)
  return { x, z, rx: Math.cos(angle) * reach, rz: Math.sin(angle) * reach, nx: Math.sign(Math.cos(angle)) * Math.abs(Math.cos(angle)) ** 3, nz: Math.sign(Math.sin(angle)) * Math.abs(Math.sin(angle)) ** 3 }
})
// Rows from one end to the other: [radius, height, part].
const rows = [[0, -1, 'end'], [.4, -1, 'end'], [.75, -1, 'end'], [1, -1, 'end'], ...Array.from({ length: sides }, (_, i) => [1, i / (sides - 1) * 2 - 1, 'side']), [1, 1, 'end'], [.75, 1, 'end'], [.4, 1, 'end'], [0, 1, 'end']]

function stickGeometry(column, row, grid, length, seed, compact) {
  const count = rows.length * around, half = 1 / grid
  const shapes = { raw: { p: [], n: [], c: [] }, fried: { p: [], n: [], c: [] } }
  const u0 = (column + .5) / grid * 2 - 1, v0 = (row + .5) / grid * 2 - 1
  // The square grid is bent into a disc, so the pieces fill the potato without gaps.
  const place = (u, v) => [u * Math.sqrt(1 - v * v / 2) * potato.x, v * Math.sqrt(1 - u * u / 2) * potato.z]
  const [cx, cz] = place(u0, v0), tone = new THREE.Color(), bend = (noise(seed, 7.7) - .5) * .16
  for (const [radius, along, part] of rows) for (const point of ring) {
    const [x, z] = place(u0 + point.x * half * radius, v0 + point.z * half * radius)
    const chord = Math.sqrt(Math.max(0, 1 - (x / potato.x) ** 2 - (z / potato.z) ** 2)), y = along * chord * potato.y
    const lump = lumps(x, y, z)
    shapes.raw.p.push(x * lump - cx, y * lump, z * lump - cz)
    const normal = part === 'end' ? [x / potato.x ** 2, y / potato.y ** 2, z / potato.z ** 2] : [point.nx, 0, point.nz]
    const size = Math.hypot(...normal) || 1
    const tip = part === 'end' ? slope(x, y, z).map((value, i) => normal[i] / size - value * Math.hypot(x, y, z)) : normal
    const whole = Math.hypot(...tip) || 1
    shapes.raw.n.push(...tip.map((value) => value / whole))
    const spot = noise(Math.round(x * 9) + Math.round(z * 9) * 31 + Math.round(y * 6) * 57, 12.9)
    tone.copy(part === 'end' || chord < .12 ? skin : flesh).lerp(part === 'end' ? peel : flesh, Math.min(1, spot * .4 + (part === 'end' ? dent(x, y, z) * .9 : 0)))
    shapes.raw.c.push(tone.r, tone.g, tone.b)

    const wide = (compact ? .115 : .098) * radius * (1 + (noise(seed + along * 5, 3.3) - .5) * .2)
    shapes.fried.p.push(point.rx * wide + bend * (along * along - .4), along * length / 2 + (part === 'end' ? along * .025 * (1 - radius) : 0), point.rz * wide)
    shapes.fried.n.push(...(part === 'end' ? [0, along, 0] : [point.nx, 0, point.nz]))
    tone.copy(gold).lerp(brown, Math.min(1, .08 + noise(seed, 5.1) * .3 + Math.abs(along) ** 7 * .6 + (Math.abs(point.x) === 1 && Math.abs(point.z) === 1 ? .32 : 0) + noise(seed + Math.round(along * 4) * 7 + point.x * 3, 6.7) * .16))
    shapes.fried.c.push(tone.r, tone.g, tone.b)
  }
  const index = []
  for (let r = 0; r < rows.length - 1; r++) {
    if (rows[r][2] !== rows[r + 1][2]) continue
    for (let i = 0; i < around; i++) {
      const a = r * around + i, b = r * around + (i + 1) % around
      index.push(a, a + around, b, b, a + around, b + around)
    }
  }
  const geometry = new THREE.BufferGeometry(), attribute = (list) => new THREE.Float32BufferAttribute(list, 3)
  geometry.setAttribute('position', attribute(shapes.raw.p))
  geometry.setAttribute('normal', attribute(shapes.raw.n))
  geometry.setAttribute('color', attribute(shapes.raw.c))
  geometry.morphAttributes.position = [attribute(shapes.fried.p)]
  geometry.morphAttributes.normal = [attribute(shapes.fried.n)]
  geometry.morphAttributes.color = [attribute(shapes.fried.c)]
  geometry.setIndex(index)
  return { geometry, centre: new THREE.Vector3(cx, 0, cz), count }
}

function boxGeometry() {
  const columns = 160, levels = [0, .045, .045, .105, .105], steps = 12
  const position = [], tint = [], index = [], red = color('#d01c0e'), white = color('#fff4e2')
  const total = levels.length + steps
  for (let r = 0; r < total; r++) for (let i = 0; i < columns; i++) {
    const angle = i / columns * Math.PI * 2, cos = Math.cos(angle), sin = Math.sin(angle)
    const sx = Math.sign(cos) * Math.abs(cos) ** .3, sy = Math.sign(sin) * Math.abs(sin) ** .3
    const back = smoothstep(sy, -.85, .85)
    const top = (1.62 + .5 * Math.abs(sx) ** 2.2) * (1 - back) + (2.62 - .55 * Math.abs(sx) ** 2.4) * back
    const y = r < levels.length ? levels[r] : lerp(.105, top, (r - levels.length + 1) / steps), grow = y / 2.2
    position.push(sx * (.78 + .34 * grow), y, -(sy * (.4 + .12 * grow) - (sy < 0 ? .04 * Math.cos(sx * 1.5) : 0)))
    const paint = r === 2 || r === 3 ? white : red
    tint.push(paint.r, paint.g, paint.b)
    if (r === total - 1 || r === 1 || r === 3) continue
    const a = r * columns + i, b = r * columns + (i + 1) % columns
    index.push(a, b, a + columns, b, b + columns, a + columns)
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3))
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(tint, 3))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  return geometry
}

export function wordTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 512; canvas.height = 192
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4
  const draw = () => {
    const context = canvas.getContext('2d')
    context.clearRect(0, 0, 512, 192)
    context.font = '700 172px Oswald, sans-serif'
    context.fillStyle = '#fff4e2'
    context.textAlign = 'center'
    context.textBaseline = 'middle'
    context.fillText('TEXAS', 256, 104, 500)
    texture.needsUpdate = true
  }
  draw()
  document.fonts?.load('700 172px Oswald', 'TEXAS').then(draw).catch(() => {})
  return texture
}

export function createFries(compact) {
  const group = new THREE.Group(), carton = new THREE.Group()
  const paper = new THREE.Mesh(shared('box', () => ({ geometry: boxGeometry() })).geometry, new THREE.MeshPhysicalMaterial(gloss({ vertexColors: true, side: THREE.DoubleSide, roughness: .5, clearcoat: .12 })))
  paper.castShadow = paper.receiveShadow = true
  const word = new THREE.Mesh(new THREE.PlaneGeometry(1.36, .51), new THREE.MeshStandardMaterial({ map: wordTexture(), transparent: true, roughness: .5 }))
  word.position.set(0, .86, .4 + .12 * .86 / 2.2 + .055)
  word.rotation.x = Math.atan(.12 / 2.2)
  carton.add(paper, word)
  group.add(carton)

  const grid = compact ? 6 : 8, total = grid * grid
  const crust = new THREE.MeshPhysicalMaterial(gloss({ vertexColors: true, roughness: .62, clearcoat: .05, clearcoatRoughness: .5, envMapIntensity: .8 }))
  const up = new THREE.Vector3(0, 1, 0), way = new THREE.Vector3()
  const sticks = Array.from({ length: total }, (_, i) => {
    const column = i % grid, row = Math.floor(i / grid), loose = i % Math.ceil(total / 3) === 4
    const length = loose ? 1.4 + noise(i, 2.2) * .4 : 2.2 + noise(i, 2.2) * 1.05
    const { geometry, centre } = shared(['stick', grid, i, compact].join(), () => stickGeometry(column, row, grid, length, i, compact))
    const mesh = new THREE.Mesh(geometry, crust)
    mesh.castShadow = mesh.receiveShadow = true
    mesh.frustumCulled = false
    // Its place at the end: standing in the box, or lying in front of it.
    const end = new THREE.Vector3(), turn = new THREE.Quaternion()
    if (loose) {
      const k = Math.floor(i / Math.ceil(total / 3))
      end.set([-.62, .55, .05][k], [.12, .12, .34][k], [1.25, 1.1, 1.2][k])
      turn.setFromEuler(new THREE.Euler(0, [.22, -.42, .1][k], Math.PI / 2))
    } else {
      // Columns spread evenly, so the box looks full from the front.
      const x = ((column + noise(i, 9.1)) / grid) * 2 - 1, y = ((row + noise(i, 4.7)) / grid) * 2 - 1
      way.set(x * .62 + (noise(i, 6.3) - .5) * .3, length, -y * .16 + (noise(i, 8.9) - .5) * .1).normalize()
      end.set(x * .62, .3 + noise(i, 1.3) * .4 + (1 - x * x) * .28 + (y + 1) * .14, -y * .24).addScaledVector(way, length / 2)
      turn.setFromUnitVectors(up, way).multiply(new THREE.Quaternion().setFromAxisAngle(up, noise(i, 3.9) * 1.5))
    }
    group.add(mesh)
    return { mesh, centre, end, turn, loose, u: column - (grid - 1) / 2, v: row - (grid - 1) / 2, order: noise(i, 11.3) }
  })

  // The cuts themselves: two quick glints through the potato.
  const glints = [0, 1].map((i) => {
    const glint = new THREE.Mesh(new THREE.PlaneGeometry(5.6, .07), new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, depthTest: false, depthWrite: false, toneMapped: false }))
    glint.rotation.z = i ? -.5 : .35
    glint.renderOrder = 5
    group.add(glint)
    return glint
  })

  const front = new THREE.Vector3(0, 0, 1), lying = new THREE.Quaternion(), roll = new THREE.Quaternion(), long = new THREE.Vector3(1, 0, 0)
  const flat = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.PI / 2)
  const from = new THREE.Vector3(), top = new THREE.Vector3(), high = 4.35
  // `h` runs from just below 0, when the burger lands, to 1, when the combo is complete.
  // `open` takes a finished box apart: the fries rise in a fan, the box stays below.
  return { group, update(h, time, open = 0) {
    group.visible = h > -.3
    if (!group.visible) return
    const pop = ramp(h, -.1, .1), back = 1 + 2.4 * (pop - 1) ** 3 + 1.4 * (pop - 1) ** 2
    const full = smoothstep(h, .6, .92)
    carton.position.y = (back - 1) * 7 - open * 1.5
    // The box gives a little under each arriving fry.
    const shake = full > 0 && full < 1 ? Math.sin(time * 24) * .015 : 0
    carton.scale.set(1 + shake, 1 - shake, 1 + shake)
    const fall = 1 - (1 - ramp(h, -.12, .17)) ** 2
    const slab = smoothstep(h, .2, .3), cut = smoothstep(h, .27, .37), fry = smoothstep(h, .37, .55)
    roll.setFromAxisAngle(long, .62 + (1 - fall) * 7 + fry * .5)
    lying.setFromAxisAngle(up, Math.sin(time * .8) * .08 + (1 - fall) * 1.2).multiply(roll).multiply(flat)
    const height = lerp(11, high, fall) + Math.sin(time * 1.7) * .06
    sticks.forEach((stick, i) => {
      const { mesh, centre, end } = stick
      from.copy(centre)
      from.x += stick.u * cut * .07
      from.z += stick.v * slab * .07
      from.applyQuaternion(lying)
      from.x -= .4
      from.y += height + Math.sin(time * 19 + i * 2.4) * .035 * Math.sin(fry * Math.PI)
      const start = .54 + stick.order * .26, d = smoothstep(h, start, start + .15)
      // Up over the rim, then straight down into the box.
      top.set(end.x, Math.max(end.y, 1.2) + 3.1, end.z)
      const a = (1 - d) ** 2, b = 2 * d * (1 - d), c = d * d
      mesh.position.set(from.x * a + top.x * b + end.x * c, from.y * a + top.y * b + end.y * c, from.z * a + top.z * b + end.z * c)
      mesh.quaternion.copy(lying).slerp(stick.turn, smoothstep(d, 0, .62))
      if (open) {
        const side = (stick.u + .5 - stick.order) / grid * 2
        mesh.position.x += open * side * 1.15
        mesh.position.y += open * (stick.loose ? -1.1 : .7 + stick.order * 2.1 - Math.abs(side) * .5 + Math.sin(time * 1.6 + i * 1.9) * .07)
        mesh.position.z += open * stick.v * .1
        mesh.quaternion.premultiply(roll.setFromAxisAngle(front, open * (-side * .5 + Math.sin(time * .9 + i) * .05)))
      }
      mesh.morphTargetInfluences[0] = fry
    })
    glints.forEach((glint, i) => {
      const t = ramp(h, i ? .27 : .19, i ? .33 : .25)
      glint.visible = t > 0 && t < 1
      glint.position.set(-.4 + lerp(-1.6, 1.6, t) * (i ? -1 : 1), height + lerp(1.3, -1.3, t), 1.8)
      glint.scale.x = Math.sin(t * Math.PI)
      glint.material.opacity = Math.sin(t * Math.PI)
    })
  } }
}
