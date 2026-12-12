import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { TextGeometry } from 'three/examples/jsm/geometries/TextGeometry.js'
import type { Font } from 'three/examples/jsm/loaders/FontLoader.js'
import { CANNON, boxBody, cylinderBody, sphereBody, addBounds, type Physics } from './physics.ts'
import * as L from './layout.ts'
import * as T from './textures.ts'

export type DynKind = 'letter' | 'cube' | 'pin' | 'ball' | 'cone'
export interface Dyn { mesh: THREE.Object3D; body: CANNON.Body; kind: DynKind; home: { p: CANNON.Vec3; q: CANNON.Quaternion } }
export interface PadObj { pad: L.Pad; mesh: THREE.Mesh; glow: THREE.Mesh; glowMat: THREE.MeshBasicMaterial; level: number }

const mats = new Map<string, THREE.MeshStandardMaterial>()
const std = (color: string, o: THREE.MeshStandardMaterialParameters = {}) => {
  const key = color + JSON.stringify(o)
  let m = mats.get(key)
  if (!m) { m = new THREE.MeshStandardMaterial({ color, roughness: 0.8, metalness: 0, ...o }); mats.set(key, m) }
  return m
}
function rng(seed: number) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296) }

function fixed(o: THREE.Object3D) { o.updateMatrix(); o.matrixAutoUpdate = false; o.traverse((c) => { c.updateMatrix(); c.matrixAutoUpdate = false }); return o }
function mesh(g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[], x = 0, y = 0, z = 0, shadow: 'cast' | 'receive' | 'both' | 'none' = 'both') {
  const o = new THREE.Mesh(g, m); o.position.set(x, y, z)
  o.castShadow = shadow === 'cast' || shadow === 'both'; o.receiveShadow = shadow === 'receive' || shadow === 'both'
  return o
}
function flat(w: number, d: number, map: THREE.Texture, x: number, y: number, z: number) {
  const m = new THREE.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })
  const o = mesh(new THREE.PlaneGeometry(w, d), m, x, y, z, 'receive'); o.rotation.x = -Math.PI / 2
  return o
}

export interface BuildOpts { font: Font; touch: boolean; low: boolean; hasResume: boolean }

