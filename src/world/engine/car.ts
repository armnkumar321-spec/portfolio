import { CANNON, yawQuat, type Physics } from './physics.ts'

export interface DriveInput {
  throttle: number // -1 (reverse/brake) .. 1 (forward)
  steer: number // -1 (left) .. 1 (right)
  boost: boolean
  handbrake: boolean
}

export const CAR = {
  mass: 28,
  // chassis box half extents (x = forward, y = up, z = right), lifted above the centre of mass for stability
  half: { x: 1.12, y: 0.3, z: 0.6 },
  shapeOffsetY: 0.42,
  wheelRadius: 0.36,
  wheelWidth: 0.32,
  wheelY: 0.32,
  wheelFrontX: 0.74,
  wheelBackX: -0.76,
  wheelZ: 0.66,
  maxSpeed: 14,
  boostSpeed: 21,
  reverseSpeed: 7,
  engineForce: 161,
  boostForce: 294,
  reverseForce: 126,
  brakeForce: 2.6,
  rollingBrake: 0.35,
  steerFade: 0.6, // how much steering is reduced at full speed
  stabilize: 5, // torque that keeps the car flat while its wheels touch the ground
  airStabilize: 2.5, // weaker version of the same while airborne / climbing over things
  tractionPitch: 0.94, // cut engine force when the nose lifts this far (a wheelie)
  maxSteer: 0.55,
  steerSpeed: 5.5,
}

const FORWARD = new CANNON.Vec3(1, 0, 0)
const UP = new CANNON.Vec3(0, 1, 0)

export class CarPhysics {
  readonly chassis: CANNON.Body
  readonly vehicle: CANNON.RaycastVehicle
  steer = 0
  speed = 0 // signed forward speed
  airTime = 0
  upsideTime = 0
  onReset?: () => void
  private fwd = new CANNON.Vec3()
  private up = new CANNON.Vec3()
  spawn = { x: 0, z: 0, yaw: 0 }

  constructor(p: Physics) {
    const chassis = new CANNON.Body({ mass: CAR.mass, material: p.mats.car, allowSleep: false, angularDamping: 0.35, linearDamping: 0.04 })
    chassis.addShape(new CANNON.Box(new CANNON.Vec3(CAR.half.x, CAR.half.y, CAR.half.z)), new CANNON.Vec3(0, CAR.shapeOffsetY, 0))
    // small cabin bump so the roof also collides
    chassis.addShape(new CANNON.Box(new CANNON.Vec3(0.55, 0.22, 0.5)), new CANNON.Vec3(-0.18, CAR.shapeOffsetY + CAR.half.y + 0.2, 0))
    const vehicle = new CANNON.RaycastVehicle({ chassisBody: chassis, indexForwardAxis: 0, indexUpAxis: 1, indexRightAxis: 2 })
    const wheel = {
      radius: CAR.wheelRadius,
      directionLocal: new CANNON.Vec3(0, -1, 0),
      axleLocal: new CANNON.Vec3(0, 0, 1),
      suspensionStiffness: 38,
      suspensionRestLength: 0.3,
      dampingRelaxation: 2.4,
      dampingCompression: 3.6,
      frictionSlip: 3.4,
      rollInfluence: 0.02,
      maxSuspensionForce: 100000,
      maxSuspensionTravel: 0.3,
      customSlidingRotationalSpeed: -30,
      useCustomSlidingRotationalSpeed: true,
      chassisConnectionPointLocal: new CANNON.Vec3(),
      isFrontWheel: false,
    }
    for (const [x, z] of [[CAR.wheelFrontX, -CAR.wheelZ], [CAR.wheelFrontX, CAR.wheelZ], [CAR.wheelBackX, -CAR.wheelZ], [CAR.wheelBackX, CAR.wheelZ]]) {
      wheel.chassisConnectionPointLocal = new CANNON.Vec3(x, CAR.wheelY, z)
      wheel.isFrontWheel = x > 0
      vehicle.addWheel({ ...wheel })
    }
    vehicle.addToWorld(p.world)
    this.chassis = chassis
    this.vehicle = vehicle
    // Read wheel contacts right after each step: vehicle.updateWheelTransform() (used for drawing the wheels)
    // clears isInContact, so the flags can't be trusted by the time drive() runs.
    p.world.addEventListener('postStep', () => { this.contacts = vehicle.wheelInfos.reduce((n, w) => n + (w.isInContact ? 1 : 0), 0) })
  }
  contacts = 0

