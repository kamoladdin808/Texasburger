// Closing scene: cheeseburgers drop into a pyramid. All of them share one set of geometry.
import * as THREE from 'three'
import { createBurger, loadBurger } from './burger-model'
import { createKit } from './scene-kit'

const { lerp, clamp } = THREE.MathUtils
const bounce = (t) => {
  if (t < .6) return 1 - (t / .6) ** 2
  const u = (t - .6) / .4
  return Math.sin(u * Math.PI) * .07 * (1 - u)
}

export async function preparePyramid() {
  const source = await loadBurger()
  return (canvas, options) => createPyramid(source, canvas, options)
}

function createPyramid(source, canvas, { compact, onLost }) {
  const rows = compact ? [3, 2, 1] : [4, 3, 2, 1]
  const kit = createKit(canvas, { compact, reach: 13, wallZ: -4 })
  const { scene, camera } = kit
  const { group: model, pattyMaterial } = createBurger(source, { stride: compact ? 4 : 3, plain: true })
  pattyMaterial.color.setRGB(.84, .8, .78)
  const pile = new THREE.Group()
  scene.add(pile)
  const burgers = []
  rows.forEach((count, row) => {
    for (let i = 0; i < count; i++) {
      const burger = burgers.length ? model.clone() : model
      burger.position.x = (i - (count - 1) / 2) * 4.05
      burger.userData = { y: row * 2.72, turn: burgers.length * 1.7, tilt: Math.sin(burgers.length * 7) * .035 }
      burgers.push(burger)
      pile.add(burger)
    }
  })
  const height = rows.length * 2.72
  const state = { target: 0, fill: 0, hop: 9, time: 0, pointerX: 0, lookX: 0 }
  let aspect = 1
  kit.onFrame((delta) => {
    state.time += delta
    state.hop += delta
    state.fill = lerp(state.fill, state.target, 1 - Math.exp(-5 * delta))
    state.lookX = lerp(state.lookX, state.pointerX, 1 - Math.exp(-4 * delta))
    burgers.forEach((burger, i) => {
      const { y, turn, tilt } = burger.userData
      const t = clamp(state.fill * (burgers.length * .55 + 1) - i * .55, 0, 1)
      const wave = clamp((state.hop - i * .045) / .6, 0, 1)
      burger.visible = t > 0
      burger.position.y = y + bounce(t) * 17 + Math.sin(wave * Math.PI) * (.35 + y * .09)
      burger.rotation.set(0, turn + state.time * .1 * (i % 2 ? 1 : -1), tilt + (1 - t) * .5)
    })
    pile.rotation.y = state.lookX * .16
    const need = Math.max(height * (compact ? 1.75 : 1.32), rows[0] * 4.3 / aspect)
    camera.position.set(state.lookX * 1.4, height * .62, need / (2 * Math.tan(THREE.MathUtils.degToRad(14))) + 2)
    camera.lookAt(0, compact ? height * .62 : height * .56, 0)
  })
  const lost = (event) => { event.preventDefault(); onLost?.() }
  canvas.addEventListener('webglcontextlost', lost)
  return {
    setProgress(value) { state.target = value },
    setPointer(x) { state.pointerX = x },
    hop() { state.hop = 0 },
    resize(width, height_) { aspect = kit.resize(width, height_) || aspect },
    run: kit.run,
    tune: kit.tune,
    dispose() { canvas.removeEventListener('webglcontextlost', lost); kit.dispose() }
  }
}