export function buildWorld(scene: THREE.Scene, p: Physics, o: BuildOpts) {
  const dyn: Dyn[] = []
  const pads: PadObj[] = []
  const add = (obj: THREE.Object3D, isFixed = true) => { scene.add(isFixed ? fixed(obj) : obj); return obj }
  const track = (m: THREE.Object3D, body: CANNON.Body, kind: DynKind) => {
    const d: Dyn = { mesh: m, body, kind, home: { p: body.position.clone(), q: body.quaternion.clone() } }
    m.position.set(body.position.x, body.position.y, body.position.z)
    m.quaternion.set(body.quaternion.x, body.quaternion.y, body.quaternion.z, body.quaternion.w)
    scene.add(m); dyn.push(d); return d
  }

  /* ---- floor ---- */
  const ground = mesh(new THREE.PlaneGeometry(L.GROUND.size, L.GROUND.size), new THREE.MeshStandardMaterial({ map: T.groundTexture(), roughness: 1 }), L.GROUND.cx, 0, L.GROUND.cz, 'receive')
  ground.rotation.x = -Math.PI / 2; add(ground)
  const outer = mesh(new THREE.PlaneGeometry(1600, 1600), new THREE.MeshStandardMaterial({ color: L.COLORS.ground, roughness: 1 }), L.GROUND.cx, -0.03, L.GROUND.cz, 'receive')
  outer.rotation.x = -Math.PI / 2; add(outer)
  addBounds(p, L.BOUNDS.minX, L.BOUNDS.maxX, L.BOUNDS.minZ, L.BOUNDS.maxZ)

  /* ---- title letters ---- */
  const letters: Dyn[] = []
  {
    const { text, size, depth, gap, space, z } = L.LETTERS
    const parts: { geo: THREE.BufferGeometry; w: number; h: number; d: number; x: number }[] = []
    let x = 0
    for (const ch of text) {
      if (ch === ' ') { x += space; continue }
      const geo = new TextGeometry(ch, { font: o.font, size, depth, curveSegments: o.low ? 4 : 7, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.045, bevelSegments: 2 })
      geo.computeBoundingBox()
      const b = geo.boundingBox!, w = b.max.x - b.min.x, h = b.max.y - b.min.y, d = b.max.z - b.min.z
      geo.translate(-(b.min.x + w / 2), -(b.min.y + h / 2), -(b.min.z + d / 2))
      geo.computeVertexNormals()
      parts.push({ geo, w, h, d, x: x + w / 2 }); x += w + gap
    }
    const total = x - gap, from = new THREE.Color(L.COLORS.cyan), to = new THREE.Color(L.COLORS.violet)
    parts.forEach((pt, i) => {
      const col = from.clone().lerp(to, i / (parts.length - 1))
      const m = mesh(pt.geo, std(`#${col.getHexString()}`, { roughness: 0.45 }))
      const body = boxBody(p, (pt.w / 2) * 0.96, pt.h / 2, pt.d / 2, { mass: 4, x: pt.x - total / 2, y: pt.h / 2 + 0.01, z, material: p.mats.letter, linearDamping: 0.3, angularDamping: 0.3, sleepy: true })
      letters.push(track(m, body, 'letter'))
    })
  }
  add(flat(L.SUBTITLE.w, L.SUBTITLE.d, T.subtitleTexture(L.SUBTITLE.text, L.SUBTITLE.w, L.SUBTITLE.d), L.SUBTITLE.x, 0.02, L.SUBTITLE.z))
  add(flat(8.6, 5.2, T.controlsTexture(o.touch, 8.6, 5.2), -9.6, 0.02, 10.6))

  /* ---- zone titles on the ground ---- */
  for (const d of L.DECALS) add(flat(d.w, d.d, T.decalTexture(d), d.x, 0.02, d.z))

  /* ---- pads ---- */
  const glowTex = T.glowTexture()
  for (const pad of L.buildPads({ hasResume: o.hasResume })) {
    const m = flat(pad.w, pad.d, T.padTexture(pad, o.touch), pad.x, 0.035, pad.z)
    const glowMat = new THREE.MeshBasicMaterial({ map: glowTex, color: pad.color, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })
    const glow = mesh(new THREE.PlaneGeometry(pad.w * 1.3, pad.d * 1.55), glowMat, pad.x, 0.03, pad.z, 'none'); glow.rotation.x = -Math.PI / 2; glow.visible = false
    scene.add(m); scene.add(glow)
    pads.push({ pad, mesh: m, glow, glowMat, level: 0 })
  }

  /* ---- boards ---- */
  const legMat = std('#3a2a4f')
  function board(x: number, z: number, w: number, h: number, map: THREE.Texture, color: string, bottom = 0.9) {
    const g = new THREE.Group(); g.position.set(x, 0, z)
    g.add(mesh(new RoundedBoxGeometry(w + 0.34, h + 0.34, 0.26, 2, 0.12), std(L.COLORS.cream, { roughness: 0.7 }), 0, bottom + h / 2, 0))
    const face = mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map, roughness: 0.85 }), 0, bottom + h / 2, 0.135, 'receive')
    g.add(face)
    for (const s of [-1, 1]) g.add(mesh(new THREE.BoxGeometry(0.3, bottom + 0.5, 0.3), legMat, s * (w / 2 - 0.8), (bottom + 0.5) / 2, -0.06))
    g.add(mesh(new RoundedBoxGeometry(w + 0.6, 0.18, 0.5, 2, 0.06), std(color), 0, bottom + h + 0.27, 0))
    add(g)
    boxBody(p, (w + 0.34) / 2, (bottom + h + 0.4) / 2, 0.22, { x, y: (bottom + h + 0.4) / 2, z })
  }
  L.projects.forEach((pr, i) => board(L.PROJECT_ROW.x0 + i * L.PROJECT_ROW.step, L.PROJECT_ROW.z, L.PROJECT_ROW.boardW, L.PROJECT_ROW.boardH,
    T.projectBoardTexture(pr, i, L.projects.length, L.projectColor(pr)), L.projectColor(pr)))
  L.mergedPRs.forEach((pr, i) => board(L.PR_ROW.x0 + i * L.PR_ROW.step, L.PR_ROW.z, L.PR_ROW.boardW, L.PR_ROW.boardH, T.prBoardTexture(pr), '#22c55e', 0.8))
  board(L.ABOUT_BOARDS.about.x, L.ABOUT_BOARDS.about.z, L.ABOUT_BOARDS.w, L.ABOUT_BOARDS.h, T.aboutBoard(), '#f97316', 0.8)
  board(L.ABOUT_BOARDS.experience.x, L.ABOUT_BOARDS.experience.z, L.ABOUT_BOARDS.w, L.ABOUT_BOARDS.h, T.experienceBoard(L.timeline), '#f97316', 0.8)

  /* ---- skills wall ---- */
  const cubes: Dyn[] = []
  {
    const s = L.SKILL_WALL.size, gap = 0.02, list = L.skillList
    const rows: number[] = []; let left = list.length
    while (left > 0) { const n = Math.min(8, left); rows.push(n); left -= n }
    const geo = new THREE.BoxGeometry(s, s, s)
    let k = 0
    rows.forEach((n, r) => {
      for (let i = 0; i < n; i++, k++) {
        const sk = list[k]
        const m = mesh(geo, new THREE.MeshStandardMaterial({ map: T.cubeTexture(sk.name, sk.cat, sk.color), roughness: 0.55 }))
        const body = boxBody(p, s / 2, s / 2, s / 2, { mass: 0.9, x: L.SKILL_WALL.x + (i - (n - 1) / 2) * (s + gap) + (r % 2) * 0.12, y: s / 2 + r * s + 0.002, z: L.SKILL_WALL.z, sleepy: true })
        cubes.push(track(m, body, 'cube'))
      }
    })
  }

  /* ---- bowling ---- */
  const pins: Dyn[] = []
  let ball: Dyn
  {
    const prof = [[0, -0.5], [0.15, -0.5], [0.2, -0.4], [0.215, -0.26], [0.2, -0.1], [0.14, 0.05], [0.095, 0.15], [0.1, 0.25], [0.12, 0.33], [0.11, 0.42], [0.07, 0.48], [0, 0.5]].map(([r, y]) => new THREE.Vector2(r, y))
    const pinGeo = new THREE.LatheGeometry(prof, o.low ? 10 : 16)
    const ring = new THREE.TorusGeometry(0.097, 0.02, 6, 16).rotateX(Math.PI / 2)
    const white = std('#fffdf8', { roughness: 0.35 }), red = std('#e11d48', { roughness: 0.4 })
    for (let r = 0; r < 4; r++) for (let i = 0; i <= r; i++) {
      const g = new THREE.Group(); g.add(mesh(pinGeo, white)); g.add(mesh(ring, red, 0, 0.14, 0, 'receive')); g.add(mesh(ring, red, 0, 0.19, 0, 'receive'))
      const body = cylinderBody(p, 0.15, 0.2, 1.0, { mass: 0.5, x: L.BOWLING.x + (i - r / 2) * L.BOWLING.gap, y: 0.5, z: L.BOWLING.pinZ - r * L.BOWLING.gap * 0.87, sleepy: true }, 8)
      pins.push(track(g, body, 'pin'))
    }
    const br = 0.5
    const b = sphereBody(p, br, { mass: 1.6, x: L.BOWLING.x, y: br, z: L.BOWLING.ballZ, sleepy: true, linearDamping: 0.12, angularDamping: 0.25 })
    const bg = new THREE.Group()
    bg.add(mesh(new THREE.SphereGeometry(br, 24, 18), std('#3b1d6e', { roughness: 0.25, metalness: 0.15 })))
    for (const [a, e] of [[0, 0.25], [0.35, 0.05], [-0.35, 0.05]]) { const hole = mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.1, 10), std('#120a22'), 0, 0, 0, 'none'); hole.position.setFromSphericalCoords(br - 0.03, Math.PI / 2 - e, a); hole.lookAt(0, 0, 0); hole.rotateX(Math.PI / 2); bg.add(hole) }
    ball = track(bg, b, 'ball')
  }

  /* ---- ramp ---- */
  {
    const { x, z, w, len, angle } = L.RAMP, th = (angle * Math.PI) / 180
    const q = new CANNON.Quaternion(); q.setFromEuler(th, 0, 0)
    const y = (len / 2) * Math.sin(th) - 0.5 * Math.cos(th)
    boxBody(p, w / 2, 0.5, len / 2, { x, y, z, quaternion: q })
    const side = std('#3b2a55'), top = new THREE.MeshStandardMaterial({ map: T.chevronTexture(), roughness: 0.8 }), end = std('#ffd166')
    const r = mesh(new THREE.BoxGeometry(w, 1, len), [side, side, top, side, end, end], x, y, z)
    r.quaternion.set(q.x, q.y, q.z, q.w); add(r)
  }

  /* ---- traffic cones ---- */
  {
    const coneGeo = new THREE.CylinderGeometry(0.07, 0.3, 0.8, 14), band = new THREE.CylinderGeometry(0.155, 0.205, 0.13, 14), base = new THREE.BoxGeometry(0.66, 0.07, 0.66)
    const orange = std('#f97316', { roughness: 0.5 }), white = std('#ffffff', { roughness: 0.5 }), dark = std('#c2410c')
    const spots = [[33.2, -3.2], [38.8, -3.2], [33.4, -0.4], [38.6, -0.4], [6.2, 14], [7.6, 12.6], [-5.6, -9.2], [-6.6, -10.6], [12, -21.5], [13, -28.5]]
    for (const [x, z] of spots) {
      const g = new THREE.Group(); g.add(mesh(coneGeo, orange)); g.add(mesh(band, white, 0, 0.04, 0, 'receive')); g.add(mesh(base, dark, 0, -0.365, 0))
      track(g, cylinderBody(p, 0.08, 0.32, 0.8, { mass: 0.35, x, y: 0.4, z, sleepy: true }, 8), 'cone')
    }
  }

  /* ---- achievement pedestals with trophies ---- */
  const trophies: THREE.Object3D[] = []
  {
    const cols = ['#eab308', '#f97316', '#ec4899', '#8b5cf6', '#06b6d4', '#22c55e']
    const heights = [3.0, 2.75, 2.55, 2.35, 2.35, 2.15]
    const cupGeo = new THREE.LatheGeometry([[0, 0], [0.32, 0], [0.32, 0.06], [0.1, 0.12], [0.08, 0.36], [0.3, 0.46], [0.42, 0.8], [0.38, 0.8], [0.27, 0.5], [0, 0.46]].map(([r, y]) => new THREE.Vector2(r, y)), 18)
    const gold = std('#f5c542', { roughness: 0.28, metalness: 0.75 })
    L.achievements.forEach((a, i) => {
      const x = L.ACHIEVEMENT_ROW.x0 + i * L.ACHIEVEMENT_ROW.step, z = L.ACHIEVEMENT_ROW.z, h = heights[i] ?? 2.2
      const g = new THREE.Group(); g.position.set(x, 0, z)
      g.add(mesh(new RoundedBoxGeometry(3.7, h, 2.2, 2, 0.12), std(cols[i % cols.length], { roughness: 0.6 }), 0, h / 2, 0))
      g.add(mesh(new THREE.PlaneGeometry(3.2, 2.0), new THREE.MeshStandardMaterial({ map: T.statTexture(a.big, a.label, cols[i % cols.length]), roughness: 0.85 }), 0, h - 1.15, 1.112, 'receive'))
      add(g)
      const cup = mesh(cupGeo, gold); cup.position.set(x, h, z); cup.scale.setScalar(1.15); scene.add(cup); trophies.push(cup)
      boxBody(p, 1.85, h / 2, 1.1, { x, y: h / 2, z })
    })
  }

  /* ---- signposts ---- */
  for (const s of L.SIGNS) {
    const g = new THREE.Group(); g.position.set(s.x, 0, s.z)
    const top = 1.6 + s.rows.length * 0.95
    g.add(mesh(new THREE.CylinderGeometry(0.09, 0.11, top + 0.3, 8), legMat, 0, (top + 0.3) / 2, -0.12))
    s.rows.forEach((r, i) => {
      const y = top - i * 0.95
      g.add(mesh(new RoundedBoxGeometry(4.3, 0.84, 0.12, 2, 0.05), std(L.COLORS.cream), 0, y, 0))
      g.add(mesh(new THREE.PlaneGeometry(4.2, 0.84), new THREE.MeshStandardMaterial({ map: T.signTexture(r.text, r.dir), roughness: 0.8 }), 0, y, 0.065, 'receive'))
    })
    add(g)
    cylinderBody(p, 0.16, 0.16, 4, { x: s.x, y: 2, z: s.z - 0.12 }, 8)
  }

  /* ---- trees and rocks (instanced) ---- */
  {
    const r = rng(42)
    const clear = (x: number, z: number, margin: number) => {
      for (const [cx, cz, hw, hd] of L.KEEP_CLEAR) if (Math.abs(x - cx) < hw + margin && Math.abs(z - cz) < hd + margin) return false
      for (const rd of L.ROADS) {
        const [ax, az] = rd.a, [bx, bz] = rd.b, dx = bx - ax, dz = bz - az, len2 = dx * dx + dz * dz
        const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / len2))
        if (Math.hypot(x - (ax + dx * t), z - (az + dz * t)) < rd.w / 2 + margin + 1.5) return false
      }
      return true
    }
    const spots: [number, number, number][] = []
    const far = (x: number, z: number, d: number) => spots.every(([sx, sz]) => Math.hypot(sx - x, sz - z) > d)
    const want = o.low ? 55 : 95
    for (let i = 0; i < 4000 && spots.length < want; i++) {
      const x = L.BOUNDS.minX + 2 + r() * (L.BOUNDS.maxX - L.BOUNDS.minX - 4), z = L.BOUNDS.minZ + 2 + r() * (L.BOUNDS.maxZ - L.BOUNDS.minZ - 4)
      // more trees towards the edges, fewer in the middle of the map
      const edge = Math.min(x - L.BOUNDS.minX, L.BOUNDS.maxX - x, z - L.BOUNDS.minZ, L.BOUNDS.maxZ - z)
      if (edge > 14 && r() < 0.55) continue
      if (clear(x, z, 1.5) && far(x, z, 3.6)) spots.push([x, z, 0.8 + r() * 0.6])
    }
    const n = spots.length
    const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.16, 0.24, 1.4, 6), std('#8a5a44'), n)
    const crownA = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1.15, 0), std('#3f9b6c', { flatShading: true }), n)
    const crownB = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.75, 0), std('#5cb87f', { flatShading: true }), n)
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), pos = new THREE.Vector3()
    spots.forEach(([x, z, s], i) => {
      e.set(0, r() * 6.28, 0); q.setFromEuler(e)
      m4.compose(pos.set(x, 0.7 * s, z), q, sc.setScalar(s)); trunk.setMatrixAt(i, m4)
      m4.compose(pos.set(x, 2.05 * s, z), q, sc.setScalar(s)); crownA.setMatrixAt(i, m4)
      e.set(r(), r() * 6.28, 0); q.setFromEuler(e)
      m4.compose(pos.set(x + 0.35 * s, 2.85 * s, z - 0.2 * s), q, sc.setScalar(s)); crownB.setMatrixAt(i, m4)
      cylinderBody(p, 0.3 * s, 0.3 * s, 2.6 * s, { x, y: 1.3 * s, z }, 6)
    })
    for (const im of [trunk, crownA, crownB]) { im.castShadow = true; im.receiveShadow = true; im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere(); scene.add(im) }

    const rocks: [number, number, number][] = []
    for (let i = 0; i < 3000 && rocks.length < (o.low ? 18 : 32); i++) {
      const x = L.BOUNDS.minX + r() * (L.BOUNDS.maxX - L.BOUNDS.minX), z = L.BOUNDS.minZ + r() * (L.BOUNDS.maxZ - L.BOUNDS.minZ)
      if (clear(x, z, 1) && far(x, z, 2.2) && rocks.every(([a, b]) => Math.hypot(a - x, b - z) > 3)) rocks.push([x, z, 0.35 + r() * 0.55])
    }
    const rock = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), std('#b49cc4', { flatShading: true, roughness: 0.9 }), rocks.length)
    rocks.forEach(([x, z, s], i) => {
      e.set(r() * 3, r() * 6.28, r() * 3); q.setFromEuler(e)
      m4.compose(pos.set(x, s * 0.45, z), q, sc.set(s * (1 + r() * 0.5), s * 0.8, s)); rock.setMatrixAt(i, m4)
      sphereBody(p, s * 0.9, { x, y: s * 0.3, z })
    })
    rock.castShadow = true; rock.receiveShadow = true; rock.instanceMatrix.needsUpdate = true; rock.computeBoundingSphere(); scene.add(rock)
  }

  function resetGroup(list: Dyn[]) {
    for (const d of list) {
      d.body.position.copy(d.home.p); d.body.quaternion.copy(d.home.q)
      d.body.velocity.setZero(); d.body.angularVelocity.setZero(); d.body.sleep()
    }
  }

  /** Lift the letters into the sky so they can rain down when the visitor presses Start. */
  function stageLetters() {
    letters.forEach((d, i) => { d.body.position.set(d.home.p.x, d.home.p.y + 7 + i * 0.45, d.home.p.z); d.body.velocity.setZero(); d.body.angularVelocity.setZero(); d.body.sleep() })
  }
  function dropLetters() { letters.forEach((d) => d.body.wakeUp()) }

  return { dyn, pads, letters, cubes, pins, ball: ball!, trophies, resetPins: () => resetGroup([...pins, ball!]), stageLetters, dropLetters }
}
export type World = ReturnType<typeof buildWorld>
