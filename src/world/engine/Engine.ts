import * as THREE from 'three'
import { FontLoader, type Font } from 'three/examples/jsm/loaders/FontLoader.js'
import { createPhysics, CANNON, type Physics } from './physics.ts'
import { CarPhysics, type DriveInput } from './car.ts'
import { CarVisual } from './carVisual.ts'
import { buildWorld, type World, type PadObj, type Dyn } from './build.ts'
import { configureTextures } from './textures.ts'
import { Input, type UiAction } from './input.ts'
import { Sound } from './audio.ts'
import { VIEW, SPAWN, ZONES, COLORS, type Pad, type ZoneId } from './layout.ts'

export interface Toast { id: string; title: string; body: string }
type Events = {
  pad: Pad | null
  action: Pad
  toast: Toast
  zone: ZoneId | null
  ui: UiAction
  lost: true
}
export interface EngineOpts { low: boolean; touch: boolean; muted: boolean; debug?: boolean; reducedMotion?: boolean }

const STEP = 1 / 60
const UP = new CANNON.Vec3(0, 1, 0)
const ease = (t: number) => 1 - (1 - t) ** 3

async function loadFonts() {
  if (!('fonts' in document)) return
  await Promise.all(['700 40px "Space Grotesk"', '600 20px "Inter"', '500 20px "Inter"', '500 20px "JetBrains Mono"'].map((f) => document.fonts.load(f).catch(() => null)))
}
async function hasPdf(url: string) {
  try { const r = await fetch(url, { method: 'HEAD' }); return r.ok && (r.headers.get('content-type') ?? '').includes('pdf') } catch { return false }
}

export class Engine {
  static async create(canvas: HTMLCanvasElement, opts: EngineOpts, progress: (p: number) => void, resumeUrl: string) {
    progress(0.45)
    const [font, hasResume] = await Promise.all([
      new FontLoader().loadAsync('/world/space-grotesk-bold.typeface.json'),
      hasPdf(resumeUrl),
      loadFonts(),
    ])
    progress(0.7)
    await new Promise((r) => setTimeout(r, 0))
    const e = new Engine(canvas, opts, { font, hasResume })
    progress(0.95)
    return e
  }

  readonly renderer: THREE.WebGLRenderer
  readonly scene = new THREE.Scene()
  readonly camera: THREE.PerspectiveCamera
  readonly physics: Physics
  readonly car: CarPhysics
  readonly carVis: CarVisual
  readonly world: World
  readonly input = new Input()
  readonly sound: Sound
  private sun: THREE.DirectionalLight
  private listeners = new Map<keyof Events, Set<(v: never) => void>>()
  private state: 'idle' | 'intro' | 'play' = 'idle'
  private introT = 0
  private clock = 0
  private acc = 0
  private lastInput: DriveInput = { throttle: 0, steer: 0, boost: false, handbrake: false }
  private activePad: PadObj | null = null
  private zone: ZoneId | null = null // current zone (null between zones)
  private visited = new Set<ZoneId>()
  private earned = new Set<string>()
  private strikeArmed = true
  private checkT = 0
  private camTarget = new THREE.Vector3()
  private camPos = new THREE.Vector3()
  private zoom = 1
  private disposed = false
  private ro?: ResizeObserver
  manual = false

  readonly opts: EngineOpts

