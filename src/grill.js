// The grill with coals, sparks and smoke, shared by the home stage and the About story.
import * as THREE from 'three'
import { glowTexture } from './burger-model'

export function createGrill(compact, bars = 9) {
  const group = new THREE.Group()
  const iron = new THREE.MeshStandardMaterial({ color: '#4a4340', metalness: .75, roughness: .38, envMapIntensity: 1.6 })
  const bar = new THREE.CylinderGeometry(.075, .075, 11, 14)
  for (let i = -bars; i <= bars; i++) {
    const rod = new THREE.Mesh(bar, iron)
    rod.rotation.x = Math.PI / 2
    rod.position.set(i * .44, 0, 0)
    rod.castShadow = rod.receiveShadow = true
    group.add(rod)
  }
  const glow = glowTexture('255,96,20')
  const coals = new THREE.Mesh(new THREE.PlaneGeometry(4 + bars, 10), new THREE.MeshBasicMaterial({ map: glow, transparent: true, depthWrite: false, toneMapped: false }))
  coals.rotation.x = -Math.PI / 2
  coals.position.y = -.9
  const fire = new THREE.PointLight('#ff5a14', 0, 9, 1.4)
  fire.position.y = -.7
  group.add(coals, fire)

  const count = compact ? 50 : 130
  const sparks = new THREE.InstancedMesh(new THREE.SphereGeometry(.022, 6, 5), new THREE.MeshBasicMaterial({ color: '#ffb03a', toneMapped: false }), count)
  sparks.frustumCulled = false
  const paths = Array.from({ length: count }, (_, i) => ({ x: Math.sin(i * 12.9) * 3.4, z: Math.cos(i * 78.2) * 2, offset: (i * .618) % 1, speed: .16 + (i * .377 % 1) * .3, sway: .2 + (i * .23 % 1) * .5 }))
  const smokeMap = glowTexture('255,240,225')
  const smoke = Array.from({ length: 9 }, (_, i) => {
    const puff = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeMap, transparent: true, depthWrite: false, opacity: 0 }))
    puff.userData.offset = i / 9
    return puff
  })
  group.add(sparks, ...smoke)

  const dummy = new THREE.Object3D()
  const rest = group.children.filter((part) => part !== fire)
  // The light stays in the scene when the grill is away: a change in the number of lights rebuilds every material.
  return { group, show(on) {
    for (const part of rest) part.visible = on
    if (!on) fire.intensity = 0
  }, update(time, heat) {
    coals.material.opacity = .85 * heat * (.88 + Math.sin(time * 7) * .06 + Math.sin(time * 13.3) * .06)
    fire.intensity = heat * (26 + Math.sin(time * 9) * 5)
    paths.forEach((path, i) => {
      const life = (time * path.speed + path.offset) % 1
      dummy.position.set(path.x + Math.sin(time * 1.6 + i) * path.sway * life, -.6 + life * 5.4, path.z)
      dummy.scale.setScalar(heat * Math.sin(life * Math.PI) * (.6 + path.sway * 1.6))
      dummy.updateMatrix()
      sparks.setMatrixAt(i, dummy.matrix)
    })
    sparks.instanceMatrix.needsUpdate = true
    smoke.forEach((puff, i) => {
      const life = (time * .13 + puff.userData.offset) % 1
      puff.position.set(Math.sin(i * 5.1 + time * .3) * 1.3, .3 + life * 4, -.9)
      puff.scale.setScalar(1.6 + life * 3.4)
      puff.material.opacity = heat * .16 * Math.sin(life * Math.PI)
    })
  } }
}
