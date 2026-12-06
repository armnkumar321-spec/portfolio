// A tiny mutable input store shared by keyboard, the on-screen joystick and the render loop.
// Kept outside React state so the 60fps loop never triggers re-renders.
export const input = {
  x: 0, // -1 left .. 1 right (strafe / turn)
  y: 0, // -1 back .. 1 forward (move / pitch)
  up: false, // aircraft climb (Space)
  down: false, // aircraft descend (Shift / C)
  boost: false,
  camYaw: 0, // camera orbit yaw (mouse drag / Q,E)
  joyX: 0,
  joyY: 0,
}

const keys = new Set<string>()

function recompute() {
  const kx = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0)
  const ky = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0)
  input.x = Math.max(-1, Math.min(1, kx + input.joyX))
  input.y = Math.max(-1, Math.min(1, ky + input.joyY))
  input.up = keys.has('Space')
  input.down = keys.has('ShiftLeft') || keys.has('ShiftRight') || keys.has('KeyC')
  input.boost = keys.has('ShiftLeft') || keys.has('ShiftRight')
}

export function setJoystick(x: number, y: number) { input.joyX = x; input.joyY = y; recompute() }

const GAME_KEYS = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'ShiftLeft', 'ShiftRight', 'KeyC', 'KeyQ', 'KeyE'])

export function bindKeyboard() {
  const down = (e: KeyboardEvent) => {
    if ((e.target as HTMLElement)?.closest?.('input,textarea')) return
    if (GAME_KEYS.has(e.code)) e.preventDefault()
    keys.add(e.code); recompute()
  }
  const up = (e: KeyboardEvent) => { keys.delete(e.code); recompute() }
  const blur = () => { keys.clear(); recompute() }
  addEventListener('keydown', down); addEventListener('keyup', up); addEventListener('blur', blur)
  return () => { removeEventListener('keydown', down); removeEventListener('keyup', up); removeEventListener('blur', blur); blur() }
}

export function isHeld(code: string) { return keys.has(code) }