  private constructor(canvas: HTMLCanvasElement, opts: EngineOpts, extra: { font: Font; hasResume: boolean }) {
    this.opts = opts
    const low = opts.low
    const r = new THREE.WebGLRenderer({ canvas, antialias: !low, powerPreference: 'high-performance', preserveDrawingBuffer: !!opts.debug })
    r.setPixelRatio(Math.min(devicePixelRatio || 1, low ? 1.35 : 1.75))
    r.shadowMap.enabled = true
    r.shadowMap.type = THREE.PCFShadowMap
    r.toneMapping = THREE.NeutralToneMapping
    r.toneMappingExposure = 1.02
    r.outputColorSpace = THREE.SRGBColorSpace
    this.renderer = r
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.emit('lost', true) })
    configureTextures({ anisotropy: Math.min(8, r.capabilities.getMaxAnisotropy()), scale: low ? 0.75 : 1 })

    this.scene.background = new THREE.Color(COLORS.fog)
    this.scene.fog = new THREE.Fog(COLORS.fog, 46, 125)
    this.camera = new THREE.PerspectiveCamera(VIEW.fov, 1, 0.5, 400)

    const hemi = new THREE.HemisphereLight('#fff1e2', '#c98763', 1.35)
    this.scene.add(hemi)
    const sun = new THREE.DirectionalLight('#fff0dc', 2.1)
    sun.castShadow = true
    const s = sun.shadow, R = 30
    s.mapSize.set(low ? 1024 : 2048, low ? 1024 : 2048)
    Object.assign(s.camera, { left: -R, right: R, top: R, bottom: -R, near: 1, far: 90 })
    s.bias = -0.0004; s.normalBias = 0.035; s.radius = 2
    this.scene.add(sun, sun.target)
    this.sun = sun

    this.physics = createPhysics()
    this.car = new CarPhysics(this.physics)
    this.car.setSpawn(SPAWN.x, SPAWN.z, SPAWN.yaw)
    this.carVis = new CarVisual(this.scene)
    this.world = buildWorld(this.scene, this.physics, { font: extra.font, touch: opts.touch, low, hasResume: extra.hasResume })
    this.world.stageLetters()
    for (const d of this.world.letters) d.mesh.visible = false
    this.sound = new Sound(opts.muted)
    this.hookSounds()

    this.input.onAction = (a) => this.onUi(a)
    this.input.attach()
    canvas.addEventListener('wheel', this.onWheel, { passive: true })
    this.resize()
    this.ro = new ResizeObserver(() => this.resize())
    this.ro.observe(canvas.parentElement ?? canvas)
    this.carVis.sync(this.car, 0)
    this.placeCamera(1, true)
    r.setAnimationLoop(this.frame)
    if (opts.debug) (window as unknown as { __engine: Engine }).__engine = this
  }

  /* ---------------- events ---------------- */
  on<K extends keyof Events>(k: K, fn: (v: Events[K]) => void) {
    let set = this.listeners.get(k)
    if (!set) { set = new Set(); this.listeners.set(k, set) }
    set.add(fn as (v: never) => void)
    return () => { set.delete(fn as (v: never) => void) }
  }
  private emit<K extends keyof Events>(k: K, v: Events[K]) { this.listeners.get(k)?.forEach((f) => (f as (v: Events[K]) => void)(v)) }

  /* ---------------- public API ---------------- */
  start() {
    if (this.state !== 'idle') return
    this.sound.init()
    this.state = 'intro'; this.introT = this.opts.reducedMotion ? 1 : 0
    for (const d of this.world.letters) d.mesh.visible = true
    this.world.dropLetters()
  }
  get started() { return this.state !== 'idle' }
  setInputEnabled(v: boolean) { this.input.enabled = v }
  setMuted(m: boolean) { this.sound.setMuted(m) }
  setJoystick(x: number, y: number) { this.input.joystick.x = x; this.input.joystick.y = y }
  setBoost(v: boolean) { this.input.touchBoost = v }
  horn() { this.sound.horn() }
  resetCar() { this.car.recover() }
  interact() {
    const p = this.activePad?.pad
    if (!p) return
    if (p.action.kind === 'resetPins') { this.world.resetPins(); this.strikeArmed = true; this.sound.blip(); return }
    this.emit('action', p)
  }
  teleport(id: ZoneId) {
    const z = ZONES.find((x) => x.id === id)
    if (!z) return
    this.car.place(z.spawn[0], z.spawn[1], z.spawn[2])
    this.carVis.sync(this.car, 0)
    this.placeCamera(1, true)
  }
  carState() { const p = this.car.chassis.position; return { x: p.x, z: p.z, yaw: this.car.yaw, speed: this.car.speed } }
  zoomBy(f: number) { this.zoom = THREE.MathUtils.clamp(this.zoom * f, 0.65, 1.6) }

  dispose() {
    this.disposed = true
    this.renderer.setAnimationLoop(null)
    this.input.detach()
    this.sound.dispose()
    this.ro?.disconnect()
    this.renderer.domElement.removeEventListener('wheel', this.onWheel)
    this.scene.traverse((o) => {
      const m = o as THREE.Mesh
      m.geometry?.dispose?.()
      const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : []
      for (const mt of mats) { for (const v of Object.values(mt)) if (v instanceof THREE.Texture) v.dispose(); mt.dispose() }
    })
    this.renderer.dispose()
  }

  /* ---------------- internals ---------------- */
  private onWheel = (e: WheelEvent) => this.zoomBy(e.deltaY > 0 ? 1.08 : 1 / 1.08)

  private onUi(a: UiAction) {
    if (!this.started) return
    if (a === 'interact') { if (this.input.enabled) this.interact(); return }
    if (a === 'reset') { if (this.input.enabled) this.resetCar(); return }
    if (a === 'horn') { this.sound.horn(); return }
    this.emit('ui', a)
  }

  private hookSounds() {
    const hook = (d: Dyn) => d.body.addEventListener('collide', (e: { contact: CANNON.ContactEquation }) => {
      const v = Math.abs(e.contact.getImpactVelocityAlongNormal()); if (v > 1.2) this.sound.impact(v, d.kind)
    })
    this.world.dyn.forEach(hook)
    this.car.chassis.addEventListener('collide', (e: { contact: CANNON.ContactEquation; body: CANNON.Body }) => {
      if (e.body.type === CANNON.Body.STATIC) { const v = Math.abs(e.contact.getImpactVelocityAlongNormal()); if (v > 2) this.sound.impact(v, 'car') }
    })
  }

  resize() {
    const el = this.renderer.domElement, w = el.clientWidth || innerWidth, h = el.clientHeight || innerHeight
    this.renderer.setSize(w, h, false)
    this.camera.aspect = w / h
    this.camera.updateProjectionMatrix()
  }

  private frame = (now: number) => {
    if (this.disposed || this.manual) return
    const t = now / 1000, dt = Math.min(0.05, this.clock ? t - this.clock : STEP)
    this.clock = t
    this.update(dt)
    this.renderer.render(this.scene, this.camera)
  }

  /** Advance the simulation by dt seconds (fixed physics steps inside). */
  update(dt: number, forced?: DriveInput) {
    const running = this.state !== 'idle'
    if (running) {
      const inp = forced ?? this.input.read()
      this.lastInput = inp
      this.acc += dt
      let n = 0
      while (this.acc >= STEP && n < 4) { this.car.drive(inp, STEP); this.physics.world.step(STEP); this.acc -= STEP; n++ }
      if (n === 4) this.acc = 0
      for (const d of this.world.dyn) {
        d.mesh.position.set(d.body.position.x, d.body.position.y, d.body.position.z)
        d.mesh.quaternion.set(d.body.quaternion.x, d.body.quaternion.y, d.body.quaternion.z, d.body.quaternion.w)
      }
      this.carVis.sync(this.car, dt)
      this.sound.engine(this.car.speed, inp.throttle, inp.boost)
      this.updatePads(dt)
      this.checkT += dt
      if (this.checkT > 0.25) { this.checkT = 0; this.checkProgress() }
    } else this.input.read()
    for (const c of this.world.trophies) c.rotation.y += dt * 0.7
    if (this.state === 'intro') { this.introT = Math.min(1, this.introT + dt / 2.4); if (this.introT >= 1) this.state = 'play' }
    this.placeCamera(dt)
  }

  private updatePads(dt: number) {
    const p = this.car.chassis.position
    let hit: PadObj | null = null
    for (const pd of this.world.pads) {
      const { x, z, w, d } = pd.pad
      if (!hit && Math.abs(p.x - x) < w / 2 + 0.2 && Math.abs(p.z - z) < d / 2 + 0.2) hit = pd
    }
    if (hit !== this.activePad) { this.activePad = hit; this.emit('pad', hit?.pad ?? null); if (hit) this.sound.blip() }
    for (const pd of this.world.pads) {
      const target = pd === hit ? 1 : 0
      pd.level += (target - pd.level) * Math.min(1, dt * 8)
      pd.glowMat.opacity = pd.level * (0.75 + 0.25 * Math.sin(this.clock * 6))
      pd.glow.visible = pd.level > 0.01
      pd.mesh.position.y = 0.035 + pd.level * 0.05
    }
  }

  private award(id: string, title: string, body: string) {
    if (this.earned.has(id)) return
    this.earned.add(id); this.sound.chime(); this.emit('toast', { id, title, body })
  }

  private checkProgress() {
    const w = this.world, tipped = (d: Dyn) => d.body.quaternion.vmult(UP).y < 0.55
    const p = this.car.chassis.position
    // zones
    let inZone: ZoneId | null = null
    for (const z of ZONES) if (Math.hypot(p.x - z.x, p.z - z.z) < z.r) { inZone = z.id; this.visited.add(z.id) }
    if (inZone !== this.zone) { this.zone = inZone; this.emit('zone', inZone) }
    if (this.visited.size === ZONES.length) this.award('explorer', 'Explorer', 'You visited every zone. Thanks for driving by!')
    if (this.state === 'play' && w.letters.every(tipped)) this.award('title', 'Title wrecker', 'You knocked over every letter of AMAN KUMAR.')
    if (this.state === 'play' && this.car.placedAt > 2 && this.car.airTime > 0.85 && Math.abs(this.car.speed) > 4) this.award('airtime', 'Airtime', 'That was a proper jump.')
    if (w.cubes.filter((d) => d.body.position.distanceTo(d.home.p) > 1).length >= 12) this.award('stack', 'Stack overflow', 'The skills wall came down.')
    if (this.strikeArmed && w.pins.every((d) => tipped(d) || d.body.position.distanceTo(d.home.p) > 1.2)) {
      this.strikeArmed = false
      this.earned.delete('strike')
      this.award('strike', 'STRIKE!', 'All ten pins down. Reset them from the pink pad.')
    }
  }

  private dir = new THREE.Vector3()
  private placeCamera(dt: number, snap = false) {
    const c = this.car.chassis
    const aspect = this.camera.aspect || 1.6
    // portrait phones: widen the lens a bit and pull back so the road ahead still fits
    const fit = aspect < 1 ? 1 + (1 - aspect) * 1.25 : 1
    const fov = aspect < 1 ? VIEW.fov + (1 - aspect) * 14 : VIEW.fov
    if (Math.abs(this.camera.fov - fov) > 0.01) { this.camera.fov = fov; this.camera.updateProjectionMatrix() }
    let dist = VIEW.distance * this.zoom * fit, pitch = VIEW.pitch, yaw = aspect < 1 ? VIEW.yaw * 0.45 : VIEW.yaw
    const tx = c.position.x + THREE.MathUtils.clamp(c.velocity.x * 0.22, -4, 4)
    const tz = c.position.z + THREE.MathUtils.clamp(c.velocity.z * 0.22, -4, 4) - 1.5
    const target = new THREE.Vector3(tx, 0.6, tz)
    if (this.state === 'idle') {
      // slow drift high above the start while the menu is up
      yaw = VIEW.yaw + Math.sin(this.clock * 0.15) * 0.25
      dist *= 2.1; pitch = 0.95
      target.set(0, 0, -6)
    } else if (this.state === 'intro') {
      const k = ease(this.introT)
      dist *= THREE.MathUtils.lerp(2.1, 1, k); pitch = THREE.MathUtils.lerp(0.95, VIEW.pitch, k)
      target.lerpVectors(new THREE.Vector3(0, 0, -6), target, k)
    }
    this.dir.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch))
    const k = snap ? 1 : 1 - Math.exp(-dt * (this.state === 'play' ? 5 : 3))
    this.camTarget.lerp(target, snap ? 1 : 1 - Math.exp(-dt * 6))
    if (snap) this.camTarget.copy(target)
    this.camPos.copy(this.camTarget).addScaledVector(this.dir, dist)
    if (snap) this.camera.position.copy(this.camPos); else this.camera.position.lerp(this.camPos, k)
    this.camera.lookAt(this.camTarget)
    // keep the shadow camera centred a little ahead of the view
    this.sun.target.position.set(this.camTarget.x, 0, this.camTarget.z - 6)
    this.sun.position.set(this.camTarget.x - 16, 30, this.camTarget.z + 14)
    this.sun.target.updateMatrixWorld()
  }

  /* ---------------- debug helpers (only with ?debug) ---------------- */
  /** Stop the RAF loop; drive the sim with advance() and draw with draw(). */
  setManual(on: boolean) { this.manual = on; if (!on) this.clock = 0 }
  advance(seconds: number, input: Partial<DriveInput> = {}) {
    const inp = { throttle: 0, steer: 0, boost: false, handbrake: false, ...input }
    const n = Math.round(seconds / STEP)
    for (let i = 0; i < n; i++) { this.clock += STEP; this.update(STEP, inp) }
  }
  draw() { this.renderer.render(this.scene, this.camera) }
  get lastDrive() { return this.lastInput }
}
