// Points are worked out once per visit. Every scene gets its own geometry object over the same arrays,
// so scenes can be thrown away one by one.
import * as THREE from 'three'

const made = new Map()
const same = (attribute) => new THREE.BufferAttribute(attribute.array, attribute.itemSize, attribute.normalized)
export function shared(key, build) {
  if (!made.has(key)) made.set(key, build())
  const { geometry: first, ...rest } = made.get(key), geometry = new THREE.BufferGeometry()
  for (const name in first.attributes) geometry.setAttribute(name, same(first.attributes[name]))
  for (const name in first.morphAttributes) geometry.morphAttributes[name] = first.morphAttributes[name].map(same)
  if (first.index) geometry.setIndex(same(first.index))
  return { ...rest, geometry }
}
