import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { Sky } from '@react-three/drei'
import { useEffect, useMemo, useRef, type MutableRefObject } from 'react'
import * as THREE from 'three'
import { input } from './input'
import { locations, WORLD_RADIUS, radiusOf, type Location } from './data'

export interface WorldState {
  mode: 'walk' | 'fly'
  paused: boolean
  player: THREE.Vector3
  heading: number
  camYaw: number
  plane: { pos: THREE.Vector3; yaw: number; pitch: number; roll: number }
  near: string | null
  teleport: [number, number] | null
  attract: boolean // landing-page mode: orbiting cinematic camera, nobody at the controls
  attractYaw: number
  swoop: number // seconds left of the slow camera swoop from orbit down to the player
}

export function createWorldState(): WorldState {
  return {
    mode: 'walk', paused: false, player: new THREE.Vector3(0, 0, 32), heading: Math.PI, camYaw: 0,
    plane: { pos: new THREE.Vector3(...padPark()), yaw: 0, pitch: 0, roll: 0 }, near: null, teleport: null, attract: true, attractYaw: 0.6, swoop: 0,
  }
}
function padPark(): [number, number, number] { const p = locations.find((l) => l.id === 'pad')!.pos; return [p[0], 0.6, p[1]] }

const GROUND = WORLD_RADIUS - 3
// circles the player can't walk through (x, z, radius)
const colliders: [number, number, number][] = []

/* ---------- shared materials / textures ---------- */
function windowTexture(seed: number, tint: string) {
  const c = document.createElement('canvas'); c.width = 64; c.height = 128
  const g = c.getContext('2d')!; g.fillStyle = '#0b1020'; g.fillRect(0, 0, 64, 128)
  let s = seed; const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280)
  for (let y = 4; y < 124; y += 8) for (let x = 4; x < 60; x += 8) if (rnd() > 0.45) { g.fillStyle = rnd() > 0.8 ? tint : '#fde68a'; g.globalAlpha = 0.5 + rnd() * 0.5; g.fillRect(x, y, 4, 4) }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter
  return t
}

/* ---------- environment ---------- */
function Island() {
  return <group>
    <mesh position={[0, -0.5, 0]} receiveShadow><cylinderGeometry args={[WORLD_RADIUS, WORLD_RADIUS + 6, 1, 64]} /><meshStandardMaterial color="#e8d3a1" roughness={1} /></mesh>
    <mesh position={[0, 0.01, 0]} rotation-x={-Math.PI / 2} receiveShadow><circleGeometry args={[WORLD_RADIUS - 5, 64]} /><meshStandardMaterial color="#3f7d4a" roughness={0.95} /></mesh>
    {/* paths from the centre plaza to each location */}
    {locations.map((l) => { const len = Math.hypot(l.pos[0], l.pos[1]); const a = Math.atan2(l.pos[0], l.pos[1])
      return <mesh key={l.id} position={[l.pos[0] / 2, 0.02, l.pos[1] / 2]} rotation={[-Math.PI / 2, 0, a]} receiveShadow><planeGeometry args={[2.4, len]} /><meshStandardMaterial color="#c9b48a" roughness={1} /></mesh> })}
    <mesh position={[0, 0.03, 0]} rotation-x={-Math.PI / 2}><ringGeometry args={[4, 5.2, 48]} /><meshStandardMaterial color="#22d3ee" emissive="#22d3ee" emissiveIntensity={0.6} /></mesh>
    <mesh position={[0, -0.6, 0]} rotation-x={-Math.PI / 2}><circleGeometry args={[600, 48]} /><meshStandardMaterial color="#0e7490" roughness={0.15} metalness={0.35} /></mesh>
  </group>
}

