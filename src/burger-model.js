// The cheeseburger modelled in Blender (blender/burger.py), exported by blender/export_web.py.
// Every part is a grid of points; faces, normals and texture coordinates are rebuilt here.
import * as THREE from 'three'
import { gloss, isCompact, isWeak } from './device'
import { loaderStep } from './loader'
import { shared } from './shared-geometry'

const folder = '/models/'
const color = (hex) => new THREE.Color(hex)
let asset

// Decoded off the main thread; older browsers take the plain way.
async function loadImage(url) {
  try {
    const response = await fetch(url)
    if (!response.ok) throw new Error(url)
    return await createImageBitmap(await response.blob(), { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' })
  } catch { return new THREE.ImageLoader().loadAsync(url) }
}

// One download shared by every scene; a failed one can be retried.
export function loadBurger() {
  let ready = 0
  // Phones get the big textures at half size, a quarter of the memory.
  const place = (name) => folder + (isCompact() && /^(bun|base|patty)/.test(name) ? 'lite/' : '') + name + '.webp'
  const count = (promise) => promise.then((value) => { loaderStep(.45 + ++ready / 11 * .45); return value })
  asset ??= Promise.all([
    fetch(folder + 'burger.bin').then((response) => {
      if (!response.ok || response.headers.get('content-type')?.includes('html')) throw new Error('burger.bin is missing')
      return response.arrayBuffer()
    }),
    ...['bun', 'base', 'patty', 'tomato', 'pickle'].flatMap((name) => [name, name + '-normal']).map((name) => loadImage(place(name)).then((image) => [name, image]))
  ].map(count)).then(([data, ...images]) => {
    const size = new DataView(data).getUint32(0, true)
    return { ...JSON.parse(new TextDecoder().decode(new Uint8Array(data, 4, size))), data, start: 4 + size, images: Object.fromEntries(images) }
  }).catch((error) => { asset = undefined; throw error })
  return asset
}

// `stride` thins the grid: 1 is full detail.
function partGeometry(source, name, stride) {
  const { rows, cols, at, colors, disc, seam } = source.parts[name]
  const points = new Int16Array(source.data, source.start + at, rows * cols * 3)
  const paint = colors && new Uint8Array(source.data, source.start + at + rows * cols * 6, rows * cols * 3)
  const keep = []
  for (let row = 0; row < rows; row++) {
    if (rows < 24 || row % stride === 0 || row === rows - 1 || row === seam || row === seam + 1) keep.push(row)
  }
  const around = Math.floor(cols / stride), count = keep.length * around
  const position = new Float32Array(count * 3), uv = disc && new Float32Array(count * 2), tint = paint && new Float32Array(count * 3)
  const index = [], tone = new THREE.Color()
  keep.forEach((row, r) => {
    for (let c = 0; c < around; c++) {
      const from = (row * cols + c * stride) * 3, to = r * around + c
      for (let k = 0; k < 3; k++) position[to * 3 + k] = points[from + k] * source.scale
      if (uv) {
        const angle = c * stride / cols * Math.PI * 2, [u, v, ru, rv] = disc[row]
        uv[to * 2] = u + ru * Math.cos(angle); uv[to * 2 + 1] = v + rv * Math.sin(angle)
      }
      if (paint) tone.setRGB(paint[from] / 255, paint[from + 1] / 255, paint[from + 2] / 255, THREE.SRGBColorSpace).toArray(tint, to * 3)
      if (r === keep.length - 1 || row === seam) continue
      const next = r * around + (c + 1) % around
      index.push(to, to + around, next, next, to + around, next + around)
    }
  })
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(position, 3))
  if (uv) geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
  if (tint) geometry.setAttribute('color', new THREE.BufferAttribute(tint, 3))
  geometry.setIndex(index)
  geometry.computeVertexNormals()

  // Points that share a place share a normal: the poles, and rows doubled for the texture.
  const normal = geometry.attributes.normal, sum = new THREE.Vector3(), one = new THREE.Vector3()
  const join = (list) => {
    sum.set(0, 0, 0)
    list.forEach((i) => sum.add(one.fromBufferAttribute(normal, i)))
    sum.normalize()
    list.forEach((i) => normal.setXYZ(i, sum.x, sum.y, sum.z))
  }
  const last = (keep.length - 1) * around, middle = keep.indexOf(seam) * around
  if (seam === -1) for (let c = 0; c < around; c++) join([c, last + c])
  else {
    const ring = Array.from({ length: around }, (_, c) => c)
    join(ring)
    if (name !== 'lettuce') join(ring.map((c) => last + c))
    if (seam) ring.forEach((c) => join([middle + c, middle + around + c]))
  }
  return geometry
}

function maps(source, name, strength) {
  const make = (key, space) => {
    const texture = new THREE.Texture(source.images[key])
    texture.flipY = !(typeof ImageBitmap !== 'undefined' && texture.image instanceof ImageBitmap) // bitmaps are flipped already
    texture.colorSpace = space
    texture.anisotropy = isWeak() ? 1 : 4
    texture.needsUpdate = true
    return texture
  }
  return { map: make(name, THREE.SRGBColorSpace), normalMap: make(name + '-normal', THREE.NoColorSpace), normalScale: new THREE.Vector2(strength, strength) }
}

function mesh(geometry, material) {
  const result = new THREE.Mesh(geometry, material)
  result.castShadow = result.receiveShadow = true
  return result
}

function scatter(places, make) {
  const group = new THREE.Group()
  places.forEach(([x, y, z, qx, qy, qz, qw], i) => {
    const item = make(i)
    item.position.set(x, y, z)
    item.quaternion.set(qx, qy, qz, qw)
    group.add(item)
  })
  return group
}

function seedGeometry(plain) {
  const geometry = new THREE.SphereGeometry(1, plain ? 6 : 10, plain ? 4 : 8)
  const position = geometry.attributes.position
  // Pointed at one end, flat, lying on the crust.
  for (let i = 0; i < position.count; i++) {
    const along = position.getY(i), taper = 1 - .19 * (along + 1)
    position.setXYZ(i, position.getX(i) * .05 * taper, position.getZ(i) * .027 * taper, along * -.086)
  }
  geometry.computeVertexNormals()
  return geometry
}

function sesame(places, plain) {
  const seeds = new THREE.InstancedMesh(seedGeometry(plain), new THREE.MeshStandardMaterial({ roughness: .45 }), places.length)
  const shades = ['#f8e6b8', '#f1d396', '#e6bc78'].map(color)
  const matrix = new THREE.Matrix4(), place = new THREE.Vector3(), turn = new THREE.Quaternion(), size = new THREE.Vector3()
  places.forEach(([x, y, z, qx, qy, qz, qw, s], i) => {
    seeds.setMatrixAt(i, matrix.compose(place.set(x, y, z), turn.set(qx, qy, qz, qw), size.setScalar(s)))
    seeds.setColorAt(i, shades[i * 7 % 3])
  })
  seeds.castShadow = seeds.receiveShadow = true
  return seeds
}

export function glowTexture(rgb) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 256
  const context = canvas.getContext('2d')
  const gradient = context.createRadialGradient(128, 128, 6, 128, 128, 128)
  gradient.addColorStop(0, 'rgba(' + rgb + ',1)')
  gradient.addColorStop(.45, 'rgba(' + rgb + ',.42)')
  gradient.addColorStop(1, 'rgba(' + rgb + ',0)')
  context.fillStyle = gradient
  context.fillRect(0, 0, 256, 256)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

// Each layer: assembled height, exploded height, and the stage beat that names it.
// `storeys` adds hidden patty and cheese pairs; `plain` skips parts that cannot be seen from afar.
export function createBurger(source, { stride = 1, storeys = 1, plain = false } = {}) {
  if (isWeak()) stride++
  const part = (name) => shared(name + stride, () => ({ geometry: partGeometry(source, name, stride) })).geometry
  const physical = (options) => new THREE.MeshPhysicalMaterial(gloss(options))

  const topBun = new THREE.Group()
  topBun.add(
    mesh(part('bun'), physical({ ...maps(source, 'bun', 1), roughness: .42, clearcoat: .4, clearcoatRoughness: .3, envMapIntensity: .9 })),
    sesame(source.seeds, plain)
  )
  const bottomBun = mesh(part('base'), physical({ ...maps(source, 'base', 1), roughness: .62, clearcoat: .06, clearcoatRoughness: .5 }))
  const sauce = mesh(part('sauce'), physical({ color: '#fff0cf', roughness: .22, clearcoat: .6, clearcoatRoughness: .12 }))

  // Drips would poke through the bun, so the sauce stays flat until the burger comes apart.
  const spread = new THREE.Group()
  const pour = (open) => sauce.scale.set(.9 + open * .1, .2 + open * .8, .9 + open * .1)
  spread.add(sauce)
  pour(0)

  const leaf = part('lettuce')
  const green = physical({ color: '#c3d6b4', vertexColors: true, side: THREE.DoubleSide, roughness: .45, clearcoat: .2, clearcoatRoughness: .35, emissive: '#1c3d05', emissiveIntensity: .25, envMapIntensity: .8 })
  const low = mesh(leaf, green), high = mesh(leaf, green), lettuce = new THREE.Group()
  high.position.y = .08
  high.rotation.y = 1.3
  high.scale.set(.94, 1, .94)
  lettuce.add(low, high)

  const meat = mesh(part('patty'), physical({ ...maps(source, 'patty', 1.1), roughness: .62, clearcoat: .22, clearcoatRoughness: .35 }))
  const turner = new THREE.Group()
  turner.add(meat)
  const slice = mesh(part('cheese'), physical({ color: '#fba200', roughness: .42, clearcoat: .2, clearcoatRoughness: .3, envMapIntensity: .6 }))

  const tomato = part('tomato'), pickle = part('pickle')
  const red = physical({ ...maps(source, 'tomato', 1), roughness: .24, clearcoat: .6, clearcoatRoughness: .1, envMapIntensity: .8 })
  const sour = physical({ ...maps(source, 'pickle', 1), roughness: .24, clearcoat: .6, clearcoatRoughness: .1 })
  const tomatoes = scatter(source.tomatoes, () => mesh(tomato, red))
  const pickles = scatter(source.pickles, () => mesh(pickle, sour))
  if (!plain) {
    const purple = physical({ color: '#eab4d2', vertexColors: true, roughness: .24, clearcoat: .5, clearcoatRoughness: .15 })
    pickles.add(scatter(source.onions, (i) => mesh(part('onion' + i), purple)))
  }

  const layers = [
    { chapter: '', y: 0, apart: -5.8, object: bottomBun },
    { chapter: 'greens', y: .47, apart: -.95, object: spread, pour },
    { chapter: 'greens', y: .66, apart: .1, object: lettuce },
    { chapter: 'patty', y: 1.01, apart: -3.95, object: turner },
    { chapter: 'cheese', y: 1.3, apart: -1.95, object: slice },
    { chapter: 'veg', y: 1.4, apart: 1.75, object: tomatoes },
    { chapter: 'veg', y: 1.4, apart: 2.65, object: pickles },
    { chapter: 'bun', y: 1.68, apart: 4.2, object: topBun }
  ]
  const group = new THREE.Group()
  for (const layer of layers) { layer.object.position.y = layer.y; group.add(layer.object) }
  const extras = Array.from({ length: storeys - 1 }, () => {
    const extra = new THREE.Group()
    const top = slice.clone()
    top.position.y = .29
    extra.add(meat.clone(), top)
    extra.visible = false
    group.add(extra)
    return extra
  })
  return { group, layers, extras, pattyMaterial: meat.material }
}

// Loose sesame that floats around the open burger.
export function createSeeds(count) {
  const seeds = new THREE.InstancedMesh(seedGeometry(false), new THREE.MeshStandardMaterial({ color: '#f7e2b0', roughness: .5 }), count)
  const spread = (i, k) => (Math.sin((i + 1) * k) * 43758.5453 % 1 + 1) % 1
  const flights = Array.from({ length: count }, (_, i) => {
    const angle = spread(i, 12.9898) * Math.PI * 2, reach = 2 + spread(i, 78.233) * 5
    return { x: Math.cos(angle) * reach, y: (spread(i, 37.719) - .5) * 11, z: Math.sin(angle) * reach * .7, spin: spread(i, 93.989) * 6, speed: .3 + spread(i, 26.651) * .9, size: .6 + spread(i, 51.137) * .9 }
  })
  seeds.frustumCulled = false
  return { seeds, flights }
}
