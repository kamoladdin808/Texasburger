// The classic glass Coca-Cola bottle of the weekly combo: ribs, white script, crown cap, beads of cold water.
// It follows the Blender one (blender/cola.py): same outline and numbers, in millimetres, scaled to burger units.
import * as THREE from 'three'
import { mark, markBox } from './cola-mark'
import { gloss, isWeak } from './device'
import { shared } from './shared-geometry'
import { ramp } from './stage-beats'

const { lerp, clamp, smoothstep } = THREE.MathUtils
const TAU = Math.PI * 2, UNIT = 5.5 / 195, RIBS = 12, FILL = 166, LABEL = 103.5
const outline = [[0, 24], [1.5, 26.6], [6, 28], [20, 28.8], [45, 27.4], [65, 25.6], [84, 27.6], [103, 30], [119, 28.8], [135, 24.2], [150, 18.4], [164, 14.8], [176, 13.2], [180, 13.2], [182, 14.4], [185, 14.4], [187, 13]]
const noise = (i, k) => (Math.sin((i + 1) * k) * 43758.5453 % 1 + 1) % 1

// Smooth curve through the outline that never overshoots.
const slopes = outline.map(([x, r], i) => {
  const before = outline[i - 1], after = outline[i + 1]
  const left = before && (r - before[1]) / (x - before[0]), right = after && (after[1] - r) / (after[0] - x)
  if (!before || !after) return left ?? right
  if (left * right <= 0) return 0
  const a = 2 * (after[0] - x) + x - before[0], b = after[0] - x + 2 * (x - before[0])
  return (a + b) / (a / left + b / right)
})
function radius(y) {
  let i = 0
  while (i < outline.length - 2 && y >= outline[i + 1][0]) i++
  const [x, r] = outline[i], [next, end] = outline[i + 1], h = next - x, t = (y - x) / h, t2 = t * t, t3 = t2 * t
  return (2 * t3 - 3 * t2 + 1) * r + (t3 - 2 * t2 + t) * h * slopes[i] + (3 * t2 - 2 * t3) * end + (t3 - t2) * h * slopes[i + 1]
}
// Round panels with narrow grooves, rounded at both ends, none under the lettering.
function ribbed(y, angle) {
  const panel = Math.abs(Math.cos(angle * RIBS / 2)), cap = 6 * panel ** .7
  const low = smoothstep(y, 9 - cap, 15 - cap) * (1 - smoothstep(y, 78 + cap, 84 + cap))
  const high = smoothstep(y, 124 - cap, 130 - cap) * (1 - smoothstep(y, 146, 170))
  return radius(y) - (1 - panel ** .55) * (2.4 * low + 2.2 * high)
}

// Surface over heights and angles; the seam repeats its first column and shares its normals.
function surface(heights, columns, reach, colour) {
  const position = [], tint = [], index = [], wide = columns + 1
  heights.forEach((y, r) => {
    for (let i = 0; i < wide; i++) {
      const angle = i / columns * TAU, [at, high] = reach(y, angle, r)
      position.push(Math.sin(angle) * at * UNIT, high * UNIT, Math.cos(angle) * at * UNIT)
      if (colour) tint.push(...colour(y, angle))
      if (r && i < columns) { const a = (r - 1) * wide + i, b = a + wide; index.push(a, a + 1, b, b, a + 1, b + 1) }
    }
  })
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3))
  if (colour) geometry.setAttribute('color', new THREE.Float32BufferAttribute(tint, 3))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  const { normal } = geometry.attributes
  heights.forEach((_, r) => {
    const a = r * wide, b = a + columns, x = normal.getX(a) + normal.getX(b), y = normal.getY(a) + normal.getY(b), z = normal.getZ(a) + normal.getZ(b), size = Math.hypot(x, y, z) || 1
    normal.setXYZ(a, x / size, y / size, z / size); normal.setXYZ(b, x / size, y / size, z / size)
  })
  return geometry
}
const range = (from, to, count) => Array.from({ length: count }, (_, i) => lerp(from, to, i / (count - 1)))