function Palm({ x, z, h = 5 }: { x: number; z: number; h?: number }) {
  return <group position={[x, 0, z]}>
    <mesh position={[0, h / 2, 0]} castShadow><cylinderGeometry args={[0.15, 0.25, h, 6]} /><meshStandardMaterial color="#8b6b4a" /></mesh>
    {[0, 1, 2, 3, 4].map((i) => <mesh key={i} position={[Math.sin(i * 1.26) * 1.1, h, Math.cos(i * 1.26) * 1.1]} rotation={[Math.cos(i * 1.26) * 0.9, 0, -Math.sin(i * 1.26) * 0.9]} castShadow>
      <boxGeometry args={[0.5, 0.08, 2.4]} /><meshStandardMaterial color="#2f8f46" /></mesh>)}
  </group>
}

function Scatter({ low }: { low: boolean }) {
  const trees = useMemo(() => {
    const out: [number, number, number][] = []; let s = 7; const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280)
    for (let i = 0; out.length < (low ? 18 : 40) && i < 400; i++) {
      const a = rnd() * Math.PI * 2, r = 8 + rnd() * (GROUND - 10), x = Math.sin(a) * r, z = Math.cos(a) * r
      if (locations.some((l) => Math.hypot(l.pos[0] - x, l.pos[1] - z) < 10)) continue
      if (locations.some((l) => { const len = Math.hypot(l.pos[0], l.pos[1]); const t = (x * l.pos[0] + z * l.pos[1]) / (len * len); if (t < 0 || t > 1) return false; return Math.hypot(x - l.pos[0] * t, z - l.pos[1] * t) < 3 })) continue
      out.push([x, z, 4 + rnd() * 3])
    }
    return out
  }, [low])
  useEffect(() => { trees.forEach(([x, z]) => colliders.push([x, z, 0.6])) }, [trees])
  return <>{trees.map(([x, z, h], i) => <Palm key={i} x={x} z={z} h={h} />)}</>
}

/* ---------- locations ---------- */
function Beacon({ l, onPick }: { l: Location; onPick: (id: string) => void }) {
  const beam = useRef<THREE.Mesh>(null!)
  useFrame((s) => { const m = beam.current.material as THREE.MeshBasicMaterial; m.opacity = 0.18 + Math.sin(s.clock.elapsedTime * 2 + l.pos[0]) * 0.06 })
  const pick = (e: ThreeEvent<MouseEvent>) => { e.stopPropagation(); onPick(l.id) }
  return <group position={[l.pos[0], 0, l.pos[1]]}>
    <mesh ref={beam} position={[0, 14, 0]} onClick={pick}><cylinderGeometry args={[0.6, 1.4, 28, 16, 1, true]} /><meshBasicMaterial color={l.color} transparent opacity={0.2} depthWrite={false} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} /></mesh>
    <mesh position={[0, 0.05, 0]} rotation-x={-Math.PI / 2}><ringGeometry args={[radiusOf(l) - 0.4, radiusOf(l), 64]} /><meshBasicMaterial color={l.color} transparent opacity={0.5} /></mesh>
  </group>
}

function City({ l, low }: { l: Location; low: boolean }) {
  const tex = useMemo(() => [windowTexture(3, '#22d3ee'), windowTexture(11, '#f472b6'), windowTexture(29, '#a78bfa')], [])
  const blocks = useMemo(() => { const b: [number, number, number, number][] = []; let s = 5; const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280)
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { if ((i === 0 && j === 0) || (low && r() > 0.6)) continue; b.push([i * 4.2 + r(), j * 4.2 + r(), 2.2 + r() * 1.2, 6 + r() * 16]) }
    return b }, [low])
  useEffect(() => { blocks.forEach(([x, z, w]) => colliders.push([l.pos[0] + x, l.pos[1] + z, w * 0.75])) }, [blocks, l])
  return <group position={[l.pos[0], 0, l.pos[1]]}>{blocks.map(([x, z, w, h], i) => { const t = tex[i % 3].clone(); t.repeat.set(1, Math.round(h / 4)); t.needsUpdate = true
    return <mesh key={i} position={[x, h / 2, z]} castShadow><boxGeometry args={[w, h, w]} /><meshStandardMaterial color="#111827" map={t} emissiveMap={t} emissive="#ffffff" emissiveIntensity={0.9} metalness={0.6} roughness={0.3} /></mesh> })}
  </group>
}

