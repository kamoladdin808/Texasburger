// Ingredients for the 3D menu, modelled in code: bread, meat, vegetables, sauces, noodles, fruit, glass, packaging.
// Units match the burger (its bun is 3.3 wide). Every maker returns a mesh; menu-dishes.js puts them together.
import * as THREE from 'three'
import { gloss, isWeak } from './device'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { wordTexture } from './fries'

const { lerp, clamp } = THREE.MathUtils
export const TAU = Math.PI * 2
export const noise = (i, k) => (Math.sin((i + 1) * k) * 43758.5453 % 1 + 1) % 1
const C = (hex) => new THREE.Color(hex)
const mix = (a, b, t) => a.clone().lerp(b, clamp(t, 0, 1))
const step = (v, a, b) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) }
// Smooth field in -1..1; more octaves give a rougher crust.
function field(x, y, z, scale, seed = 0, octaves = 1) {
  let sum = 0, power = 1, whole = 0
  for (let o = 0; o < octaves; o++) {
    const s = scale * 2.1 ** o, k = seed * 1.7 + o * 9.1
    const a = x * s + 1.3 * Math.sin(y * s * .7 + k), b = y * s + 1.3 * Math.sin(z * s * .8 + k * 1.3), c = z * s + 1.3 * Math.sin(x * s * .9 - k)
    sum += power * (Math.sin(a + k) + Math.sin(b * 1.1 + k * 2.1) + Math.sin(c * .9 - k * .6)) / 3
    whole += power; power *= .55
  }
  return sum / whole
}

function canvasTexture(size, draw, repeat) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  draw(canvas.getContext('2d'), size)
  const texture = new THREE.CanvasTexture(canvas)
  if (repeat) texture.wrapS = texture.wrapT = THREE.RepeatWrapping
  else texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4
  return texture
}

// A sheet of points: `at(u, v)` gives [x, y, z, colour]. `wrap` joins the last column to the first.
function sheet(rows, cols, at, wrap = true) {
  const position = [], tint = [], uv = [], index = []
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const u = r / (rows - 1), v = c / (wrap ? cols : cols - 1), [x, y, z, colour] = at(u, v)
    position.push(x, y, z); tint.push(colour.r, colour.g, colour.b); uv.push(v * 3, u * 3)
    if (r === rows - 1 || (!wrap && c === cols - 1)) continue
    const a = r * cols + c, b = r * cols + (c + 1) % cols
    index.push(a, b, a + cols, b, b + cols, a + cols)
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3))
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(tint, 3))
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  return geometry
}
// A body drawn along a curve in the xy plane: `radius(t, angle)`, t from -1 to 1. Ends close when the radius reaches 0.
function sweep(rows, cols, path, radius, colour, flat = 1) {
  return sheet(rows, cols, (u, v) => {
    const t = -Math.cos(u * Math.PI), a = v * TAU, [x, y] = path(t), [x2, y2] = path(t + .01), size = Math.hypot(x2 - x, y2 - y) || 1
    const nx = -(y2 - y) / size, ny = (x2 - x) / size, r = radius(t, a), up = Math.cos(a) * r, side = Math.sin(a) * r * flat
    const p = [x + nx * up, y + ny * up, side]
    return [...p, colour(t, a, ...p)]
  })
}
const cap = (t, power) => Math.sqrt(Math.max(0, 1 - Math.abs(t) ** power))