function letteringGeometry() {
  const half = 1.06, tall = 2 * half * 30 * markBox[1] / markBox[0], rows = 14, columns = 40, position = [], normal = [], uv = [], index = []
  for (let r = 0; r <= rows; r++) for (let i = 0; i <= columns; i++) {
    const y = LABEL + (r / rows - .5) * tall, angle = (i / columns * 2 - 1) * half, at = radius(y) + .16
    position.push(Math.sin(angle) * at * UNIT, y * UNIT, Math.cos(angle) * at * UNIT)
    normal.push(Math.sin(angle), 0, Math.cos(angle))
    uv.push(i / columns, r / rows)
    if (r && i < columns) { const a = (r - 1) * (columns + 1) + i, b = a + columns + 1; index.push(a, a + 1, b, b, a + 1, b + 1) }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3))
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3))
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  geometry.setIndex(index)
  return geometry
}
function letteringTexture() {
  const canvas = document.createElement('canvas'), scale = 1024 / markBox[0]
  canvas.width = 1024; canvas.height = Math.round(markBox[1] * scale)
  const context = canvas.getContext('2d')
  // White everywhere, only the script opaque: no dark fringe around the letters.
  context.scale(scale, scale)
  context.fillStyle = '#fff'
  context.fill(new Path2D(mark))
  const texture = new THREE.CanvasTexture(canvas)
  texture.anisotropy = 8
  return texture
}