function HQ({ l }: { l: Location }) {
  useEffect(() => { colliders.push([l.pos[0] - 4, l.pos[1] - 2, 5]) }, [l])
  return <group position={[l.pos[0] - 4, 0, l.pos[1] - 2]}>
    <mesh position={[0, 5, 0]} castShadow><boxGeometry args={[9, 10, 7]} /><meshStandardMaterial color="#1e293b" metalness={0.9} roughness={0.12} envMapIntensity={1} /></mesh>
    {[2, 4.5, 7, 9.5].map((y) => <mesh key={y} position={[0, y, 3.52]}><boxGeometry args={[8.6, 0.25, 0.05]} /><meshStandardMaterial color="#8b5cf6" emissive="#8b5cf6" emissiveIntensity={2} /></mesh>)}
    <mesh position={[0, 10.1, 0]}><cylinderGeometry args={[2.6, 2.6, 0.2, 6]} /><meshStandardMaterial color="#334155" emissive="#22d3ee" emissiveIntensity={0.25} /></mesh>
    <mesh position={[5.2, 7, 0]} rotation-z={0.3}><boxGeometry args={[0.15, 6, 4]} /><meshStandardMaterial color="#22d3ee" emissive="#22d3ee" emissiveIntensity={1.4} transparent opacity={0.55} /></mesh>
  </group>
}

function Tower({ l }: { l: Location }) {
  const g = useRef<THREE.Group>(null!)
  useFrame((_, d) => { g.current.rotation.y += d * 0.4 })
  useEffect(() => { colliders.push([l.pos[0] - 3, l.pos[1], 2.2]) }, [l])
  return <group position={[l.pos[0] - 3, 0, l.pos[1]]}>
    <mesh position={[0, 9, 0]} castShadow><cylinderGeometry args={[1.2, 2, 18, 12]} /><meshStandardMaterial color="#0f172a" metalness={0.8} roughness={0.25} /></mesh>
    <group ref={g}>{[4, 8, 12, 16].map((y, i) => <mesh key={y} position={[0, y, 0]} rotation-x={Math.PI / 2 + i * 0.1}><torusGeometry args={[2.6 - i * 0.25, 0.08, 8, 48]} /><meshStandardMaterial color="#34d399" emissive="#34d399" emissiveIntensity={2} /></mesh>)}</group>
  </group>
}

function Arena({ l }: { l: Location }) {
  return <group position={[l.pos[0], 0, l.pos[1]]}>
    <mesh position={[0, 0.06, 0]} rotation-x={-Math.PI / 2}><circleGeometry args={[5, 48]} /><meshStandardMaterial color="#1f1530" emissive="#f472b6" emissiveIntensity={0.15} /></mesh>
    {[0, 1, 2, 3, 4, 5].map((i) => <mesh key={i} position={[Math.sin(i * 1.047) * 5.6, 1.8, Math.cos(i * 1.047) * 5.6]} castShadow><boxGeometry args={[0.5, 3.6, 0.5]} /><meshStandardMaterial color="#f472b6" emissive="#f472b6" emissiveIntensity={1.2} /></mesh>)}
  </group>
}

function Pad({ l }: { l: Location }) {
  return <group position={[l.pos[0], 0, l.pos[1]]}>
    <mesh position={[0, 0.15, 0]} receiveShadow><cylinderGeometry args={[5, 5.4, 0.3, 6]} /><meshStandardMaterial color="#1f2937" metalness={0.5} roughness={0.5} /></mesh>
    <mesh position={[0, 0.32, 0]} rotation-x={-Math.PI / 2}><ringGeometry args={[3.6, 4, 6]} /><meshStandardMaterial color="#f97316" emissive="#f97316" emissiveIntensity={1.5} /></mesh>
  </group>
}

