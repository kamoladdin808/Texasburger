// Renderer, light and poster shadow shared by the burger stage and the pyramid.
import * as THREE from 'three'
import { isWeak, preferPhotos, rememberWeak } from './device'
import { isLoading } from './loader'
import { busy, pause, standstill } from './still'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'

// Resolution and shadow rate, best first. What one scene learns about the device holds for the next ones.
const spare = 9 // layer for parts being prepared
const steps = [1, .8, .64, .5, .4]
let known = 0

// Reflections of the studio are worked out by the first scene; the next ones get the finished picture.
let studio
function reflections(renderer) {
  if (studio) {
    const texture = new THREE.DataTexture(studio.pixels, studio.width, studio.height, THREE.RGBAFormat, THREE.HalfFloatType, THREE.CubeUVReflectionMapping)
    texture.minFilter = texture.magFilter = THREE.LinearFilter
    texture.needsUpdate = true
    return texture
  }
  const pmrem = new THREE.PMREMGenerator(renderer), room = new RoomEnvironment()
  const target = pmrem.fromScene(room, .04), { width, height } = target
  const pixels = new Uint16Array(width * height * 4)
  renderer.readRenderTargetPixelsAsync(target, 0, 0, width, height, pixels).then(() => { if (pixels.some((value) => value)) studio = { pixels, width, height } }).catch(() => {})
  room.dispose()
  pmrem.dispose()
  return target.texture
}

