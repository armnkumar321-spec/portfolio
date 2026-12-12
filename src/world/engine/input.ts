import type { DriveInput } from './car.ts'

export type UiAction = 'interact' | 'reset' | 'horn' | 'map' | 'help' | 'escape'

const FWD = ['ArrowUp', 'KeyW'], BACK = ['ArrowDown', 'KeyS'], LEFT = ['ArrowLeft', 'KeyA'], RIGHT = ['ArrowRight', 'KeyD']
const GAME_KEYS = new Set([...FWD, ...BACK, ...LEFT, ...RIGHT, 'Space', 'ShiftLeft', 'ShiftRight'])

/** Keyboard + on-screen joystick + gamepad, merged into one DriveInput. */
export class Input {
  enabled = true
  joystick = { x: 0, y: 0 }
  touchBoost = false
  onAction?: (a: UiAction) => void
  private keys = new Set<string>()
  private padPrev: boolean[] = []

  private down = (e: KeyboardEvent) => {
    const t = e.target as HTMLElement | null
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return
    if (e.metaKey || e.ctrlKey || e.altKey) return
    if (GAME_KEYS.has(e.code)) { e.preventDefault(); this.keys.add(e.code); return }
    if (e.repeat) return
    const map: Record<string, UiAction> = { Enter: 'interact', NumpadEnter: 'interact', KeyE: 'interact', KeyR: 'reset', KeyH: 'horn', KeyM: 'map', Slash: 'help', Escape: 'escape' }
    const a = map[e.code]
    if (a) { if (a === 'interact' && t?.tagName === 'BUTTON') return; this.onAction?.(a) }
  }
  private up = (e: KeyboardEvent) => { this.keys.delete(e.code) }
  private blur = () => { this.keys.clear() }

  attach() {
    addEventListener('keydown', this.down)
    addEventListener('keyup', this.up)
    addEventListener('blur', this.blur)
  }
  detach() {
    removeEventListener('keydown', this.down)
    removeEventListener('keyup', this.up)
    removeEventListener('blur', this.blur)
  }

  read(): DriveInput {
    const idle = { throttle: 0, steer: 0, boost: false, handbrake: false }
    if (!this.enabled) return idle
    const k = (codes: string[]) => codes.some((c) => this.keys.has(c))
    let throttle = (k(FWD) ? 1 : 0) - (k(BACK) ? 1 : 0)
    let steer = (k(RIGHT) ? 1 : 0) - (k(LEFT) ? 1 : 0)
    let boost = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.touchBoost
    let handbrake = this.keys.has('Space')
    // on-screen stick: up = forward
    const j = this.joystick
    if (Math.hypot(j.x, j.y) > 0.15) { throttle = throttle || Math.max(-1, Math.min(1, j.y * 1.25)); steer = steer || Math.max(-1, Math.min(1, j.x * 1.3)) }
    // first connected gamepad (standard mapping)
    const gp = typeof navigator !== 'undefined' && navigator.getGamepads ? [...navigator.getGamepads()].find((g) => g?.connected) : null
    if (gp) {
      const ax = gp.axes[0] ?? 0, rt = gp.buttons[7]?.value ?? 0, lt = gp.buttons[6]?.value ?? 0
      if (Math.abs(ax) > 0.15) steer = steer || ax
      if (rt - lt) throttle = throttle || rt - lt
      boost ||= !!gp.buttons[5]?.pressed
      handbrake ||= !!gp.buttons[1]?.pressed
      const edge = (i: number, a: UiAction) => { const p = !!gp.buttons[i]?.pressed; if (p && !this.padPrev[i]) this.onAction?.(a); this.padPrev[i] = p }
      edge(0, 'interact'); edge(2, 'horn'); edge(3, 'reset'); edge(9, 'map')
    }
    return { throttle, steer, boost, handbrake }
  }
}