/* ---------- player ---------- */
function Explorer({ w }: { w: MutableRefObject<WorldState> }) {
  const root = useRef<THREE.Group>(null!), legL = useRef<THREE.Group>(null!), legR = useRef<THREE.Group>(null!), armL = useRef<THREE.Group>(null!), armR = useRef<THREE.Group>(null!)
  const phase = useRef(0), speed = useRef(0), lookFrom = useRef(new THREE.Vector3(0, 3, 0))
  const { camera } = useThree()
  const tmp = useMemo(() => ({ cam: new THREE.Vector3(), look: new THREE.Vector3() }), [])

  useFrame((_, dt) => {
    dt = Math.min(dt, 0.05)
    const s = w.current
    if (s.teleport) { s.player.set(s.teleport[0], 0, s.teleport[1]); s.teleport = null; if (s.swoop <= 0) camera.position.set(s.player.x + Math.sin(s.camYaw) * 9, 5, s.player.z + Math.cos(s.camYaw) * 9) }
    root.current.visible = s.mode === 'walk'
    if (s.attract) { lookFrom.current.set(0, 4, 0); root.current.position.set(s.player.x, 0, s.player.z); root.current.rotation.y = s.heading; legL.current.rotation.x = legR.current.rotation.x = armL.current.rotation.x = armR.current.rotation.x = 0; return }
    if (s.mode !== 'walk') return
    let mx = 0, mz = 0
    if (!s.paused) {
      const fx = -Math.sin(s.camYaw), fz = -Math.cos(s.camYaw), rx = Math.cos(s.camYaw), rz = -Math.sin(s.camYaw)
      mx = fx * input.y + rx * input.x; mz = fz * input.y + rz * input.x
    }
    const mag = Math.min(1, Math.hypot(mx, mz)), run = input.boost ? 1.7 : 1
    const target = mag * 7 * run
    speed.current += (target - speed.current) * Math.min(1, dt * 10)
    if (mag > 0.05) {
      const len = Math.hypot(mx, mz); mx /= len; mz /= len
      const h = Math.atan2(mx, mz); let d = h - s.heading; d = Math.atan2(Math.sin(d), Math.cos(d)); s.heading += d * Math.min(1, dt * 12)
      if (input.y > 0.5 && Math.abs(input.x) < 0.3) { let c = s.heading + Math.PI - s.camYaw; c = Math.atan2(Math.sin(c), Math.cos(c)); s.camYaw += c * dt * 1.5 }
    }
    const p = s.player
    p.x += Math.sin(s.heading) * speed.current * dt; p.z += Math.cos(s.heading) * speed.current * dt
    const r = Math.hypot(p.x, p.z); if (r > GROUND) { p.x *= GROUND / r; p.z *= GROUND / r }
    for (const [cx, cz, cr] of colliders) { const dx = p.x - cx, dz = p.z - cz, d = Math.hypot(dx, dz), m = cr + 0.5; if (d < m && d > 0.0001) { p.x = cx + (dx / d) * m; p.z = cz + (dz / d) * m } }

    // walk cycle
    phase.current += dt * speed.current * 1.6
    const sw = Math.sin(phase.current) * Math.min(1, speed.current / 5) * 0.8
    legL.current.rotation.x = sw; legR.current.rotation.x = -sw; armL.current.rotation.x = -sw * 0.8; armR.current.rotation.x = sw * 0.8
    root.current.position.set(p.x, Math.abs(Math.cos(phase.current)) * 0.08 * Math.min(1, speed.current / 5), p.z)
    root.current.rotation.y = s.heading

    // third-person camera
    tmp.cam.set(p.x + Math.sin(s.camYaw) * 9, 4.6, p.z + Math.cos(s.camYaw) * 9)
    const k = s.swoop > 0 ? dt * (1.2 + (1.6 - s.swoop) * 3) : dt * 5
    s.swoop = Math.max(0, s.swoop - dt)
    camera.position.lerp(tmp.cam, Math.min(1, k))
    tmp.look.set(p.x, 1.6, p.z)
    if (s.swoop > 0) { tmp.look.lerp(lookFrom.current, s.swoop / 1.6) } else lookFrom.current.copy(tmp.look)
    camera.lookAt(tmp.look)
  })

  const suit = <meshStandardMaterial color="#1f2937" roughness={0.6} />
  const glow = <meshStandardMaterial color="#22d3ee" emissive="#22d3ee" emissiveIntensity={1.5} />
  return <group ref={root}>
    <mesh position={[0, 1.45, 0]} castShadow><boxGeometry args={[0.7, 0.85, 0.4]} />{suit}</mesh>
    <mesh position={[0, 1.45, 0.205]}><boxGeometry args={[0.5, 0.05, 0.02]} />{glow}</mesh>
    <mesh position={[0, 1.5, -0.32]} castShadow><boxGeometry args={[0.55, 0.65, 0.25]} /><meshStandardMaterial color="#374151" /></mesh>
    <mesh position={[0, 2.1, 0]} castShadow><sphereGeometry args={[0.27, 16, 16]} /><meshStandardMaterial color="#c08a6a" /></mesh>
    <mesh position={[0, 2.22, -0.03]}><sphereGeometry args={[0.28, 16, 16, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color="#111" /></mesh>
    <mesh position={[0, 2.12, 0.24]}><boxGeometry args={[0.36, 0.08, 0.06]} />{glow}</mesh>
    {([[armL, -0.46], [armR, 0.46]] as const).map(([ref, x], i) => <group key={i} ref={ref} position={[x, 1.82, 0]}><mesh position={[0, -0.38, 0]} castShadow><boxGeometry args={[0.2, 0.78, 0.22]} />{suit}</mesh></group>)}
    {([[legL, -0.18], [legR, 0.18]] as const).map(([ref, x], i) => <group key={i} ref={ref} position={[x, 1.03, 0]}><mesh position={[0, -0.5, 0]} castShadow><boxGeometry args={[0.26, 1, 0.28]} /><meshStandardMaterial color="#111827" /></mesh><mesh position={[0, -0.98, 0.06]}><boxGeometry args={[0.28, 0.12, 0.4]} />{glow}</mesh></group>)}
  </group>
}

/* ---------- aircraft ---------- */
function VTOL({ w }: { w: MutableRefObject<WorldState> }) {
  const root = useRef<THREE.Group>(null!), body = useRef<THREE.Group>(null!)
  const { camera } = useThree()
  const tmp = useMemo(() => ({ cam: new THREE.Vector3(), look: new THREE.Vector3() }), [])
  useFrame((_, dt) => {
    dt = Math.min(dt, 0.05)
    const s = w.current, pl = s.plane
    if (s.attract) {
      const t = performance.now() / 1000 * 0.22
      pl.pos.set(Math.sin(t) * 34, 15 + Math.sin(t * 2.3) * 2.5, Math.cos(t) * 34)
      pl.yaw = Math.atan2(Math.cos(t), -Math.sin(t)); pl.roll = 0.32; pl.pitch = Math.cos(t * 2.3) * 0.08
    } else if (s.mode === 'fly' && !s.paused) {
      pl.yaw -= input.x * dt * 1.3
      const climb = (input.up ? 1 : 0) - (input.down && !input.boost ? 1 : 0) + input.y * 0.8
      pl.pitch += (climb * 0.35 - pl.pitch) * Math.min(1, dt * 3)
      pl.roll += (input.x * 0.6 - pl.roll) * Math.min(1, dt * 4)
      const sp = 20
      pl.pos.x += Math.sin(pl.yaw) * sp * dt; pl.pos.z += Math.cos(pl.yaw) * sp * dt
      pl.pos.y = THREE.MathUtils.clamp(pl.pos.y + climb * 9 * dt, 4, 45)
      const r = Math.hypot(pl.pos.x, pl.pos.z)
      if (r > WORLD_RADIUS * 1.7) { const toC = Math.atan2(-pl.pos.x, -pl.pos.z); let d = toC - pl.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); pl.yaw += d * dt * 1.2 }
      tmp.cam.set(pl.pos.x - Math.sin(pl.yaw) * 14, pl.pos.y + 5, pl.pos.z - Math.cos(pl.yaw) * 14)
      camera.position.lerp(tmp.cam, Math.min(1, dt * 4))
      tmp.look.set(pl.pos.x + Math.sin(pl.yaw) * 6, pl.pos.y, pl.pos.z + Math.cos(pl.yaw) * 6); camera.lookAt(tmp.look)
    }
    root.current.position.copy(pl.pos); root.current.rotation.set(0, pl.yaw, 0)
    body.current.rotation.set(-pl.pitch, 0, -pl.roll)
  })
  const hull = <meshStandardMaterial color="#e5e7eb" metalness={0.7} roughness={0.25} />
  const eng = <meshStandardMaterial color="#22d3ee" emissive="#22d3ee" emissiveIntensity={3} />
  return <group ref={root}><group ref={body}>
    <mesh rotation-x={Math.PI / 2} castShadow><capsuleGeometry args={[0.7, 3.4, 6, 12]} />{hull}</mesh>
    <mesh position={[0, 0.35, 1.2]}><sphereGeometry args={[0.55, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color="#0ea5e9" metalness={0.9} roughness={0.05} /></mesh>
    <mesh position={[0, 0, -0.2]} castShadow><boxGeometry args={[6.4, 0.12, 1.4]} />{hull}</mesh>
    <mesh position={[0, 0.7, -2]} castShadow><boxGeometry args={[0.12, 1.2, 0.9]} />{hull}</mesh>
    {[[-3, -0.2], [3, -0.2], [-1.4, -2.1], [1.4, -2.1]].map(([x, z], i) => <group key={i} position={[x, -0.15, z]}>
      <mesh><cylinderGeometry args={[0.45, 0.45, 0.35, 16]} /><meshStandardMaterial color="#374151" /></mesh>
      <mesh position={[0, -0.2, 0]}><cylinderGeometry args={[0.35, 0.35, 0.05, 16]} />{eng}</mesh></group>)}
  </group></group>
}

/* ---------- landing-page orbit camera ---------- */
function AttractCam({ w }: { w: MutableRefObject<WorldState> }) {
  const tgt = useMemo(() => new THREE.Vector3(), [])
  useFrame(({ camera, pointer, size }, dt) => {
    const s = w.current; if (!s.attract) return
    dt = Math.min(dt, 0.05)
    s.attractYaw += dt * 0.05
    const a = s.attractYaw + pointer.x * 0.12, r = size.width < size.height ? 96 : 72
    tgt.set(Math.sin(a) * r, 24 + pointer.y * 5, Math.cos(a) * r)
    camera.position.lerp(tgt, Math.min(1, dt * 1.8))
    // on wide screens aim left of the island so it sits on the right, clear of the headline
    const k = size.width > size.height * 1.2 ? 26 : 0
    camera.lookAt(-Math.cos(a) * k, 4, Math.sin(a) * k)
  })
  return null
}

/* ---------- screen-space labels (plain DOM, positioned every frame) ---------- */
export type LabelRefs = MutableRefObject<Record<string, HTMLElement | null>>
function LabelProjector({ labels }: { labels: LabelRefs }) {
  const v = useMemo(() => new THREE.Vector3(), [])
  useFrame(({ camera, size }) => {
    for (const l of locations) {
      const el = labels.current[l.id]; if (!el) continue
      v.set(l.pos[0], l.kind === 'city' || l.kind === 'tower' ? 21 : 12, l.pos[1])
      const dist = camera.position.distanceTo(v)
      v.project(camera)
      if (v.z > 1 || Math.abs(v.x) > 0.95 || v.y > 0.8 || v.y < -0.9) { el.style.opacity = '0'; el.style.pointerEvents = 'none'; continue }
      const x = (v.x * 0.5 + 0.5) * size.width, y = (-v.y * 0.5 + 0.5) * size.height
      const sc = THREE.MathUtils.clamp(40 / dist, 0.55, 1.15)
      el.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%) scale(${sc})`
      el.style.opacity = '1'; el.style.pointerEvents = 'auto'
    }
  })
  return null
}

/* ---------- proximity / drag ---------- */
function Probe({ w, onNear }: { w: MutableRefObject<WorldState>; onNear: (id: string | null) => void }) {
  useFrame(() => {
    const s = w.current; let best: string | null = null, bd = Infinity
    const p = s.mode === 'fly' ? s.plane.pos : s.player
    for (const l of locations) { const R = s.mode === 'fly' ? 18 : radiusOf(l), d = Math.hypot(l.pos[0] - p.x, l.pos[1] - p.z); if (d < R && d - R < bd) { bd = d - R; best = l.id } }
    if (best !== s.near) { s.near = best; onNear(best) }
  })
  return null
}

function useDragOrbit(w: MutableRefObject<WorldState>) {
  const { gl } = useThree()
  useEffect(() => {
    const el = gl.domElement; let down = false, lx = 0
    const pd = (e: PointerEvent) => { down = true; lx = e.clientX }
    const pm = (e: PointerEvent) => { if (!down) return; const dx = e.clientX - lx; lx = e.clientX; if (w.current.attract) w.current.attractYaw -= dx * 0.005; else if (w.current.mode === 'walk') w.current.camYaw -= dx * 0.006 }
    const pu = () => { down = false }
    el.addEventListener('pointerdown', pd); addEventListener('pointermove', pm); addEventListener('pointerup', pu)
    return () => { el.removeEventListener('pointerdown', pd); removeEventListener('pointermove', pm); removeEventListener('pointerup', pu) }
  }, [gl, w])
}
function DragOrbit({ w }: { w: MutableRefObject<WorldState> }) { useDragOrbit(w); return null }

export default function World({ w, low, onNear, onPick, labels, active = true }: { w: MutableRefObject<WorldState>; low: boolean; onNear: (id: string | null) => void; onPick: (id: string) => void; labels: LabelRefs; active?: boolean }) {
  useEffect(() => () => { colliders.length = 0 }, [])
  const byKind = (k: Location['kind']) => locations.find((l) => l.kind === k)!
  return <Canvas frameloop={active ? 'always' : 'never'} shadows={!low} dpr={low ? [0.75, 1] : [1, 1.5]} gl={{ antialias: !low, powerPreference: 'high-performance' }}
    camera={{ position: [50, 26, 50], fov: 55, near: 0.1, far: 900 }} className="touch-none">
    <color attach="background" args={['#f4c48a']} />
    <fog attach="fog" args={['#f2c79b', 60, 260]} />
    <Sky sunPosition={[80, 18, -100]} turbidity={6} rayleigh={2.2} mieCoefficient={0.006} mieDirectionalG={0.85} />
    <hemisphereLight args={['#ffe7c2', '#2b4a3a', 0.8]} />
    <directionalLight position={[40, 50, -30]} intensity={2.2} color="#ffd6a0" castShadow={!low}
      shadow-mapSize={[1024, 1024]} shadow-camera-left={-60} shadow-camera-right={60} shadow-camera-top={60} shadow-camera-bottom={-60} />
    <Island />
    <Scatter low={low} />
    <City l={byKind('city')} low={low} /><HQ l={byKind('hq')} /><Tower l={byKind('tower')} /><Arena l={byKind('arena')} /><Pad l={byKind('pad')} />
    {locations.filter((l) => l.kind === 'beach').map((l) => <group key={l.id}>{[[-4, 3], [5, 2], [3, -4]].map(([x, z], i) => <Palm key={i} x={l.pos[0] + x} z={l.pos[1] + z} h={6} />)}</group>)}
    {locations.map((l) => <Beacon key={l.id} l={l} onPick={onPick} />)}
    <Explorer w={w} /><VTOL w={w} />
    <Probe w={w} onNear={onNear} /><DragOrbit w={w} /><LabelProjector labels={labels} /><AttractCam w={w} />
  </Canvas>
}
