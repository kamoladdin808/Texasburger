// Camera path over the scroll: stops of [at, distance, pitch, yaw, height, shiftX, shiftY].
// Shifts are parts of the screen, so the subject can leave room for the text beside it.
import * as THREE from 'three'

const { lerp, degToRad } = THREE.MathUtils
export function createRig(camera, { wide, tall }) {
  const now = []
  return (progress, aspect, lookX = 0, lookY = 0) => {
    const stops = aspect < .9 ? tall : wide
    let i = 0
    while (i < stops.length - 2 && progress > stops[i + 1][0]) i++
    const from = stops[i], to = stops[i + 1]
    const t = THREE.MathUtils.smootherstep(progress, from[0], to[0])
    for (let k = 1; k < 7; k++) now[k] = lerp(from[k], to[k], t)
    const pitch = degToRad(now[2] - lookY * 4), yaw = degToRad(now[3] + lookX * 7)
    camera.position.set(Math.sin(yaw) * Math.cos(pitch) * now[1], now[4] + Math.sin(pitch) * now[1], Math.cos(yaw) * Math.cos(pitch) * now[1])
    camera.lookAt(0, now[4], 0)
    camera.setViewOffset(1000 * aspect, 1000, -now[5] * 1000 * aspect, -now[6] * 1000, 1000 * aspect, 1000)
  }
}