  /** Place the car at x/z facing `yaw` (0 = +x, PI/2 = -z / north). */
  place(x: number, z: number, yaw: number, y = 0.45) {
    const c = this.chassis
    c.position.set(x, y, z)
    c.quaternion.copy(yawQuat(yaw))
    c.velocity.setZero()
    c.angularVelocity.setZero()
    this.steer = 0
    for (let i = 0; i < 4; i++) { this.vehicle.applyEngineForce(0, i); this.vehicle.setBrake(0, i) }
    this.upsideTime = 0
    this.airTime = 0
    this.placedAt = 0
  }
  /** Seconds since the last place()/reset, used to ignore the settle-in bounce. */
  placedAt = 0

  setSpawn(x: number, z: number, yaw: number) { this.spawn = { x, z, yaw }; this.place(x, z, yaw) }

  /** Heading of the car on the ground plane (same convention as place()). */
  get yaw() {
    this.chassis.quaternion.vmult(FORWARD, this.fwd)
    return Math.atan2(-this.fwd.z, this.fwd.x)
  }

  get upright() { this.chassis.quaternion.vmult(UP, this.up); return this.up.y }

  /** Flip back onto the wheels where the car is (R key / auto-recovery). */
  recover() {
    const p = this.chassis.position
    this.place(p.x, p.z, this.yaw, Math.max(p.y, 0.4) + 1.2)
    this.onReset?.()
  }

  get grounded() { return this.contacts > 0 }

  /** Apply controls; call once per physics step. */
  drive(input: DriveInput, dt: number) {
    const c = this.chassis, v = this.vehicle
    c.quaternion.vmult(FORWARD, this.fwd)
    this.speed = c.velocity.dot(this.fwd)
    const sp = this.speed

    let engine = 0, brake = 0
    const t = input.throttle
    const upright = this.upright
    if (t > 0.05) {
      if (sp < -0.6) brake = CAR.brakeForce
      else if (sp < (input.boost ? CAR.boostSpeed : CAR.maxSpeed)) engine = (input.boost ? CAR.boostForce : CAR.engineForce) * t
    } else if (t < -0.05) {
      if (sp > 0.6) brake = CAR.brakeForce
      else if (sp > -CAR.reverseSpeed) engine = CAR.reverseForce * t
    } else brake = CAR.rollingBrake

    if (CAR.tractionPitch && upright < CAR.tractionPitch) engine *= 0.2
    // all-wheel drive; with this axle setup a positive force pushes along the car's +x (forward)
    for (let i = 0; i < 4; i++) v.applyEngineForce(engine / 2, i)
    for (let i = 0; i < 4; i++) v.setBrake(brake, i)
    if (input.handbrake) { v.setBrake(CAR.brakeForce * 0.6, 2); v.setBrake(CAR.brakeForce * 0.6, 3) }

    // less steering at speed keeps the car from rolling over
    const steerLimit = CAR.maxSteer * (1 - CAR.steerFade * Math.min(1, Math.abs(sp) / CAR.boostSpeed))
    const target = -input.steer * steerLimit
    const d = target - this.steer, step = CAR.steerSpeed * dt
    this.steer += Math.abs(d) < step ? d : Math.sign(d) * step
    v.setSteeringValue(this.steer, 0)
    v.setSteeringValue(this.steer, 1)

    // arcade stabiliser: while on the ground, gently torque the chassis back towards flat and damp pitch/roll
    const stab = this.contacts >= 2 ? CAR.stabilize : CAR.airStabilize
    if (stab) {
      const up = this.up // updated by the upright getter above
      const k = stab * CAR.mass
      // axis = up x worldUp, scaled by the tilt
      const tx = -up.z, tz = up.x
      const av = c.angularVelocity
      c.torque.x += tx * k - av.x * k * 0.12
      c.torque.z += tz * k - av.z * k * 0.12
    }

    // bookkeeping for achievements and auto-recovery
    this.placedAt += dt
    this.airTime = this.grounded ? 0 : this.airTime + dt
    this.upsideTime = this.upright < 0.35 && Math.abs(sp) < 3 ? this.upsideTime + dt : 0
    if (this.upsideTime > 1.6) this.recover()
    if (c.position.y < -15) this.place(this.spawn.x, this.spawn.z, this.spawn.yaw)
  }
}
