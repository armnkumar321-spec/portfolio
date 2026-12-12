import * as CANNON from 'cannon-es'

// Low-ish gravity gives the floaty "toy world" feel: letters tumble slowly, jumps hang in the air.
export const GRAVITY = 7

export type Mats = { ground: CANNON.Material; object: CANNON.Material; letter: CANNON.Material; car: CANNON.Material; fixed: CANNON.Material }

export function createPhysics() {
  const world = new CANNON.World({ gravity: new CANNON.Vec3(0, -GRAVITY, 0), allowSleep: true })
  world.broadphase = new CANNON.SAPBroadphase(world)
  const solver = world.solver as CANNON.GSSolver
  solver.iterations = 12
  world.defaultContactMaterial.friction = 0.3
  world.defaultContactMaterial.restitution = 0.15

  const mats: Mats = {
    ground: new CANNON.Material('ground'),
    object: new CANNON.Material('object'),
    letter: new CANNON.Material('letter'),
    car: new CANNON.Material('car'),
    fixed: new CANNON.Material('fixed'),
  }
  const pair = (a: CANNON.Material, b: CANNON.Material, friction: number, restitution: number) =>
    world.addContactMaterial(new CANNON.ContactMaterial(a, b, { friction, restitution }))
  pair(mats.ground, mats.object, 0.45, 0.1)
  pair(mats.object, mats.object, 0.35, 0.15)
  pair(mats.fixed, mats.object, 0.3, 0.2)
  // the title letters grip the floor so a hit tips them over instead of sliding them away
  pair(mats.ground, mats.letter, 0.8, 0.05)
  pair(mats.letter, mats.letter, 0.4, 0.1)
  pair(mats.letter, mats.object, 0.35, 0.1)
  pair(mats.car, mats.letter, 0.05, 0.15)
  // the chassis slides off things instead of sticking to them
  pair(mats.car, mats.object, 0.02, 0.2)
  pair(mats.car, mats.ground, 0.05, 0.05)
  pair(mats.car, mats.fixed, 0.02, 0.35)

  const ground = new CANNON.Body({ type: CANNON.Body.STATIC, material: mats.ground })
  ground.addShape(new CANNON.Plane())
  ground.quaternion.setFromEuler(-Math.PI / 2, 0, 0)
  world.addBody(ground)

  return { world, mats, ground }
}

export type Physics = ReturnType<typeof createPhysics>

const v3 = (x: number, y: number, z: number) => new CANNON.Vec3(x, y, z)

/** Yaw (rotation about the vertical axis) to a cannon quaternion. */
export function yawQuat(yaw: number) {
  const q = new CANNON.Quaternion()
  q.setFromAxisAngle(v3(0, 1, 0), yaw)
  return q
}

export interface BodyOpts {
  mass?: number
  x: number
  y: number
  z: number
  yaw?: number
  quaternion?: CANNON.Quaternion
  material?: CANNON.Material
  linearDamping?: number
  angularDamping?: number
  sleepy?: boolean // start asleep so stacks don't jitter before anyone touches them
}

function body(p: Physics, shape: CANNON.Shape, o: BodyOpts, offset?: CANNON.Vec3) {
  const mass = o.mass ?? 0
  const b = new CANNON.Body({
    mass,
    type: mass > 0 ? CANNON.Body.DYNAMIC : CANNON.Body.STATIC,
    material: o.material ?? (mass > 0 ? p.mats.object : p.mats.fixed),
    linearDamping: o.linearDamping ?? 0.05,
    angularDamping: o.angularDamping ?? 0.1,
    sleepSpeedLimit: 0.15,
    sleepTimeLimit: 0.6,
  })
  b.addShape(shape, offset)
  b.position.set(o.x, o.y, o.z)
  if (o.quaternion) b.quaternion.copy(o.quaternion)
  else if (o.yaw) b.quaternion.copy(yawQuat(o.yaw))
  p.world.addBody(b)
  if (o.sleepy && mass > 0) b.sleep()
  return b
}

export const boxBody = (p: Physics, hx: number, hy: number, hz: number, o: BodyOpts) => body(p, new CANNON.Box(v3(hx, hy, hz)), o)
export const sphereBody = (p: Physics, r: number, o: BodyOpts) => body(p, new CANNON.Sphere(r), o)
export const cylinderBody = (p: Physics, rTop: number, rBottom: number, h: number, o: BodyOpts, segments = 10) =>
  body(p, new CANNON.Cylinder(rTop, rBottom, h, segments), o)

/** Invisible walls around the playable area. */
export function addBounds(p: Physics, minX: number, maxX: number, minZ: number, maxZ: number) {
  const h = 4, t = 2
  const cx = (minX + maxX) / 2, cz = (minZ + maxZ) / 2, w = (maxX - minX) / 2, d = (maxZ - minZ) / 2
  boxBody(p, w + t, h, t, { x: cx, y: h, z: minZ - t })
  boxBody(p, w + t, h, t, { x: cx, y: h, z: maxZ + t })
  boxBody(p, t, h, d + t, { x: minX - t, y: h, z: cz })
  boxBody(p, t, h, d + t, { x: maxX + t, y: h, z: cz })
}

export { CANNON }