export function createPantry(compact) {
  const fine = isWeak() ? .45 : compact ? .62 : 1, n = (count) => Math.max(8, Math.round(count * fine))
  const looks = new Map(), shapes = new Map(), textures = []
  const keep = (map, key, make) => { if (!map.has(key)) map.set(key, make()); return map.get(key) }
  const grain = canvasTexture(256, (pen, size) => {
    const image = pen.createImageData(size, size)
    for (let i = 0; i < size * size; i++) {
      const x = i % size / size * TAU, y = Math.floor(i / size) / size * TAU
      const v = 128 + 26 * Math.sin(x * 9 + 2 * Math.sin(y * 7)) * Math.sin(y * 11 + 2 * Math.sin(x * 6)) + 22 * Math.sin(x * 23 + 3 * Math.sin(y * 13)) * Math.sin(y * 27) + (noise(i, 1.37) - .5) * 60
      image.data.set([v, v, v, 255], i * 4)
    }
    pen.putImageData(image, 0, 0)
  }, true)
  textures.push(grain)
  const look = (name, options) => keep(looks, name, () => new THREE.MeshPhysicalMaterial(gloss({ side: THREE.DoubleSide, ...options })))
  const painted = (name, rough, coat, bump = 0, extra) => look(name, { vertexColors: true, roughness: rough, clearcoat: coat, clearcoatRoughness: .25, ...(bump && { bumpMap: grain, bumpScale: bump }), ...extra })
  const bread = () => painted('bread', .58, .12, 1.2), crust = () => painted('crust', .66, .1, 3), meat = () => painted('meat', .5, .22, 6)
  const wet = () => painted('wet', .24, .6), leaf = () => painted('leaf', .42, .2, 0, { emissive: '#1c3d05', emissiveIntensity: .22 })
  const mesh = (geometry, material) => {
    const result = new THREE.Mesh(geometry, material)
    result.castShadow = result.receiveShadow = true
    return result
  }
  const shape = (key, make, material) => {
    const geometry = keep(shapes, key, make)
    geometry.userData.kept = true // shared: never thrown away with one dish
    return mesh(geometry, material)
  }
  const lathe = (points, segments, material) => mesh(new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), n(segments)), material)

  // ——— bread
  function loaf(half = 2.75) {
    return shape('loaf' + half, () => {
      const R = .8, profile = [], arc = (count) => Array.from({ length: count }, (_, i) => i / (count - 1))
      const from = THREE.MathUtils.degToRad(8), to = THREE.MathUtils.degToRad(-188), thick = (a) => .3 * (1 + .22 * Math.cos(a + Math.PI / 2) ** 2)
      const outer = n(70), inner = n(44), lips = 10
      for (const t of arc(outer)) { const a = lerp(from, to, t); profile.push([(R + thick(a)) * Math.cos(a), (R + thick(a)) * Math.sin(a), 0]) }
      for (const t of arc(lips)) { const a = to - t * Math.PI, r = thick(to); profile.push([R * Math.cos(to) + r * Math.cos(a), R * Math.sin(to) + r * Math.sin(a), t]) }
      for (const t of arc(inner)) { const a = lerp(to, from, t); profile.push([(R - thick(a)) * Math.cos(a), (R - thick(a)) * Math.sin(a), 1]) }
      for (const t of arc(lips)) { const a = from + Math.PI - t * Math.PI, r = thick(from); profile.push([R * Math.cos(from) + r * Math.cos(a), R * Math.sin(from) + r * Math.sin(a), 1 - t]) }
      const dark = C('#a4541a'), light = C('#e6a855'), gold = C('#c97f2c'), char = C('#40180a'), crumb = C('#f7e2b4')
      return sheet(n(120), profile.length, (u, v) => {
        const k = Math.sin((u - .5) * Math.PI), s = Math.max(0, 1 - Math.abs(k) ** 3.2) ** .42, [px, py, inside] = profile[Math.round(v * profile.length) % profile.length]
        const x = k * half, z = s * px * .98, y = s * py * .86 + .02 * x * x, bump = field(x, y, z, 1.1, 3, 2)
        let c = mix(dark, light, step(y + field(x, y, z, 2, 8, 3) * .22, -.95, -.15))
        c = mix(c, gold, step(field(x, y, z, 1.4, 12, 2), .1, .6) * .6)
        const bar = Math.abs(((x * 1.75 + Math.abs(z) * .35 + field(x, y, z, 1.4, 15) * .12) % 1 + 1) % 1 - .5)
        c = mix(c, char, (1 - step(bar, .06, .14)) * step(y, -.45, -.1) * (1 - inside) * step(-Math.abs(k), -.93, -.8) * .8)
        return [x, y + bump * .06, z + bump * .05, mix(c, crumb, step(inside, .3, .85))]
      })
    }, bread())
  }
  function toast(half) {
    const face = look('toast', { color: '#fff', roughness: .75, bumpMap: grain, bumpScale: 2, map: keep(shapes, 'toast-map', () => canvasTexture(256, (pen, size) => {
      pen.fillStyle = '#e3ab5f'; pen.fillRect(0, 0, size, size)
      for (let i = 0; i < 900; i++) {
        pen.fillStyle = ['#c9843833', '#f3cd8a40', '#a85e2030'][i % 3]
        pen.beginPath(); pen.arc(noise(i, 3.1) * size, noise(i, 7.3) * size, 2 + noise(i, 5.7) * 12, 0, 7); pen.fill()
      }
      pen.strokeStyle = '#6b341099'; pen.lineWidth = 13
      for (let k = -4; k < 9; k++) { pen.beginPath(); pen.moveTo(k * 46, 0); pen.lineTo(k * 46 + 120, size); pen.stroke() }
    })) })
    return shape('toast' + half, () => {
      const s = new THREE.Shape(), r = .18
      s.moveTo(-half + r * 2, 0); s.lineTo(half - r * 2, 0); s.quadraticCurveTo(half, 0, half - r, r * 1.2); s.lineTo(r, half - r); s.quadraticCurveTo(0, half, -r, half - r); s.lineTo(-half + r, r * 1.2); s.quadraticCurveTo(-half, 0, -half + r * 2, 0)
      const g = new THREE.ExtrudeGeometry(s, { depth: .2, bevelEnabled: true, bevelSize: .06, bevelThickness: .06, bevelSegments: 4, curveSegments: 8 })
      const p = g.attributes.position, uv = g.attributes.uv
      for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / half / 2 + .5, p.getY(i) / half)
      return g.rotateX(-Math.PI / 2)
    }, [face, look('toast-side', { color: '#efc27c', roughness: .85 })])
  }
  // Rolled flatbread, open at the top, with toasted spots and a loose edge.
  function flatbread(height, radius) {
    return shape('flat' + height + radius, () => {
      const pale = C('#f3d9a4'), gold = C('#d89a4c'), burnt = C('#7a3c14')
      return sheet(n(70), n(96), (u, v) => {
        const a = v * TAU * 1.12, turn = v * .1, low = step(u, 0, .16)
        const r = radius * (.62 + .38 * low) * (1 + turn) * (1 + field(Math.cos(a), u * 4, Math.sin(a), 1.3, 2, 2) * .035), y = u * height + (u > .8 ? field(Math.cos(a) * 2, 0, Math.sin(a) * 2, 1.4, 5) * .16 * (u - .8) * 5 : 0)
        const x = Math.sin(a) * r, z = Math.cos(a) * r, spot = field(x, y, z, 2.2, 6, 3)
        return [x, y, z, mix(mix(pale, gold, step(spot, -.3, .35)), burnt, step(spot, .32, .62) * .8)]
      }, false)
    }, painted('flat', .72, .02, 1.6))
  }
  function waffle() {
    return shape('waffle', () => {
      const size = 3.3, seg = n(108), g = new THREE.BoxGeometry(size, .56, size, seg, 2, seg), p = g.attributes.position, tint = []
      const ridge = (v) => step(Math.abs(((v / .55 + .5) % 1 + 1) % 1 - .5), .24, .36)
      const pale = C('#f2bd62'), brown = C('#a4571b'), deep = C('#d18a35')
      for (let i = 0; i < p.count; i++) {
        let x = p.getX(i), z = p.getZ(i), y = p.getY(i)
        const top = Math.max(ridge(x + .275), ridge(z + .275)), edge = Math.max(Math.abs(x), Math.abs(z)) / (size / 2), rise = Math.max(top, step(edge, .93, .97)) * (1 - step(edge, .965, 1) * .45)
        const c = mix(mix(deep, brown, step(field(x, y, z, 1.8, 4, 3), -.2, .7) * .7), pale, y < .2 ? .35 : (1 - rise) * .5)
        if (Math.abs(y) > .2) y = Math.sign(y) * (.08 + .24 * rise)
        const corner = Math.hypot(Math.max(0, Math.abs(x) - 1.25), Math.max(0, Math.abs(z) - 1.25))
        if (corner > .4) { const f = .4 / corner; x = Math.sign(x) * (1.25 + (Math.abs(x) - 1.25) * f); z = Math.sign(z) * (1.25 + (Math.abs(z) - 1.25) * f) }
        p.setXYZ(i, x, y + .02 * field(x, 0, z, 1, 2), z)
        tint.push(c.r, c.g, c.b)
      }
      g.setAttribute('color', new THREE.Float32BufferAttribute(tint, 3))
      g.computeVertexNormals()
      return g
    }, painted('waffle', .6, .12, 1.4))
  }

  // ——— meat and crust
  const kinds = {
    beef: ['#5f2f18', '#96552f', '#2c1208', .24, 4], chicken: ['#cf8a3e', '#eebf78', '#7a3c14', .22, 4], shashlik: ['#74361a', '#ad6232', '#1f0d07', .13, 4], stew: ['#7a3d20', '#b06a3e', '#4c2110', .34, 4]
  }
  function chunk(kind, i) {
    const variant = i % 4
    return shape('chunk' + kind + variant, () => {
      const [base, light, char, rough, octaves] = kinds[kind], a = C(base), b = C(light), c = C(char), square = kind === 'shashlik' ? 5 : 2.6
      return sheet(n(26), n(34), (u, v) => {
        const p = u * Math.PI, q = v * TAU, dx = Math.sin(p) * Math.cos(q), dy = Math.cos(p), dz = Math.sin(p) * Math.sin(q)
        const r = (Math.abs(dx) ** square + Math.abs(dy) ** square + Math.abs(dz) ** square) ** (-1 / square) * (1 + field(dx, dy, dz, 1.6, variant * 5 + 2, octaves) * rough * 1.8)
        const shade = field(dx, dy, dz, 2.4, variant + 20, 3)
        return [dx * r * .46, dy * r * .36, dz * r * .4, mix(mix(a, b, step(shade, -.4, .5)), c, step(r, .98, 1.3) * .55 + step(shade, .35, .7) * .4)]
      })
    }, meat())
  }
  function tender(i, length = 2.4) {
    const variant = i % 3
    return shape('tender' + variant + length, () => {
      const gold = C('#e09a3a'), pale = C('#f6c977'), brown = C('#a3561a')
      return sweep(n(64), n(40), (t) => [t * length / 2, .12 * Math.sin(t * 2.2 + variant * 2) * length / 2], (t, a) => {
        const x = t * length / 2, y = Math.cos(a), z = Math.sin(a)
        return cap(t, 3.4) * (.36 + .06 * Math.sin(t * 3 + variant * 2)) * (1 + field(x, y * .5, z * .5, 3.4, variant * 3 + 1, 4) * .34)
      }, (t, a, x, y, z) => { const k = field(x, y, z, 4.6, variant + 7, 3); return mix(mix(gold, pale, step(k, 0, .6)), brown, step(-k, .1, .7) * .8) }, 1.25)
    }, crust())
  }
  function wing(i) {
    const variant = i % 3
    return shape('wing' + variant, () => {
      const glaze = C('#c4591a'), gold = C('#e39a3d'), dark = C('#6b2409')
      return sweep(n(60), n(36), (t) => [t * .98, .42 * (1 - t * t) * (variant === 1 ? 1.3 : .8)], (t, a) => {
        const thick = lerp(.6, .25, step(t, -.7, .6)) + .16 * step(t, .55, .85)
        return cap(t, 5) * thick * (1 + field(t * 1.2, Math.cos(a) * .5, Math.sin(a) * .5, 2.8, variant + 2, 3) * .24)
      }, (t, a, x, y, z) => { const k = field(x, y, z, 2.6, variant + 5, 3); return mix(mix(glaze, gold, step(k, -.1, .6)), dark, step(-k, .25, .75) * .8) }, .85)
    }, painted('wing', .3, .6, 2.4))
  }
  function sausage(length = 6, r = .43) {
    return shape('sausage' + length + r, () => {
      const red = C('#b03c1c'), deep = C('#7c1f0e'), char = C('#2a0c05')
      return sweep(n(90), n(36), (t) => { const x = t * length / 2; return [x, .03 * x * x] }, (t) => r * cap(t, 12) * (1 + .02 * Math.sin(t * 9)), (t, a, x, y, z) => {
        const cut = Math.abs(((x * 1.5 + z * 1.1) % 1 + 1) % 1 - .5)
        return mix(mix(red, deep, step(field(x, y, z, 1.6, 22, 3), -.2, .5)), char, (1 - step(cut, .05, .12)) * step(Math.cos(a), .35, .7) * .75)
      })
    }, painted('sausage', .26, .7, .6))
  }

  // ——— greens and vegetables
  function frill(length = 4.8) {
    return shape('frill' + length, () => {
      const pale = C('#e4ee9c'), green = C('#7fb92a'), dark = C('#3a8010')
      return sheet(n(14), n(230), (w, v) => {
        const x = (v - .5) * length, e = step(w, .3, 1), a = x * 6.4 + field(x, 0, 0, 1.1, 3) * 3, b = x * 19 + field(x, 1, 0, 1.4, 4) * 5
        return [x + Math.sin(2 * a) * .05 * e, .62 * step(w, 0, .55) + (Math.sin(a) * .11 + Math.sin(b) * .05 + .07) * e + .025 * x * x, .36 * step(w, .3, 1) + (Math.cos(a) * .09 + Math.cos(b) * .04) * e, mix(mix(pale, green, step(w + field(x, w, 0, 4, 5, 2) * .2, .3, .75)), dark, step(w, .85, 1.1) * .7)]
      }, false)
    }, leaf())
  }
  function leafy(i) {
    const variant = i % 2
    return shape('leafy' + variant, () => {
      const pale = C('#dbe88c'), green = C('#5f9f22')
      return sheet(n(16), n(60), (u, v) => {
        const a = v * TAU, r = u * (.85 + .1 * Math.sin(a * 3 + variant)), e = u * u
        return [Math.cos(a) * r, (.12 * Math.sin(a * 9 + variant) + .06 * Math.sin(a * 21)) * e + .18 * u * Math.sin(a * 2 + variant), Math.sin(a) * r * .8, mix(pale, green, step(u, .2, .9))]
      })
    }, leaf())
  }
  function mint(i) {
    return shape('mint' + i % 2, () => {
      const green = C('#2f9a35'), light = C('#7fd25a')
      return sheet(18, 13, (u, v) => {
        const w = (v - .5) * 2, wide = .3 * Math.sin(u * Math.PI) ** .7 * (1 + .1 * Math.sin(u * 40)), x = u * .95
        return [x, .22 * Math.sin(u * 2.6) - .1 * Math.abs(w) + .03 * Math.sin(u * 26) * Math.abs(w), w * wide, mix(light, green, Math.abs(w) * .7 + .2 * Math.sin(u * 26))]
      }, false)
    }, leaf())
  }
  const tones = { carrot: ['#ff8a1c', '#dd5f04'], red: ['#e0261a', '#a30f0a'], green: ['#58b030', '#2c7a18'], yellow: ['#ffc62a', '#e89406'], onion: ['#f8e6ee', '#c46a9c'], cabbage: ['#efe9c0', '#c5d27c'], burnt: ['#c07a2c', '#6e3510'] }
  function pepper(kind, i) {
    const variant = i % 3
    return shape('pepper' + kind + variant, () => {
      const [a, b] = tones[kind].map(C)
      return sweep(n(22), 12, (t) => [t * .8, .3 * (1 - t * t) * (variant - .6)], (t, q) => cap(t, 8) * (Math.abs(Math.cos(q)) > .5 ? .07 : .13), (t, q) => mix(a, b, Math.cos(q) < 0 ? .8 : .1), 1.4)
    }, wet())
  }
  // Many thin shreds in one mesh: `where(i)` gives the middle of each, `lie` keeps them flat.
  function shreds(key, kind, count, where, long = .5, thick = .04) {
    return shape(key, () => {
      const [a, b] = tones[kind].map(C)
      return mergeGeometries(Array.from({ length: n(count) }, (_, i) => {
        const [x, y, z] = where(i), turn = noise(i, 4.1) * TAU, bend = (noise(i, 6.7) - .5) * 2, size = long * (.6 + noise(i, 2.3) * .8)
        const curve = new THREE.CatmullRomCurve3([-1, -.4, .4, 1].map((t) => new THREE.Vector3(x + Math.cos(turn + t * bend) * t * size, y + .1 * Math.sin(t * 3 + i), z + Math.sin(turn + t * bend) * t * size * .5)))
        const g = new THREE.TubeGeometry(curve, 8, thick, 5), c = mix(a, b, noise(i, 8.8)), tint = []
        for (let k = 0; k < g.attributes.position.count; k++) tint.push(c.r, c.g, c.b)
        g.setAttribute('color', new THREE.Float32BufferAttribute(tint, 3))
        return g
      }))
    }, wet())
  }
  const jalapeno = () => shape('jalapeno', () => {
    const skin = C('#2f7d18'), pale = C('#cfe58a')
    return sheet(14, 40, (u, v) => {
      const a = u * TAU, b = v * TAU, r = .25 + Math.cos(a) * .085
      return [Math.cos(b) * r, Math.sin(a) * .06, Math.sin(b) * r, mix(pale, skin, step(Math.cos(a), .1, .7))]
    })
  }, wet())
  function bacon(i, length = 2.6) {
    const variant = i % 2
    return shape('bacon' + variant + length, () => {
      const lean = C('#8f2412'), fat = C('#f0b98a'), dark = C('#4d1008')
      return sheet(12, n(70), (u, v) => {
        const x = (v - .5) * length, z = (u - .5) * .62, stripe = Math.sin(u * 13 + Math.sin(x * 2 + variant) * .8)
        return [x, .1 * Math.sin(x * 5.5 + variant * 2) + .03 * Math.sin(x * 11 + u * 3), z + .05 * Math.sin(x * 3), mix(mix(lean, fat, step(stripe, .25, .6)), dark, step(field(x, 0, z, 2.4, 9, 2), .3, .7) * .6)]
      }, false)
    }, painted('bacon', .34, .5, 2))
  }
  function wedge(i) {
    const variant = i % 3
    return shape('wedge' + variant, () => {
      const gold = C('#f5ab30'), pale = C('#ffd670'), skin = C('#b0662a'), spice = C('#a83a12')
      return sheet(n(40), n(30), (u, v) => {
        const t = -Math.cos(u * Math.PI), x = t * 1.25, r = cap(t, 2.3) * .74, bend = .16 * t * t
        // Around the cut: along one flat side, over the skin, back along the other.
        const k = v * 3, a = k < 1 ? -.62 : k < 2 ? lerp(-.62, .62, k - 1) : .62, d = k < 1 ? k : k < 2 ? 1 : 3 - k
        const y = Math.cos(a) * d * r, z = Math.sin(a) * d * r, dots = field(x, y, z, 6, variant, 3), bump = 1 + field(x, y, z, 2.2, variant + 3, 2) * .06
        return [x, -(y * bump) + bend + .3, z * bump, mix(mix(mix(gold, pale, step(1 - d, .1, .7)), skin, k > 1 && k < 2 ? .85 : step(d, .9, 1) * .5), spice, step(dots, .4, .6) * .7)]
      })
    }, painted('wedge', .52, .2, 2))
  }
  function mushroom(i) {
    return shape('mushroom', () => {
      const s = new THREE.Shape()
      s.moveTo(-.12, -.42); s.lineTo(.12, -.42); s.lineTo(.1, -.02); s.quadraticCurveTo(.48, -.12, .46, .08); s.quadraticCurveTo(.4, .42, 0, .42); s.quadraticCurveTo(-.4, .42, -.46, .08); s.quadraticCurveTo(-.48, -.12, -.1, -.02); s.closePath()
      return new THREE.ExtrudeGeometry(s, { depth: .07, bevelEnabled: true, bevelSize: .03, bevelThickness: .03, bevelSegments: 2, curveSegments: 10 })
    }, look('mushroom' + i % 2, { color: i % 2 ? '#dcb98a' : '#e8cda2', roughness: .5, clearcoat: .3, bumpMap: grain, bumpScale: 1 }))
  }

  // ——— sauce, cheese
  const sauces = { ketchup: '#b80d05', mayo: '#fff3d6', mustard: '#f0a80a', chocolate: '#32140a', house: '#ffe2a6', bbq: '#4a1407', chipotle: '#ee6f22', cheese: '#ffab12', nutella: '#5b2c14', cream: '#fdf0d2' }
  const syrup = (kind) => look('sauce-' + kind, { color: sauces[kind], roughness: .16, clearcoat: .8, clearcoatRoughness: .06 })
  function drizzle(kind, points, r = .07) {
    return mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))), n(points.length * 7), r, 10), syrup(kind))
  }
  const zigzag = (kind, top, phase = 0, long = 4.7, wide = .3) => drizzle(kind, Array.from({ length: 44 }, (_, i) => {
    const x = (i / 43 - .5) * long
    return [x, top + .03 * x * x - Math.abs(Math.sin(x * 5.2 + phase)) * .07, Math.sin(x * 5.2 + phase) * wide]
  }))
  // A puddle that runs over the edge of what lies under it.
  function pour(kind, radius, edge, drop = .7) {
    return mesh(sheet(n(30), n(120), (u, v) => {
      const a = v * TAU, r = u * radius * (1 + .1 * Math.sin(a * 3 + 1) + .13 * Math.sin(a * 5) + .07 * Math.sin(a * 8 + 2)), over = Math.max(0, r - edge)
      const flat = Math.min(r, edge + over * .25)
      return [Math.cos(a) * flat, .1 * (1 - u ** 6) - over * drop * 2.4, Math.sin(a) * flat, C('#fff')]
    }), syrup(kind))
  }
  function melt(length = 4.4) {
    return shape('melt' + length, () => sheet(n(24), n(90), (u, v) => {
      const x = (v - .5) * length, z = (u - .5) * 1.35, side = Math.abs(u - .5) * 2
      return [x, .5 - .42 * side ** 2.6 * (1 + .5 * Math.sin(x * 3.3 + (u > .5 ? 1 : 3))) + .03 * x * x + .02 * Math.sin(x * 7), z, C('#fff')]
    }, false), look('melt', { color: '#fba200', roughness: .36, clearcoat: .3, clearcoatRoughness: .2, envMapIntensity: .6 }))
  }
  // Corner piece of a cheese slice for sandwiches.
  const slab = (half) => shape('slab' + half, () => {
    const s = new THREE.Shape(); s.moveTo(-half, 0); s.lineTo(half, 0); s.lineTo(0, half)
    return new THREE.ExtrudeGeometry(s, { depth: .05, bevelEnabled: true, bevelSize: .02, bevelThickness: .02, bevelSegments: 2 }).rotateX(-Math.PI / 2)
  }, look('melt', { color: '#fba200' }))

  // ——— noodles
  function noodles(bundle, kind, radius = 1.75, base = .75) {
    const [a, b] = { udon: ['#eec27a', '#c98a3e'], cream: ['#fbeac0', '#efd08c'] }[kind].map(C)
    return shape('noodles' + bundle + kind, () => mergeGeometries(Array.from({ length: n(15) }, (_, i) => {
      const k = bundle * 31 + i, start = noise(k, 3.3) * TAU, points = []
      const cx = Math.cos(start) * radius * .42 * noise(k, 9.1), cz = Math.sin(start) * radius * .42 * noise(k, 9.1), loop = radius * (.3 + noise(k, 5.5) * .36), lift = noise(k, 7.9) * .22
      for (let s = 0; s < 9; s++) {
        const q = start + s * (.55 + noise(k, 2.1) * .3), x = cx + Math.cos(q) * loop, z = cz + Math.sin(q) * loop * (.75 + noise(k, 4.4) * .4), d = Math.min(1, Math.hypot(x, z) / radius)
        points.push(new THREE.Vector3(x, base + .85 * (1 - d * d) + lift + .08 * Math.sin(s * 2 + k), z))
      }
      const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), n(44), kind === 'cream' ? .07 : .085, 7), c = mix(a, b, noise(k, 6.1)), tint = []
      for (let t = 0; t < g.attributes.position.count; t++) tint.push(c.r, c.g, c.b)
      g.setAttribute('color', new THREE.Float32BufferAttribute(tint, 3))
      return g
    })), painted('noodle', .3, .55))
  }

  // ——— fruit
  const face = (key, draw) => keep(shapes, 'face-' + key, () => canvasTexture(256, draw))
  function slice(kind, radius = .62) {
    const [rind, pith, flesh, vein] = { lime: ['#3f8f1c', '#e9f3c0', '#a5d24a', '#eaf6c4'], orange: ['#f07a0a', '#ffe6b8', '#ff9a1e', '#ffd68a'], banana: ['#f3dc92', '#f6e3a6', '#f9ecc0', '#d9b766'] }[kind]
    const map = face(kind, (pen, size) => {
      const c = size / 2
      pen.fillStyle = rind; pen.fillRect(0, 0, size, size)
      pen.fillStyle = pith; pen.beginPath(); pen.arc(c, c, c * .92, 0, 7); pen.fill()
      if (kind === 'banana') {
        pen.fillStyle = flesh; pen.beginPath(); pen.arc(c, c, c * .8, 0, 7); pen.fill()
        pen.fillStyle = vein; for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; pen.beginPath(); pen.ellipse(c + Math.cos(a) * 26, c + Math.sin(a) * 26, 9, 4, a, 0, 7); pen.fill() }
      } else for (let i = 0; i < 9; i++) {
        const a = i / 9 * TAU, b = a + TAU / 9 - .1
        pen.fillStyle = flesh; pen.beginPath(); pen.moveTo(c + Math.cos((a + b) / 2) * 12, c + Math.sin((a + b) / 2) * 12); pen.arc(c, c, c * .82, a, b); pen.fill()
        pen.strokeStyle = vein + '99'; pen.lineWidth = 2; for (let k = 1; k < 5; k++) { const q = lerp(a, b, k / 5); pen.beginPath(); pen.moveTo(c + Math.cos(q) * 34, c + Math.sin(q) * 34); pen.lineTo(c + Math.cos(q) * c * .74, c + Math.sin(q) * c * .74); pen.stroke() }
      }
    })
    const side = look('rind-' + kind, { color: rind, roughness: .4, clearcoat: .4 }), front = look('slice-' + kind, { map, roughness: .28, clearcoat: .6, clearcoatRoughness: .12 })
    return shape('slice' + radius, () => new THREE.CylinderGeometry(radius, radius, .16, 40), [side, front, front])
  }
  function strawberry() {
    const berry = new THREE.Group()
    berry.add(shape('strawberry', () => {
      const red = C('#e0182a'), deep = C('#a80a18'), seed = C('#ffdf7a')
      return sheet(n(44), n(48), (u, v) => {
        const a = v * TAU, r = .5 * Math.sin(Math.PI * u ** .72) ** .75 * (1 - u * .12), row = u * 9, col = v * 14 + (Math.floor(row) % 2) * .5
        const dot = 1 - step(Math.hypot((row % 1 - .5) * 1.1, (col % 1 - .5) * 1.7), .14, .3), y = .45 - u * 1.15
        return [Math.cos(a) * r * (1 - dot * .05), y, Math.sin(a) * r * (1 - dot * .05), mix(mix(red, deep, field(Math.cos(a), y, Math.sin(a), 1.5, 3) * .5), seed, dot * step(Math.sin(u * Math.PI), .25, .5))]
      })
    }, wet()))
    for (let i = 0; i < 6; i++) { const l = mint(i); l.scale.setScalar(.42); l.position.y = .4; l.rotation.set(0, i / 6 * TAU, -.25, 'YXZ'); berry.add(l) }
    return berry
  }
  const raspberry = () => shape('raspberry', () => mergeGeometries(Array.from({ length: 46 }, (_, i) => {
    const y = 1 - i / 45 * 1.7, a = i * 2.4, r = Math.sqrt(Math.max(.05, 1 - y * y * .9)) * .27
    return new THREE.SphereGeometry(.1, 10, 8).translate(Math.cos(a) * r, y * .34, Math.sin(a) * r)
  })), look('raspberry', { color: '#d0144a', roughness: .3, clearcoat: .6 }))
  const blueberry = (i) => shape('blueberry', () => new THREE.SphereGeometry(.24, 24, 18), look('blue' + i % 2, { color: i % 2 ? '#2a2f6e' : '#5a1238', roughness: .45, clearcoat: .3 }))

  // ——— dishes and packaging
  const plate = (radius = 2.6, colour = '#fff6e6') => lathe([[0, 0], [radius * .6, 0], [radius * .7, .06], [radius, .3], [radius * 1.01, .36], [radius * .97, .37], [radius * .7, .14], [0, .1]], 72, look('china' + colour, { color: colour, roughness: .22, clearcoat: .8, clearcoatRoughness: .1 }))
  function bowl(colour = '#1b1917') {
    const group = new THREE.Group()
    group.add(lathe([[0, 0], [.85, 0], [.9, .14], [1.5, .5], [2, 1.1], [2.12, 1.5], [2.04, 1.52], [1.9, 1.14], [1.4, .62], [0, .4]], 80, look('bowl' + colour, { color: colour, roughness: .25, clearcoat: .9, clearcoatRoughness: .1 })))
    const ring = mesh(new THREE.TorusGeometry(2.08, .05, 10, 90), look('gilt', { color: '#ffc400', roughness: .3, clearcoat: .6 }))
    ring.rotation.x = Math.PI / 2; ring.position.y = 1.51
    group.add(ring)
    return group
  }
  const print = wordTexture()
  function curvedWord(top, bottom, height, y, spread = .62) {
    const word = new THREE.Mesh(new THREE.CylinderGeometry(top, bottom, height, 24, 1, true, -spread, spread * 2), look('print', { map: print, transparent: true, roughness: .6, side: THREE.FrontSide }))
    word.position.y = y
    return word
  }
  const card = (colour) => look('card' + colour, { color: colour, roughness: .6, clearcoat: .08 })
  function bucket(height = 1.7, low = 1.25, high = 1.6) {
    const group = new THREE.Group(), at = (y) => lerp(low, high, y / height)
    group.add(lathe([[0, .04], [low - .02, .04], [low, 0], [high, height], [high + .06, height + .02], [high + .06, height + .1], [high - .04, height + .08], [low - .05, .1], [0, .1]], 80, card('#d3200f')))
    const band = lathe([[at(.12) + .006, .12], [at(.24) + .006, .24]], 80, card('#fff4e2'))
    const tall = Math.min(.8, height * .5), mid = height * .58
    group.add(band, curvedWord(at(mid + tall / 2) + .012, at(mid - tall / 2) + .012, tall, mid, tall * 1.33 / at(mid)))
    return group
  }
  function sleeve(height, radius) {
    const group = new THREE.Group()
    group.add(mesh(sheet(8, n(80), (u, v) => {
      const a = v * TAU, top = height * (.86 + .14 * Math.cos(a + .6)), y = u * top, r = radius * (.68 + .38 * step(y, 0, .7))
      return [Math.sin(a) * r, y, Math.cos(a) * r, C('#fff')]
    }), card('#d3200f')), curvedWord(radius * 1.09, radius * 1.09, .62, height * .5, .78))
    return group
  }

  // ——— drinks
  function glass() {
    const cup = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [.86, 0], [.92, .06], [1.16, 4], [1.18, 4.05], [1.13, 4.05], [.87, .22], [0, .18]].map(([x, y]) => new THREE.Vector2(x, y)), 64), look('glass', { color: '#ffffff', transparent: true, opacity: .13, roughness: .04, clearcoat: 1, clearcoatRoughness: .03, envMapIntensity: 2, depthWrite: false }))
    cup.renderOrder = 4
    return cup
  }
  function liquid(low, high) {
    const a = C(low), b = C(high), g = new THREE.CylinderGeometry(1.085, .87, 3.1, 56, 20), p = g.attributes.position, tint = []
    for (let i = 0; i < p.count; i++) { const c = mix(a, b, step(p.getY(i) / 3.1 + .5, .05, .85)); tint.push(c.r, c.g, c.b) }
    g.setAttribute('color', new THREE.Float32BufferAttribute(tint, 3))
    g.translate(0, 1.76, 0)
    const drink = mesh(g, look('liquid', { vertexColors: true, transparent: true, opacity: .84, roughness: .2, clearcoat: .3, side: THREE.FrontSide, depthWrite: false }))
    drink.renderOrder = 2
    return drink
  }
  const ice = () => shape('ice', () => new RoundedBoxGeometry(.72, .72, .72, 4, .12), look('ice', { color: '#eefaff', transparent: true, opacity: .55, roughness: .08, clearcoat: 1, envMapIntensity: 2, side: THREE.FrontSide }))
  const bubbles = () => {
    const group = new THREE.InstancedMesh(new THREE.SphereGeometry(.045, 8, 6), look('bubble', { color: '#fff', roughness: .1, clearcoat: 1 }), 46), matrix = new THREE.Matrix4()
    for (let i = 0; i < 46; i++) { const a = noise(i, 3.7) * TAU, y = .35 + noise(i, 8.1) * 2.8; group.setMatrixAt(i, matrix.makeTranslation(Math.cos(a) * lerp(.84, 1.04, y / 3.2), y, Math.sin(a) * lerp(.84, 1.04, y / 3.2))) }
    return group
  }
  function rod(length, r, colour, r2 = r) {
    return mesh(new THREE.CylinderGeometry(r, r2, length, 14), look('rod' + colour, { color: colour, roughness: .4, clearcoat: .4 }))
  }

  return {
    mesh, loaf, toast, flatbread, waffle, chunk, tender, wing, sausage, frill, leafy, mint, pepper, shreds, jalapeno, bacon, wedge, mushroom, drizzle, zigzag, pour, melt, slab, noodles,
    sauces, slice, strawberry, raspberry, blueberry, plate, bowl, bucket, sleeve, glass, liquid, ice, bubbles, rod, look,
    dispose() {
      for (const item of [...looks.values(), ...shapes.values(), ...textures, print]) item.dispose?.()
    }
  }
}