// Light passes through the thin edge of the drink: there cola glows brown-red instead of black.
const glow = (material, colour, power) => {
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(${colour}) * pow(1. - abs(dot(normalize(vNormal), normalize(vViewPosition))), ${power});`)
  }
  material.customProgramCacheKey = () => 'cola' + colour + power
  return material
}

export function createCola(compact) {
  const group = new THREE.Group(), bottle = new THREE.Group()
  group.add(bottle)
  const columns = RIBS * (isWeak() ? 6 : compact ? 8 : 12), rows = isWeak() ? 44 : compact ? 64 : 96
  const key = [columns, rows].join()
  const add = (geometry, material, order = 0) => {
    const mesh = new THREE.Mesh(geometry, material)
    mesh.renderOrder = order
    bottle.add(mesh)
    return mesh
  }
  // Where there is drink behind it, glass looks like dark varnish: one solid body is enough and stays cheap.
  const drink = new THREE.Color('#1a0703'), foot = new THREE.Color('#7a5a3c'), tone = new THREE.Color()
  const body = add(shared('cola-body' + key, () => ({ geometry: surface([0, 0, 1.5, 3.5, ...range(6, FILL, rows), FILL], columns,
    (y, angle, r) => [r === 0 || r === rows + 4 ? 0 : ribbed(y, angle), y],
    (y) => tone.copy(foot).lerp(drink, smoothstep(y, 3, 9)).toArray()) })).geometry,
  glow(new THREE.MeshPhysicalMaterial(gloss({ vertexColors: true, roughness: .16, clearcoat: 1, clearcoatRoughness: .04, envMapIntensity: 1.5 })), '.34, .075, .012', '2.6'))
  body.castShadow = true
  // The empty neck is clear: its far wall first, then the near one.
  const clear = shared('cola-neck' + key, () => ({ geometry: surface(range(FILL, 187, isWeak() ? 12 : 26), columns, (y, angle) => [ribbed(y, angle), y]) })).geometry
  const glass = (side, opacity) => glow(new THREE.MeshPhysicalMaterial(gloss({ color: '#eaf6ee', transparent: true, opacity, roughness: .05, clearcoat: 1, clearcoatRoughness: .03, envMapIntensity: 2.4, depthWrite: false, side })), '.42, .44, .38', '3.')
  add(clear, glass(THREE.BackSide, .12), 2)
  add(clear, glass(THREE.FrontSide, .24), 3).castShadow = true

  add(shared('cola-word', () => ({ geometry: letteringGeometry() })).geometry,
    new THREE.MeshStandardMaterial({ map: letteringTexture(), transparent: true, roughness: .42, envMapIntensity: .7, depthWrite: false }), 1)

  const cap = new THREE.Group()
  bottle.add(cap)
  const teeth = 21, profile = [[0, 194.6, 0], [11, 194.4, 0], [13.6, 193.4, 0], [14.7, 191.6, .15], [15.2, 188.5, .7], [15.9, 184.6, 1], [15.2, 184.4, 1], [14.5, 188, .5]]
  const crown = new THREE.Mesh(shared('cola-cap', () => ({ geometry: surface(profile.map(([, y]) => y).reverse(), teeth * 6,
    (y, angle, r) => { const [at, , bend] = profile[profile.length - 1 - r]; return [at + Math.cos(angle * teeth) * .75 * bend, y] }) })).geometry,
  new THREE.MeshPhysicalMaterial(gloss({ color: '#d3000d', roughness: .3, metalness: .2, clearcoat: .7, clearcoatRoughness: .15, envMapIntensity: 1.3, side: THREE.DoubleSide })))
  crown.castShadow = true
  cap.add(crown)

  // Beads of water on cold glass, most of them where the guest looks.
  const total = isWeak() ? 46 : compact ? 110 : 190, dummy = new THREE.Object3D()
  const beads = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 7), new THREE.MeshPhysicalMaterial(gloss({ color: '#fff', transparent: true, opacity: .42, roughness: .04, clearcoat: 1, clearcoatRoughness: .02, envMapIntensity: 2.6, depthWrite: false })), total)
  for (let i = 0; i < total; i++) {
    let angle = (noise(i, 3.71) * 2 - 1) * 2, y = 8 + noise(i, 8.13) * 164
    const size = (.35 + noise(i, 5.37) * .75) ** 1.6 * 1.25
    if (Math.abs(y - LABEL) < 12 && Math.abs(angle) < 1.1 && noise(i, 9.7) < .8) { y = y < LABEL ? y - 24 : y + 24; angle += .2 }
    const at = ribbed(y, angle)
    dummy.position.set(Math.sin(angle) * at, y, Math.cos(angle) * at).multiplyScalar(UNIT)
    dummy.rotation.set(0, angle, 0)
    dummy.scale.set(size, size * (1 + noise(i, 2.9) * .4), size * .5).multiplyScalar(UNIT)
    dummy.updateMatrix()
    beads.setMatrixAt(i, dummy.matrix)
  }
  beads.renderOrder = 4
  bottle.add(beads)

  // Fizz that escapes when the cap is off.
  const drops = isWeak() ? 10 : 22
  const fizz = new THREE.InstancedMesh(beads.geometry, new THREE.MeshPhysicalMaterial(gloss({ color: '#7a2f12', roughness: .12, clearcoat: 1, envMapIntensity: 1.6 })), drops)
  fizz.frustumCulled = false
  fizz.visible = false
  group.add(fizz)

  // `h` is the clock of the combo: below .5 nothing, then the bottle drops in spinning, lands and rocks until it stands.
  // `open` takes it apart: the cap flies off and drops of cola jump out of the neck.
  return { group, update(h, time, open = 0) {
    group.visible = h > .5
    if (!group.visible) return
    const fall = ramp(h, .5, .68), rock = ramp(h, .68, .96)
    const swing = rock > 0 && rock < 1 ? Math.sin(rock * 19) * (1 - rock) ** 2 : 0
    bottle.position.y = (1 - fall * fall) * 11 + Math.abs(swing) * .16
    bottle.rotation.set(0, (1 - fall) * -7 + swing * .25, (1 - fall) * .5 + swing * .13)
    const press = Math.sin(ramp(h, .67, .74) * Math.PI) * .045
    bottle.scale.set(1 + press * .6, 1 - press, 1 + press * .6)
    cap.position.set(open * .55, open * 1.15 + Math.sin(time * 1.8) * .06 * open, 0)
    cap.rotation.set(open * .5, 0, open * -.55 + Math.sin(time * 1.3) * .06 * open)
    fizz.visible = open > .02
    if (!fizz.visible) return
    for (let i = 0; i < drops; i++) {
      const life = (time * (.35 + noise(i, 4.1) * .3) + noise(i, 7.7)) % 1, a = noise(i, 6.1) * TAU, spread = life * (.25 + noise(i, 2.3) * .55)
      dummy.position.set(Math.cos(a) * spread, 187 * UNIT + (life * 2.6 - life * life * 2.3) * (.6 + noise(i, 9.3) * .8), Math.sin(a) * spread)
      dummy.rotation.set(0, 0, 0)
      dummy.scale.setScalar(clamp(Math.sin(life * Math.PI) * 1.4, 0, 1) * (.035 + noise(i, 1.9) * .06) * open)
      dummy.updateMatrix()
      fizz.setMatrixAt(i, dummy.matrix)
    }
    fizz.instanceMatrix.needsUpdate = true
  } }
}
