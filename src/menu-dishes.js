// Every dish of the menu in 3D, put together from its recipe in data.js.
// A recipe returns the parts in their places; the scene throws them apart and brings them back.
import * as THREE from 'three'
import { createBurger } from './burger-model'
import { createCola } from './cola'
import { createFries } from './fries'
import { TAU, noise } from './food-parts'

const put = (object, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) => {
  const holder = new THREE.Group()
  holder.add(object)
  holder.position.set(x, y, z); holder.rotation.set(rx, ry, rz); holder.scale.setScalar(s)
  return holder
}
const times = (count, make) => Array.from({ length: count }, (_, i) => make(i))

export function createKitchen(source, pantry, compact) {
  const p = pantry
  let burgerSet
  const pieces = () => (burgerSet ??= createBurger(source, { stride: compact ? 2 : 1 }).layers.map((layer) => {
    layer.object.traverse((part) => { if (part.geometry) part.geometry.userData.kept = true })
    return layer.object
  }))
  const tints = new Map()
  // The same part in another colour. A new material also tells the live view that this is a new ingredient.
  const tint = (object, name, options) => {
    object.traverse((part) => {
      if (!part.isMesh || part.isInstancedMesh) return
      const key = name + part.material.uuid
      if (!tints.has(key)) { const made = part.material.clone(); made.setValues(options); tints.set(key, made) }
      part.material = tints.get(key)
    })
    return object
  }
  // Toppings and heat of a guest's own build. `place(i, count, kind)` tells where a piece lies on this dish.
  function garnish({ toppings = [], heat }, place, size = 1) {
    const parts = [], row = (count, kind, make, scale) => { for (let i = 0; i < count; i++) parts.push(put(make(i), ...place(i, count, kind), scale * size)) }
    if (toppings.includes('pickles')) row(5, 0, (i) => { const one = copy(pieces()[6].children[i % 3]); one.quaternion.identity(); return one }, 1)
    if (toppings.includes('jalapenos')) row(6, 1, () => p.jalapeno(), 1.15)
    if (toppings.includes('onions')) row(4, 2, (k) => p.shreds('burnt' + k, 'burnt', 26, (i) => [(noise(i + k * 40, 3.7) - .5) * .7, noise(i, 5.9) * .16, (noise(i + k * 40, 8.3) - .5) * .7], .3, .05), 1)
    if (toppings.includes('bacon')) row(3, 3, (i) => p.bacon(i, 1.7), 1)
    if (heat === 'medium' || heat === 'hot') row(heat === 'hot' ? 9 : 3, 4, (i) => p.pepper('red', i), .5)
    return parts
  }
  const copy = (object) => { const twin = object.clone(); twin.position.set(0, 0, 0); return twin }

  // ——— burgers: the Blender model, layer by layer
  function burger({ extras = [], patties = 1, chicken = false, cheese = true, salad = true }) {
    const [base, spread, lettuce, meat, slice, tomatoes, pickles, bun] = pieces(), parts = [], up = .69 * (patties - 1)
    parts.push(put(copy(base)), put(copy(spread), 0, .47), put(copy(lettuce), 0, .66))
    for (let i = 0; i < patties; i++) {
      const patty = copy(meat)
      if (chicken) patty.traverse((part) => { if (part.isMesh) part.material = p.look('chicken-patty', { color: '#e39a3c', normalMap: part.material.normalMap, normalScale: new THREE.Vector2(1.5, 1.5), roughness: .6, clearcoat: .12 }) })
      parts.push(put(patty, 0, 1.01 + i * .69, 0, 0, i * 1.3))
      if (cheese) parts.push(put(copy(slice), 0, 1.3 + i * .69, 0, 0, i * .5))
    }
    if (salad) parts.push(put(copy(tomatoes), 0, 1.4 + up), put(copy(pickles), 0, 1.4 + up))
    else parts.push(put(p.zigzag('ketchup', 1.33 + up, 0, 2.6, 1), 0, 0, 0), put(p.zigzag('mayo', 1.36 + up, 1.6, 2.6, 1), 0, 0, 0, 0, 1.4))
    // Extras from the dish sheet lie right under the bun.
    const roof = (salad ? 1.68 : 1.44) + up
    if (extras.includes('cheese')) parts.push(put(tint(copy(slice), 'extra', {}), 0, roof - .1, 0, 0, .8))
    if (extras.includes('sauce')) parts.push(put(p.drizzle('house', times(40, (i) => { const a = i / 39 * TAU; return [Math.cos(a) * 1.42, roof + .02 - Math.max(0, Math.sin(i * 1.9)) * .3, Math.sin(a) * 1.42] }), .1)))
    parts.push(put(copy(bun), 0, roof + (extras.length ? .08 : 0)))
    return { parts, tilt: [.1, 0] }
  }
  const slices = (index, count, at) => times(count, (i) => { const set = pieces()[index]; const one = copy(set.children[i % (index === 6 ? 3 : set.children.length)]); one.quaternion.identity(); return put(one, ...at(i)) })

  // ——— hot dogs
  function hotdog({ own = {}, half = 2.75, sausages = 0, fill, count = 9, tenders = 0, lettuce = true, tomato = 0, pickle = 0, carrot, onion, cheese, sauces = ['ketchup', 'mayo'], lift = 0 }) {
    const parts = [put(p.loaf(half))], k = half / 2.75, long = 4.7 * k
    let top = .62 + lift
    if (lettuce) parts.push(put(p.frill(4.8 * k), 0, -.02, .58), put(p.frill(4.8 * k), 0, -.02, -.58, 0, Math.PI))
    if (sausages) {
      const r = sausages === 1 ? .43 : .36, spots = [[[.16, 0]], [[.2, .36], [.24, -.36]], [[.2, .38], [.22, -.38], [.74, 0]]][sausages - 1]
      spots.forEach(([y, z], i) => parts.push(put(p.sausage(6 * k - i * .12, r), 0, y, z)))
      top = [.62, .62, 1.12][sausages - 1]
    }
    for (let i = 0; i < tenders; i++) parts.push(put(p.tender(i, 2.3), (i - (tenders - 1) / 2) * 1.55, .3 + (i % 2) * .12, (i % 2 - .5) * .3, .3 * i, (noise(i, 3.1) - .5) * .5, (noise(i, 5.1) - .5) * .2))
    if (fill) {
      for (let i = 0; i < count; i++) {
        const row = Math.floor(i / 9), inRow = Math.min(9, count - row * 9), x = ((i % 9 + .5) / inRow - .5) * long
        parts.push(put(p.chunk(fill, i), x, .22 + row * .38 + noise(i, 4.7) * .16 + .03 * x * x, (noise(i, 7.7) - .5) * (.75 - row * .18), noise(i, 2.2) * 3, noise(i, 6.1) * 6, noise(i, 9.3) * 3, .98 + noise(i, 3.9) * .3))
      }
      top = .62 + Math.floor((count - 1) / 9) * .38
    }
    if (tenders) top = .72
    if (carrot) parts.push(put(p.shreds('carrot' + top + k, 'carrot', 90, (i) => { const x = (noise(i, 3.7) - .5) * long; return [x, top - .2 + noise(i, 5.9) * .24 + .03 * x * x, (noise(i, 8.3) - .5) * 1.1] })))
    if (cheese) parts.push(put(p.melt(4.4 * k), 0, top - .42))
    if (tomato) parts.push(...slices(5, tomato, (i) => { const x = ((i + .5) / tomato - .5) * long * .9; return [x, .62 + .03 * x * x, i % 2 ? -.62 : .62, i % 2 ? -1.05 : 1.05, 0, 0, .62] }))
    if (pickle) parts.push(...slices(6, pickle, (i) => { const x = ((i + .5) / pickle - .5) * long * .85; return [x, top + .05 + .03 * x * x, (i % 2 - .5) * .7, .5 * (i % 2 ? -1 : 1), 0, .2, .9] }))
    if (onion) parts.push(put(p.shreds('onion' + top + k, 'onion', 34, (i) => { const x = (noise(i, 6.7) - .5) * long; return [x, top + .04 + noise(i, 2.9) * .12 + .03 * x * x, (noise(i, 4.3) - .5) * .9] }, .32, .035)))
    sauces.forEach((kind, i) => parts.push(put(p.zigzag(kind, top + .12 + i * .04, i * Math.PI, long, .32))))
    parts.push(...garnish(own, (i, count, kind) => { const x = ((i + .5) / count - .5) * long * .86 + (kind - 2) * .09; return [x, top + .2 + kind * .035 + .03 * x * x, ((i + kind) % 2 - .5) * .56, .35 * ((i + kind) % 2 ? -1 : 1), noise(i, kind + 1.3) * 3, .1] }, .92))
    return { parts, tilt: [.42, .38] }
  }

  // ——— wraps
  function roll({ x = 0, z = 0, lean = 0, turn = 0, size = 1, fill, tender, tomato = 3, pepper, pickle, chips, own = {} }) {
    const height = 4.1, inner = [], radius = 1.02
    inner.push(put(p.flatbread(height, radius)), put(p.sleeve(2.3, radius * 1.09)))
    for (let i = 0; i < 4; i++) inner.push(put(p.leafy(i), Math.cos(i * 1.6) * .42, height - .02, Math.sin(i * 1.6) * .42, .5 * Math.sin(i * 1.6), i, -.5 * Math.cos(i * 1.6), .84))
    for (let i = 0; i < 7; i++) inner.push(put(tender ? p.tender(i, 1.3) : p.chunk(fill, i), Math.cos(i * 2.4) * .5 * (i ? 1 : 0), height + .12 + noise(i, 3.3) * .22, Math.sin(i * 2.4) * .5, noise(i, 2.2) * 2, noise(i, 6.1) * 6, tender ? 1.2 : noise(i, 9.3) * 2, tender ? .8 : 1.05))
    inner.push(...slices(5, tomato, (i) => [Math.cos(i * 2.1 + .7) * .6, height + .16, Math.sin(i * 2.1 + .7) * .6, 1.1 * Math.sin(i * 2.1 + .7), 0, -1.1 * Math.cos(i * 2.1 + .7), .52]))
    if (pickle) inner.push(...slices(6, 3, (i) => [Math.cos(i * 2.1 + 1.8) * .55, height + .3, Math.sin(i * 2.1 + 1.8) * .55, .7, 0, .4, .8]))
    if (pepper) inner.push(...times(5, (i) => put(p.pepper(['red', 'green', 'yellow'][i % 3], i), (noise(i, 3.9) - .5) * 1, height + .34, (noise(i, 8.4) - .5) * 1, .4, noise(i, 5.2) * 6, .4)))
    if (chips) inner.push(...times(6, (i) => put(p.wedge(i), Math.cos(i * 1.05) * .55, height + .28, Math.sin(i * 1.05) * .55, .4, i * 1.1, 1.1, .5)))
    inner.push(put(p.drizzle(own.sauce ?? (chips ? 'ketchup' : 'cream'), times(14, (i) => [Math.cos(i * 1.9) * .55 * (1 - i / 22), height + .42 + i * .012, Math.sin(i * 1.9) * .55 * (1 - i / 22)]), .06)))
    if (own.cheese === 'cheese') inner.push(put(p.melt(1.5), 0, height + .16, .12, .2, .4, 0, .92))
    inner.push(...garnish(own, (i, count, kind) => { const a = i / count * TAU + kind * 1.1, r = i % 2 ? .3 : .68; return [Math.cos(a) * r, height + .52 + (r < .5 ? .2 : 0), Math.sin(a) * r, .7 * Math.sin(a), a, -.7 * Math.cos(a)] }, .78))
    // The whole roll leans; every part keeps its own place in it.
    const frame = new THREE.Matrix4().compose(new THREE.Vector3(x, 0, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, turn, lean, 'ZYX')), new THREE.Vector3(size, size, size))
    for (const part of inner) { part.updateMatrix(); part.matrix.premultiply(frame).decompose(part.position, part.quaternion, part.scale) }
    return inner
  }

  // ——— sandwiches: two toasted triangles
  function sandwich({ fill, cheese, own = {} }) {
    const parts = []
    const half = (x, y, z, ry, rz) => {
      const inner = [put(p.toast(2)), put(p.frill(3.9), 0, .22, -.12, 0, 0, 0, .95)]
      for (let i = 0; i < 11; i++) { const piece = p.chunk(fill, i); piece.scale.set(1.15, .72, 1); inner.push(put(piece, i < 7 ? (i / 6 - .5) * 3 : ((i - 7) / 3 - .5) * 1.6, .55 + noise(i, 3.3) * .1, i < 7 ? -.24 - noise(i, 4.1) * .14 : -.95, 0, noise(i, 5.1) * 6, 0)) }
      if (cheese) inner.push(put(p.slab(2.12), 0, .84, .1), put(p.slab(2.08), 0, .3, .08))
      inner.push(...garnish(own, (i, count, kind) => [((i + .5) / count - .5) * 2.8 + (kind - 2) * .1, .82 + kind * .02, -.04 + (i % 2) * .08, .25, noise(i, kind + 2.1) * 3, 0], .82), put(p.drizzle(own.sauce ?? 'cream', times(16, (i) => [(i / 15 - .5) * 3.2, .82 + .05 * Math.sin(i * 2), -.12 + .07 * Math.sin(i * 1.7)]), .07)), put(p.toast(2), 0, .96))
      const frame = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, rz)), new THREE.Vector3(1, 1, 1))
      for (const part of inner) { part.updateMatrix(); part.matrix.premultiply(frame).decompose(part.position, part.quaternion, part.scale) }
      parts.push(...inner)
    }
    half(-.35, 0, .5, .1, 0)
    half(.45, 1.36, .2, -.32, .07)
    return { parts, tilt: [.24, .12] }
  }

  // ——— buckets
  function crown(own, high, wide) {
    const y = (r) => high - r * r * .42 / wide, parts = []
    if (own.cheese === 'cheese') parts.push(put(p.pour('cheese', wide * .86, wide * .6, .3), 0, high - .12))
    if (own.sauce) parts.push(put(p.drizzle(own.sauce, times(34, (i) => { const r = wide * .92 * Math.sin(i * .42), a = i * .31; return [Math.cos(a) * r, y(Math.abs(r)) + .1, Math.sin(a) * r] }), .075)))
    return [...parts, ...garnish(own, (i, count, kind) => { const a = i / count * TAU + kind * 1.3, r = wide * (i % 2 ? .4 : .8); return [Math.cos(a) * r, y(r) + .16 + kind * .02, Math.sin(a) * r, .5 * Math.sin(a), a, -.5 * Math.cos(a)] })]
  }
  function tub(make, count, size, tilt = .3, own) {
    const parts = [put(p.bucket())]
    for (let i = 0; i < count; i++) {
      const ring = i < 7 ? 0 : i < 12 ? 1 : 2, a = i * (ring ? 1.26 : .9) + ring, r = [1.02, .62, .15][ring]
      parts.push(put(make(i), Math.cos(a) * r, 1.62 + ring * .42 + noise(i, 3.3) * .15, Math.sin(a) * r, (noise(i, 5.5) - .5) * .9, -a + (noise(i, 2.7) - .5), .55 + (noise(i, 7.1) - .5) * .8, size))
    }
    if (own) parts.push(...crown(own, 2.86, 1.25))
    return { parts, tilt: [tilt, 0] }
  }
  function fries() {
    const made = createFries(compact)
    return { whole: made.group, parts: [], play: made.update, size: [3.4, 4.5], middle: [0, 1.95, 0], tilt: [.08, -.12] }
  }

  // ——— wok and pasta
  function wok({ own = {}, kind = 'udon', bowl, fill, peppers = [], carrot, onion, mushrooms = 0, sticks = true }) {
    const dome = (r) => 1.72 - r * r * .27, parts = [put(p.bowl(bowl))]
    for (let i = 0; i < 5; i++) parts.push(put(p.noodles(i, kind)))
    const scatter = (count, seed, make, size = 1) => { for (let i = 0; i < count; i++) { const a = (i / count + noise(i, seed) * .12) * TAU + seed, r = .35 + noise(i, seed + 2.2) * 1.15; parts.push(put(make(i), Math.cos(a) * r, dome(r) + .12, Math.sin(a) * r, (noise(i, 3.1) - .5), noise(i, 6.3) * 6, (noise(i, 9.9) - .5), size)) } }
    if (fill) scatter(13, 1.3, (i) => { const piece = p.chunk(fill, i); piece.scale.set(1.25, .5, .75); return piece }, .82)
    peppers.forEach((tone, k) => scatter(fill ? 4 : 6, 2.9 + k * 1.7, (i) => p.pepper(tone, i), .95))
    if (mushrooms) scatter(mushrooms, 5.1, (i) => { const m = p.mushroom(i); m.rotation.x = -1.1; return m }, 1.05)
    const over = (i, seed) => { const a = noise(i, seed) * TAU, r = noise(i, seed + 3) * 1.55; return [Math.cos(a) * r, dome(r) + .16, Math.sin(a) * r] }
    if (carrot) parts.push(put(p.shreds('wok-carrot', 'carrot', 44, (i) => over(i, 3.7), .42, .05)))
    if (onion) parts.push(put(p.shreds('wok-onion', 'onion', 30, (i) => over(i, 5.3), .4, .045)))
    if (kind === 'cream') parts.push(put(p.drizzle('cream', times(26, (i) => { const r = 1.3 * Math.sin(i * .5) * .9, a = i * .9; return [Math.cos(a) * r, dome(Math.abs(r)) + .1, Math.sin(a) * r] }), .06)), ...times(6, (i) => { const [x, y, z] = over(i, 8.8); return put(p.mint(i), x, y + .05, z, 0, i, 0, .4) }))
    parts.push(...garnish(own, (i, count, spot) => { const a = i / count * TAU + spot * 1.2, r = i % 2 ? .5 : 1.2; return [Math.cos(a) * r, dome(r) + .34, Math.sin(a) * r, .4 * Math.sin(a), a, -.4 * Math.cos(a)] }))
    if (sticks) parts.push(put(p.rod(5, .06, '#8f1c12', .035), 1.15, 2.25, .1, .25, 0, -1.02), put(p.rod(5, .06, '#8f1c12', .035), 1.2, 2.25, -.35, -.02, 0, -.98))
    return { parts, tilt: [.5, 0] }
  }

  // ——— waffles
  function waffles({ banana = 0, berries = 0, sauce = 'chocolate', plain }) {
    const top = 1.22, parts = [put(p.plate(2.9)), put(p.waffle(), 0, .5, 0, 0, .25), put(p.waffle(), .1, .98, 0, .02, .95), put(p.pour(sauce, 1.75, 1.45), .1, top, 0)]
    const ring = (count, make, start, r) => times(count, (i) => { const a = i / count * TAU + start; return make(i, .1 + Math.cos(a) * r, Math.sin(a) * r, a) })
    if (banana) parts.push(...ring(banana, (i, x, z, a) => put(p.slice('banana', .5), x, top + .3, z, .5 * Math.sin(a), 0, -.5 * Math.cos(a)), .2, 1.02))
    if (berries) parts.push(...ring(berries, (i, x, z, a) => put(p.strawberry(), x, top + .62, z, .5 * Math.sin(a) + Math.PI, a, .3, .95), banana ? 0 : .5, banana ? .3 : .8))
    if (!banana && !berries && !plain) {
      parts.push(put(p.pour('nutella', 1.05, 2), .1, top + .12, 0), put(p.pour('nutella', .7, 2), .1, top + .28, 0), put(p.pour('chocolate', .34, 2), .1, top + .42, 0))
      parts.push(...ring(9, (i, x, z) => { const cube = p.mesh(p.chocolate ??= new THREE.BoxGeometry(.42, .16, .42), p.look('bar', { color: '#3b190c', roughness: .3, clearcoat: .5 })); return put(cube, x, top + .3, z, .5 * noise(i, 3.3), i, .5) }, 0, 1.02))
    }
    parts.push(put(p.drizzle(sauce, times(30, (i) => { const x = (i / 29 - .5) * 2.7; return [x + .1, top + (banana || berries ? .62 : .5) + .16 * Math.cos(x * 1.4), Math.sin(i * 1.35) * 1] }), .045)))
    return { parts, tilt: [.62, .1] }
  }

  // ——— mojitos
  function mojito({ low, high, fruit, mint = 4, ice = 4 }) {
    const parts = [put(p.liquid(low, high)), put(p.bubbles()), put(p.glass())]
    const near = (i, count, y, r) => { const a = i / count * TAU + .5; return [Math.sin(a) * r, y, Math.cos(a) * r, a] }
    for (let i = 0; i < ice; i++) parts.push(put(p.ice(), Math.cos(i * 1.7) * .46, 3.32 + (i % 2) * .26, Math.sin(i * 1.7) * .46, i, i * 2, .5 * i, .92))
    const sliced = fruit === 'lime' || fruit === 'orange'
    for (let i = 0; i < 5; i++) {
      const [x, y, z, a] = near(i, 5, .75 + (i * 1.27 % 2.1), sliced ? .8 : .72)
      parts.push(sliced ? put(p.slice(fruit, .56), x, y, z, Math.PI / 2 - .1, 0, -a) : put(p[fruit](i), x, y, z, i, i * 2, 0, fruit === 'strawberry' ? .62 : .95))
    }
    if (sliced) parts.push(put(p.slice(fruit, .92), .98, 4.12, .2, Math.PI / 2, .2, .25))
    else parts.push(...times(3, (i) => put(p[fruit](i + 1), [-.45, .1, .5][i], 4.02 + (i === 1 ? .25 : 0), [.4, .62, .3][i], .4, i * 2, .3, fruit === 'strawberry' ? .8 : 1.15)))
    for (let i = 0; i < mint; i++) parts.push(put(p.mint(i), -.35, 3.95, -.1, .3 * i, i * 1.5 + 1.8, .75, 1.05))
    parts.push(put(p.rod(4.6, .085, '#fff4e2'), -.42, 3.05, -.3, -.06, 0, .17))
    return { parts, tilt: [.13, 0] }
  }

  // ——— the guest's own burger: only what was chosen, layer on layer
  function ownBurger({ base = 'double', bun = 'brioche', cheese = 'cheddar', sauce = 'house', ...own }) {
    const [bottom, spread, , meat, slice, , , top] = pieces(), parts = []
    const crust = (object) => bun === 'pretzel' ? tint(object, 'pretzel', { color: '#8c4a22', clearcoat: .9, clearcoatRoughness: .15 }) : object
    parts.push(put(crust(copy(bottom))), put(tint(copy(spread), 'own-' + sauce, { color: p.sauces[sauce] }), 0, .47))
    const cheeses = cheese === 'doublecheese' ? 2 : 1, count = base === 'double' ? 2 : 1
    let y = .8
    for (let i = 0; i < count; i++) {
      const patty = copy(meat)
      parts.push(put(base === 'smoky' ? tint(patty, 'smoky', { color: '#7d5a4c', clearcoat: .7 }) : patty, 0, y, 0, 0, i * 1.3))
      for (let k = 0; k < cheeses; k++) parts.push(put(cheese === 'pepperjack' ? tint(copy(slice), 'jack', { color: '#fff0b4' }) : copy(slice), 0, y + .29 + k * .07, 0, 0, i * .5 + k * .75))
      if (cheese === 'pepperjack') parts.push(put(p.shreds('flecks', 'red', 30, (i) => { const a = noise(i, 3.7) * TAU, r = Math.sqrt(noise(i, 5.3)) * 1.2; return [Math.cos(a) * r, .06, Math.sin(a) * r] }, .05, .025), 0, y + .33, 0, 0, i))
      y += .69 + (cheeses - 1) * .06
    }
    y -= .24
    parts.push(put(p.drizzle(sauce, times(40, (i) => { const x = (i / 39 - .5) * 2.7; return [x, y + .06, Math.sin(i * 1.15) * Math.sqrt(1.9 - x * x)] }), .08)))
    const extra = garnish(own, (i, amount, kind) => { const a = i / amount * TAU + kind * 1.25, r = kind === 3 ? .75 : i % 2 ? .75 : 1.2; return [Math.cos(a) * r, y + .1 + kind * .03, Math.sin(a) * r, .12, kind === 3 ? -a : a, 0] }, 1.05)
    parts.push(...extra)
    const lid = copy(top)
    lid.traverse((part) => { if (part.isInstancedMesh && bun === 'brioche') part.visible = false })
    const holder = put(crust(lid), 0, y + (extra.length ? .3 : .16))
    holder.userData.kind = bun
    parts.push(holder)
    return { parts, tilt: [.1, 0] }
  }
  const burgers = { 'cheeseburger': {}, 'double-cheeseburger': { patties: 2 }, 'triple-cheeseburger': { patties: 3 }, 'chicken-burger': { chicken: true, cheese: false, salad: false }, 'chicken-burger-double': { chicken: true, patties: 2 } }
  const own = {
    'custom-texas': ownBurger,
    'custom-hotdog': (c) => hotdog({ ...({ 'hotdog-two': { sausages: 2 }, 'hotdog-triple': { sausages: 3 }, 'hotdog-shashlik': { fill: 'shashlik', count: 9 } }[c.base] ?? { sausages: 1 }), lettuce: false, cheese: c.cheese === 'cheese', sauces: [c.sauce], own: c }),
    'custom-lavash': (c) => ({ parts: roll({ lean: -.2, turn: -.1, fill: c.base === 'shawarma' ? 'chicken' : 'beef', tomato: 0, own: c }), tilt: [.42, 0] }),
    'custom-sandwich': (c) => sandwich({ fill: c.base === 'sandwich-chicken' ? 'chicken' : 'beef', cheese: c.cheese === 'cheese', own: c }),
    'custom-side': (c) => {
      if (c.base === 'idaho') return tub((i) => p.wedge(i), 16, .82, .36, c)
      const box = createFries(compact)
      box.update(1, 0)
      return { parts: [put(box.group), ...crown(c, 3.5, .8)], tilt: [.2, -.12] }
    },
    'custom-snack': (c) => c.base === 'strips' ? tub((i) => p.tender(i, 2.4), 12, .8, .36, c) : tub((i) => p.wing(i), 13, .82, .36, c),
    'custom-wok': (c) => wok({ ...({ 'wok-beef': { fill: 'beef' }, 'wok-veggie': { peppers: ['red', 'green', 'yellow'] } }[c.base] ?? { fill: 'chicken' }), carrot: true, onion: true, own: c }),
    'custom-waffle': (c) => waffles({ sauce: c.base, banana: c.fruit === 'banana' ? 10 : c.fruit === 'both' ? 8 : 0, berries: c.fruit === 'strawberry' ? 6 : c.fruit === 'both' ? 3 : 0, plain: true }),
    'custom-mojito': (c) => mojito({ ...drinks[c.base], ice: { regular: 4, less: 2, none: 0 }[c.ice] })
  }
  const drinks = {
    'mojito-classic': { low: '#8fce1e', high: '#d9f29a', fruit: 'lime', mint: 6 }, 'mojito-orange': { low: '#ff5f00', high: '#ffb52e', fruit: 'orange' }, 'mojito-raspberry': { low: '#b8003a', high: '#ff5c86', fruit: 'raspberry' },
    'mojito-ocean': { low: '#0036c4', high: '#22c4ee', fruit: 'lime' }, 'mojito-berry': { low: '#3c0854', high: '#c44fae', fruit: 'blueberry' }, 'mojito-strawberry': { low: '#d6001c', high: '#ff7a6e', fruit: 'strawberry' }
  }

  const recipes = {
    ...Object.fromEntries(Object.entries(burgers).map(([id, how]) => [id, () => burger(how)])),
    'weekly-drop': () => {
      const { parts } = burger({ patties: 2 }), box = createFries(compact), cola = createCola(compact), play = (...now) => { box.update(...now); cola.update(...now) }
      play(1, 0)
      parts.forEach((part) => { part.position.x -= 2.3 })
      return { apart: play, parts: [...parts, put(box.group, 1.2, 0, -.1, 0, -.1, 0, 1.02), put(cola.group, 3.42, 0, .55, 0, -.08, 0, .74)], tilt: [.09, 0], size: [9.3, 5.3], middle: [-.2, 2.3, 0] }
    },
    'longer': () => hotdog({ tenders: 3, pickle: 5, onion: true }),
    'twister': () => ({ parts: [...roll({ x: -.95, lean: .2, turn: .2, size: .86, tender: true }), ...roll({ x: 1.05, z: -.5, lean: -.2, turn: -.3, size: .86, tender: true })], tilt: [.22, 0] }),
    'tushyonka-hotdog': () => hotdog({ fill: 'stew', count: 17, lettuce: false, tomato: 5, onion: true }),
    'tushyonka-mini': () => hotdog({ half: 1.95, fill: 'stew', count: 9, lettuce: false, sauces: ['ketchup'] }),
    'huggy': () => hotdog({ fill: 'beef', count: 15, tomato: 6, pickle: 5, onion: true, sauces: ['mayo'] }),
    'chicken-huggy': () => hotdog({ half: 2.1, fill: 'chicken', count: 9, tomato: 4, sauces: ['mayo'] }),
    'hotdog-classic': () => hotdog({ sausages: 1, pickle: 6 }), 'hotdog-double': () => hotdog({ sausages: 1, tomato: 6 }),
    'hotdog-two': () => hotdog({ sausages: 2, lettuce: false, carrot: true }), 'hotdog-triple': () => hotdog({ sausages: 3, lettuce: false, carrot: true }),
    'hotdog-signature': () => hotdog({ fill: 'stew', count: 9, lettuce: false, cheese: true, onion: true, sauces: ['mustard'] }),
    'hotdog-shashlik': () => hotdog({ fill: 'shashlik', count: 6, onion: true, lettuce: false, sauces: ['ketchup'] }), 'hotdog-shashlik-2': () => hotdog({ fill: 'shashlik', count: 12, onion: true, lettuce: false, sauces: ['ketchup'] }),
    'hotdog-shashlik-3': () => hotdog({ fill: 'shashlik', count: 18, onion: true, lettuce: false, sauces: ['ketchup'] }), 'hotdog-shashlik-4': () => hotdog({ fill: 'shashlik', count: 24, onion: true, lettuce: false, sauces: ['ketchup'] }),
    'lavash': () => ({ parts: roll({ lean: -.2, turn: -.1, fill: 'beef', chips: true }), tilt: [.26, 0] }),
    'shawarma': () => ({ parts: [...roll({ x: -.95, lean: .22, turn: .25, size: .86, fill: 'chicken', pepper: true, pickle: true }), ...roll({ x: 1.05, z: -.5, lean: -.18, turn: -.3, size: .86, fill: 'chicken', pepper: true })], tilt: [.24, 0] }),
    'sandwich-beef': () => sandwich({ fill: 'beef' }), 'sandwich-chicken': () => sandwich({ fill: 'chicken', cheese: true }),
    'fries': fries, 'idaho': () => tub((i) => p.wedge(i), 16, .82), 'wings': () => tub((i) => p.wing(i), 13, .82), 'strips': () => tub((i) => p.tender(i, 2.4), 12, .8),
    'alfredo': () => wok({ kind: 'cream', bowl: '#fff6e6', fill: 'chicken', mushrooms: 8, sticks: false }),
    'wok-veggie': () => wok({ peppers: ['red', 'green', 'yellow'], carrot: true, onion: true }), 'wok-chicken': () => wok({ fill: 'chicken', peppers: ['red', 'green'], carrot: true, onion: true }), 'wok-beef': () => wok({ fill: 'beef', peppers: ['red', 'yellow'], carrot: true, onion: true }),
    'waffle-mix': () => waffles({ banana: 8, berries: 3 }), 'waffle-banana': () => waffles({ banana: 10 }), 'waffle-strawberry': () => waffles({ berries: 6 }), 'waffle-chocolate': () => waffles({}),
    ...Object.fromEntries(Object.entries(drinks).map(([id, how]) => [id, () => mojito(how)]))
  }
  return {
    has: (id) => id in recipes,
    ids: Object.keys(recipes),
    cook: (id) => (recipes[id] ?? recipes.cheeseburger)(),
    // A line of the cart or a build in progress: `config` for the guest's own dish, `extras` for a burger.
    serve: ({ id, config, extras }) => own[id] ? own[id](config) : extras?.length && burgers[id] ? burger({ ...burgers[id], extras }) : (recipes[id] ?? recipes.cheeseburger)(),
    dispose() { for (const material of tints.values()) material.dispose() }
  }
}
