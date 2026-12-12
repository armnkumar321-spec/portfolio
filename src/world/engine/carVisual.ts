import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { CAR, type CarPhysics } from './car.ts'

const std = (color: string, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.05, ...o })

/** A chunky toy car built from rounded boxes. Its local +x is the driving direction, matching the physics chassis. */
export class CarVisual {
  readonly root = new THREE.Group()
  readonly body = new THREE.Group()
  readonly wheels: THREE.Group[] = []
  private antenna = new THREE.Group()
  private ant = { x: 0, z: 0, vx: 0, vz: 0 }
  private lean = { roll: 0, pitch: 0 }
  private lastVel = new THREE.Vector3()
  private tmpQ = new THREE.Quaternion()
  private invQ = new THREE.Quaternion()
  private acc = new THREE.Vector3()
  private vel = new THREE.Vector3()

  constructor(scene: THREE.Scene) {
    const violet = std('#7c4dff'), deep = std('#4a2a8c'), cream = std('#fff6ec', { roughness: 0.7 }), cyan = std('#1fc8e0', { roughness: 0.4 })
    const glass = std('#241933', { roughness: 0.15, metalness: 0.4 })
    // only the big pieces cast shadows; the small trim would just add draw calls to the shadow pass
    const add = (g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D = this.body, cast = false) => {
      const mesh = new THREE.Mesh(g, m); mesh.position.set(x, y, z); mesh.castShadow = cast; mesh.receiveShadow = true; parent.add(mesh); return mesh
    }
    add(new RoundedBoxGeometry(2.1, 0.32, 1.0, 2, 0.08), deep, 0, 0.3, 0)
    add(new RoundedBoxGeometry(2.36, 0.42, 1.38, 3, 0.16), violet, 0, 0.6, 0, this.body, true)
    add(new THREE.BoxGeometry(1.0, 0.02, 0.26), cyan, 0.62, 0.815, 0)
    add(new RoundedBoxGeometry(1.18, 0.5, 1.1, 3, 0.16), cream, -0.2, 0.98, 0, this.body, true)
    add(new RoundedBoxGeometry(1.22, 0.26, 1.14, 2, 0.1), glass, -0.2, 1.02, 0)
    add(new THREE.BoxGeometry(0.8, 0.02, 0.26), cyan, -0.2, 1.235, 0)
    add(new RoundedBoxGeometry(0.2, 0.22, 1.3, 2, 0.07), cream, 1.2, 0.42, 0)
    add(new RoundedBoxGeometry(0.2, 0.22, 1.3, 2, 0.07), cream, -1.2, 0.42, 0)
    const head = std('#fff3c4', { emissive: '#ffe08a', emissiveIntensity: 1.4 }), tail = std('#ff3b5c', { emissive: '#ff2d55', emissiveIntensity: 1.1 })
    for (const s of [-1, 1]) {
      add(new THREE.BoxGeometry(0.06, 0.13, 0.28), head, 1.19, 0.64, s * 0.42)
      add(new THREE.BoxGeometry(0.06, 0.11, 0.3), tail, -1.19, 0.64, s * 0.42)
      add(new THREE.BoxGeometry(0.06, 0.28, 0.06), deep, -1.05, 0.94, s * 0.42)
    }
    add(new RoundedBoxGeometry(0.3, 0.06, 1.34, 2, 0.02), cyan, -1.08, 1.1, 0)
    // wobbly antenna
    this.antenna.position.set(-0.72, 1.23, -0.4)
    add(new THREE.CylinderGeometry(0.014, 0.014, 0.75, 6), std('#2a1d3a'), 0, 0.375, 0, this.antenna)
    add(new THREE.SphereGeometry(0.075, 12, 10), std('#1fc8e0', { emissive: '#1fc8e0', emissiveIntensity: 0.6 }), 0, 0.78, 0, this.antenna)
    this.body.add(this.antenna)
    this.root.add(this.body)
    scene.add(this.root)

    const tire = new THREE.CylinderGeometry(CAR.wheelRadius, CAR.wheelRadius, CAR.wheelWidth, 20).rotateX(Math.PI / 2)
    const hub = new THREE.CylinderGeometry(0.2, 0.2, CAR.wheelWidth + 0.02, 14).rotateX(Math.PI / 2)
    const cap = new THREE.CylinderGeometry(0.07, 0.07, CAR.wheelWidth + 0.04, 10).rotateX(Math.PI / 2)
    const tireM = std('#2a2438', { roughness: 0.9 })
    for (let i = 0; i < 4; i++) {
      const w = new THREE.Group()
      add(tire, tireM, 0, 0, 0, w, true); add(hub, cream, 0, 0, 0, w); add(cap, violet, 0, 0, 0, w)
      scene.add(w); this.wheels.push(w)
    }
  }

  /** Copy the physics pose and add the purely cosmetic lean and antenna wobble. */
  sync(car: CarPhysics, dt: number) {
    const c = car.chassis
    this.root.position.set(c.position.x, c.position.y, c.position.z)
    this.root.quaternion.set(c.quaternion.x, c.quaternion.y, c.quaternion.z, c.quaternion.w)
    for (let i = 0; i < 4; i++) {
      car.vehicle.updateWheelTransform(i)
      const t = car.vehicle.wheelInfos[i].worldTransform
      this.wheels[i].position.set(t.position.x, t.position.y, t.position.z)
      this.wheels[i].quaternion.set(t.quaternion.x, t.quaternion.y, t.quaternion.z, t.quaternion.w)
    }
    if (dt <= 0) return
    // acceleration in the car's frame drives body roll / pitch and the antenna spring
    const v = this.vel.set(c.velocity.x, c.velocity.y, c.velocity.z)
    this.acc.copy(v).sub(this.lastVel).divideScalar(dt); this.lastVel.copy(v)
    this.tmpQ.copy(this.root.quaternion); this.invQ.copy(this.tmpQ).invert()
    this.acc.applyQuaternion(this.invQ)
    const k = Math.min(1, dt * 6)
    const grounded = car.grounded
    const roll = grounded ? THREE.MathUtils.clamp(-this.acc.z * 0.01, -0.09, 0.09) : 0
    const pitch = grounded ? THREE.MathUtils.clamp(-this.acc.x * 0.006, -0.06, 0.06) : 0
    this.lean.roll += (roll - this.lean.roll) * k; this.lean.pitch += (pitch - this.lean.pitch) * k
    this.body.rotation.set(this.lean.roll, 0, this.lean.pitch)
    const a = this.ant
    a.vx += (-this.acc.x * 0.02 - a.x * 60 - a.vx * 4) * dt; a.vz += (this.acc.z * 0.02 - a.z * 60 - a.vz * 4) * dt
    a.x = THREE.MathUtils.clamp(a.x + a.vx * dt, -0.6, 0.6); a.z = THREE.MathUtils.clamp(a.z + a.vz * dt, -0.6, 0.6)
    this.antenna.rotation.set(a.z, 0, a.x)
  }
}