export function createKit(canvas, { compact, reach, wallZ }) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' })
  // Asking for shader errors makes the browser wait for every shader.
  renderer.debug.checkShaderErrors = import.meta.env.DEV
  renderer.toneMapping = THREE.NeutralToneMapping
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap
  const scene = new THREE.Scene()
  scene.environment = reflections(renderer)
  scene.environmentIntensity = .32

  const camera = new THREE.PerspectiveCamera(28, 1, .1, 120)
  const key = new THREE.DirectionalLight('#ffeccf', 2.4)
  key.position.set(-reach * 1.1, reach * 1.2, reach * 1.7)
  key.castShadow = true
  key.shadow.mapSize.setScalar(isWeak() ? 768 : compact ? 1536 : 3072)
  Object.assign(key.shadow.camera, { left: -reach * 1.5, right: reach * 1.5, top: reach * 1.5, bottom: -reach * 1.5, near: .5, far: reach * 6 })
  key.shadow.normalBias = .035
  key.shadow.radius = 1.4
  const rim = new THREE.DirectionalLight('#ff9a5c', 2.2)
  rim.position.set(6, 3, -6)
  const fill = new THREE.DirectionalLight('#ffd9b0', .7)
  fill.position.set(5, 0, 7)
  scene.add(key, rim, fill)

  // The hard shadow falls through the transparent canvas onto the page colour and the letters.
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(reach * 14, reach * 14), new THREE.ShadowMaterial({ opacity: .3, depthWrite: false }))
  wall.position.z = wallZ
  wall.receiveShadow = true
  scene.add(wall)

  // Shadows are drawn by hand: every second frame once the device struggles.
  renderer.shadowMap.autoUpdate = false
  let frame = 0, last = 0, tick = 0, running = false, step = () => {}
  // Slow device: trade sharpness for smoothness, one step at a time. If a step does not help on a 30 Hz screen
  // or in power saving, it is taken back for good. Long gaps are pauses, not load.
  const full = Math.min(window.devicePixelRatio, isWeak() ? 1 : compact ? 1.5 : 1.75)
  const levels = steps.filter((step) => step === 1 || full * step >= .6) // blurrier than this looks broken
  let quality = Math.min(known, levels.length - 1), crawl = 0, frames = 0, spent = 0, before = 0, settled = false
  const sharpen = (step) => { quality = known = step; renderer.setPixelRatio(full * levels[step]) }
  const watch = (delta) => {
    if (delta >= .25) return
    spent += delta
    if (++frames < 45 && spent < 1.2) return
    const mean = spent / frames, slow = mean > .0215
    frames = spent = 0
    // Under 20 frames a second with nothing left to give up, for several seconds: photos do better.
    crawl = mean > .05 && quality === levels.length - 1 ? crawl + 1 : 0
    if (crawl > 1) { preferPhotos(); canvas.dispatchEvent(new Event('texas:slow')); return }
    if (settled) return
    if (before && mean > before * .88 && mean < .036) { settled = true; sharpen(Math.max(0, quality - 1)) }
    else if (slow && quality < levels.length - 1) { before = mean; sharpen(quality + 1) }
    else {
      before = 0
      if (slow) { settled = true; rememberWeak() }
    }
  }
  let stale = false
  const draw = () => {
    renderer.shadowMap.needsUpdate = stale || (quality < 2 && !isWeak()) || tick++ % 2 === 0
    stale = false
    renderer.render(scene, camera)
  }

  // Shaders, textures and geometry go to the graphics card in small portions, with room for the page in between.
  // Otherwise each part costs a jerk at the moment it first appears.
  let dead = false, queue = Promise.resolve()
  const shaders = new Set(), sent = new WeakSet()
  async function send(root, visible) {
    let since = performance.now(), waited = 0
    const calm = async () => { waited = await standstill(canvas, waited, () => dead) }
    // Firefox cannot build shaders in the background: there each one is finished on its own, with a breath after it.
    const alone = !renderer.extensions.has('KHR_parallel_shader_compile')
    const breathe = async () => {
      if (performance.now() - since < 6 || document.hidden) return
      await pause()
      since = performance.now()
    }
    // The browser builds shaders on its own threads.
    const built = async () => {
      for (const from = performance.now(); performance.now() - from < 5000 && renderer.info.programs.some((program) => !program.isReady());) {
        await pause(12)
        if (dead) return
      }
    }
    const parts = []
    root[visible ? 'traverseVisible' : 'traverse']((part) => { if (part.material) parts.push(part) })
    // Shaders depend on the number of lights, so all of them take part.
    scene.traverse((part) => { if (part.isLight) part.layers.enable(spare) })
    for (const part of parts) for (const material of [part.material].flat()) {
      const kind = [material.uuid, part.isInstancedMesh, !!part.instanceColor, !!part.morphTargetInfluences, part.receiveShadow].join()
      if (shaders.has(kind)) continue
      shaders.add(kind)
      const before = renderer.info.programs.length
      await calm()
      if (dead) return
      renderer.compile(part, camera, scene)
      // Behind a running scene they go one by one, or the queue at the graphics card would hold that scene up.
      if (alone) { renderer.info.programs.slice(before).forEach((program) => program.getUniforms()); await pause(busy.scenes ? 16 : 0); since = performance.now() }
      else if (busy.scenes && renderer.info.programs.length > before) { await pause(40); await built(); since = performance.now() } else await breathe()
      if (dead) return
    }
    await built()
    if (dead) return
    for (const part of parts) for (const material of [part.material].flat()) for (const value of Object.values(material)) {
      if (!value?.isTexture || !value.image || sent.has(value)) continue
      sent.add(value)
      renderer.initTexture(value)
      await breathe()
      if (dead) return
    }
    let batch = [], points = 0
    const flush = () => {
      const hidden = [], culled = [], view = renderer.getViewport(new THREE.Vector4()), mask = camera.layers.mask
      scene.traverse((part) => { if (!part.visible) { hidden.push(part); part.visible = true } })
      for (const part of batch) { part.layers.enable(spare); if (part.frustumCulled) { culled.push(part); part.frustumCulled = false } }
      camera.layers.set(spare)
      renderer.setViewport(0, 0, 8, 8)
      renderer.shadowMap.needsUpdate = true
      renderer.render(scene, camera)
      renderer.setViewport(view)
      camera.layers.mask = mask
      for (const part of batch) part.layers.disable(spare)
      for (const part of culled) part.frustumCulled = true
      for (const part of hidden) part.visible = false
      batch = []; points = 0; stale = true
      if (running) draw() // the picture on screen stays whole
    }
    // Drivers finish a shader at its first use, so every material is drawn once as well.
    for (const part of parts) {
      const own = [part.material].flat()
      if (!part.geometry || (sent.has(part.geometry) && own.every((material) => sent.has(material)))) continue
      sent.add(part.geometry)
      own.forEach((material) => sent.add(material))
      batch.push(part)
      points += part.geometry.attributes.position?.count ?? 0
      if (points < 24000) continue
      await calm()
      if (dead) return
      flush()
      await pause()
      if (dead) return
    }
    if (batch.length) flush()
  }
  const prepare = (root = scene, visible = false) => (queue = queue.then(() => (dead ? undefined : send(root, visible))).catch(() => {}))
  const loop = (now) => {
    frame = requestAnimationFrame(loop)
    const delta = Math.min(Math.max((now - last) / 1000, .001), .25)
    last = now
    watch(delta)
    step(delta)
    draw()
  }
  return {
    scene, camera, wall, key, rim, fill,
    prepare,
    // Draws a few frames before the scene is shown and picks the sharpness this device can keep up with.
    // Returns false when even the lightest picture is a slideshow.
    // With another scene on screen the measurement would lie, so the sharpness found earlier is kept.
    async tune() {
      step(.001)
      // A page opens with what is seen first; the rest follows while it is already on screen.
      const early = !busy.scenes && !isLoading()
      await prepare(scene, early)
      if (early) setTimeout(() => prepare(), 250)
      if (dead || busy.scenes) return true
      const gl = renderer.getContext(), pixel = new Uint8Array(4)
      const time = () => {
        const from = performance.now()
        renderer.shadowMap.needsUpdate = true
        renderer.render(scene, camera)
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel) // waits until the frame is really done
        return performance.now() - from
      }
      time()
      let cost = Math.min(time(), time())
      while (cost > 15 && quality < levels.length - 1) { sharpen(quality + 1); cost = Math.min(time(), time()) }
      if (cost > 25) rememberWeak()
      if (cost > 50) preferPhotos()
      return cost <= 50
    },
    onFrame(callback) { step = callback },
    resize(width, height) {
      if (!width || !height) return 0
      camera.aspect = width / height
      camera.updateProjectionMatrix()
      renderer.setPixelRatio(full * levels[quality])
      renderer.setSize(width, height, false)
      return camera.aspect
    },
    run(on) {
      if (on === running) return
      running = on
      busy.scenes += on ? 1 : -1
      cancelAnimationFrame(frame)
      if (on) { last = performance.now(); frame = requestAnimationFrame(loop) }
    },
    dispose() {
      dead = true
      if (running) { running = false; busy.scenes-- }
      cancelAnimationFrame(frame)
      scene.traverse((object) => {
        object.geometry?.dispose()
        for (const material of [object.material].flat()) {
          if (!material) continue
          material.map?.dispose(); material.normalMap?.dispose(); material.dispose()
        }
        if (object.isInstancedMesh) object.dispose()
      })
      scene.environment.dispose()
      key.shadow.dispose()
      renderer.resetState() // the same canvas may get a new scene later
      renderer.dispose()
    }
  }
}
