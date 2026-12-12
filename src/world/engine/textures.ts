// Everything with words on it is drawn on a 2D canvas and used as a texture.
import * as THREE from 'three'
import { COLORS, GROUND, ROADS, BOWLING, type IconName, type Decal, type Pad } from './layout.ts'
import type { Project } from '../../data/content.ts'

export const FONT = { display: '"Space Grotesk", system-ui, sans-serif', body: '"Inter", system-ui, sans-serif', mono: '"JetBrains Mono", ui-monospace, monospace' }
const INK = COLORS.ink

let anisotropy = 4
let scale = 1 // lower on weak devices
export function configureTextures(opts: { anisotropy: number; scale: number }) { anisotropy = opts.anisotropy; scale = opts.scale }

type Ctx = CanvasRenderingContext2D
function canvas(w: number, h: number): [HTMLCanvasElement, Ctx, number] {
  const c = document.createElement('canvas')
  c.width = Math.round(w * scale); c.height = Math.round(h * scale)
  const ctx = c.getContext('2d')!
  ctx.scale(scale, scale)
  return [c, ctx, scale]
}
function toTexture(c: HTMLCanvasElement, opts: { repeat?: boolean } = {}) {
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = anisotropy
  if (opts.repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping
  return t
}

const font = (weight: number, size: number, family: string) => `${weight} ${size}px ${family}`
function rr(ctx: Ctx, x: number, y: number, w: number, h: number, r: number) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r) }

/** Greedy word wrap with an ellipsis on the last allowed line. */
function wrap(ctx: Ctx, text: string, maxW: number, maxLines = 99) {
  const words = text.split(/\s+/).filter(Boolean), lines: string[] = []
  let line = ''
  for (const w of words) {
    const test = line ? `${line} ${w}` : w
    if (ctx.measureText(test).width <= maxW || !line) line = test
    else { lines.push(line); line = w }
  }
  if (line) lines.push(line)
  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines)
    let last = kept[maxLines - 1]
    while (last.length > 1 && ctx.measureText(`${last}…`).width > maxW) last = last.slice(0, -1)
    kept[maxLines - 1] = `${last.replace(/[\s,.;:—-]+$/, '')}…`
    return kept
  }
  return lines
}
/** Largest font size (<= max) at which `text` fits in maxW on `lines` lines. */
function fit(ctx: Ctx, text: string, weight: number, family: string, max: number, min: number, maxW: number, lines = 1) {
  for (let s = max; s > min; s -= 2) {
    ctx.font = font(weight, s, family)
    const l = wrap(ctx, text, maxW)
    if (l.length <= lines && l.every((x) => ctx.measureText(x).width <= maxW)) return s
  }
  return min
}
function rng(seed: number) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296) }
const alpha = (hex: string, a: number) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})` }

/* ---------------- icons ---------------- */
let GH: Path2D | null = null, LI: Path2D | null = null
const GH_D = 'M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.52-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.84 1.19 3.1 0 4.42-2.7 5.39-5.26 5.68.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5Z'
const LI_D = 'M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28ZM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13ZM7.12 20.45H3.56V9h3.56v11.45ZM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0Z'

export function drawIcon(ctx: Ctx, name: IconName, cx: number, cy: number, size: number, color: string) {
  ctx.save()
  ctx.translate(cx - size / 2, cy - size / 2)
  const k = size / 24
  ctx.scale(k, k)
  ctx.fillStyle = color; ctx.strokeStyle = color; ctx.lineWidth = 2.6; ctx.lineCap = 'round'; ctx.lineJoin = 'round'
  const line = (pts: number[][]) => { ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke() }
  switch (name) {
    case 'github': ctx.fill((GH ??= new Path2D(GH_D))); break
    case 'linkedin': ctx.fill((LI ??= new Path2D(LI_D))); break
    case 'code': line([[8, 6], [2, 12], [8, 18]]); line([[16, 6], [22, 12], [16, 18]]); line([[14, 4], [10, 20]]); break
    case 'bars': ctx.fillRect(3, 11, 5, 10); ctx.fillRect(9.5, 4, 5, 17); ctx.fillRect(16, 8, 5, 13); break
    case 'mail': rr(ctx, 2, 5, 20, 14, 2.5); ctx.stroke(); line([[3, 6.5], [12, 13], [21, 6.5]]); break
    case 'file': line([[6, 2], [15, 2], [20, 7], [20, 22], [6, 22], [6, 2]]); line([[14, 2], [14, 8], [20, 8]]); line([[9.5, 13], [16.5, 13]]); line([[9.5, 17], [16.5, 17]]); break
    case 'open': line([[9, 4], [20, 4], [20, 15]]); line([[20, 4], [5, 19]]); break
    case 'merge': {
      ctx.beginPath(); ctx.arc(6, 5, 2.6, 0, Math.PI * 2); ctx.stroke(); ctx.beginPath(); ctx.arc(6, 19, 2.6, 0, Math.PI * 2); ctx.stroke()
      ctx.beginPath(); ctx.arc(18, 13, 2.6, 0, Math.PI * 2); ctx.stroke()
      line([[6, 7.6], [6, 16.4]]); ctx.beginPath(); ctx.moveTo(6, 7.6); ctx.quadraticCurveTo(6, 13, 15.4, 13); ctx.stroke(); break
    }
    case 'reset': { ctx.beginPath(); ctx.arc(12, 12, 8, -Math.PI * 0.35, Math.PI * 1.45); ctx.stroke(); line([[17, 2.5], [17.6, 6.6], [13.6, 7.4]]); break }
    case 'window': rr(ctx, 2, 4, 20, 16, 2.5); ctx.stroke(); line([[2, 9], [22, 9]]); ctx.beginPath(); ctx.arc(5.5, 6.5, 0.9, 0, 7); ctx.arc(8.5, 6.5, 0.9, 0, 7); ctx.fill(); break
  }
  ctx.restore()
}

export function drawArrow(ctx: Ctx, dir: 'left' | 'right' | 'up' | 'down', cx: number, cy: number, s: number, color: string) {
  ctx.save(); ctx.translate(cx, cy)
  ctx.rotate({ up: 0, right: Math.PI / 2, down: Math.PI, left: -Math.PI / 2 }[dir])
  ctx.fillStyle = color
  ctx.beginPath(); ctx.moveTo(0, -s / 2); ctx.lineTo(s / 2, 0); ctx.lineTo(s / 5, 0); ctx.lineTo(s / 5, s / 2); ctx.lineTo(-s / 5, s / 2); ctx.lineTo(-s / 5, 0); ctx.lineTo(-s / 2, 0); ctx.closePath(); ctx.fill()
  ctx.restore()
}

function check(ctx: Ctx, x: number, y: number, s: number, color: string) {
  ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = s * 0.18; ctx.lineCap = 'round'; ctx.lineJoin = 'round'
  ctx.beginPath(); ctx.moveTo(x - s * 0.35, y); ctx.lineTo(x - s * 0.08, y + s * 0.28); ctx.lineTo(x + s * 0.4, y - s * 0.3); ctx.stroke(); ctx.restore()
}

function keycap(ctx: Ctx, x: number, y: number, w: number, h: number, label: string | null, dir?: 'left' | 'right' | 'up' | 'down') {
  ctx.fillStyle = alpha(INK, 0.16); rr(ctx, x, y + 6, w, h, 12); ctx.fill()
  ctx.fillStyle = COLORS.cream; rr(ctx, x, y, w, h, 12); ctx.fill()
  ctx.strokeStyle = alpha(INK, 0.25); ctx.lineWidth = 3; rr(ctx, x, y, w, h, 12); ctx.stroke()
  if (dir) drawArrow(ctx, dir, x + w / 2, y + h / 2, h * 0.42, INK)
  if (label) { ctx.fillStyle = INK; ctx.font = font(700, label.length > 2 ? 24 : 34, FONT.display); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(label, x + w / 2, y + h / 2 + 2); ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic' }
}

/* ---------------- ground ---------------- */
export function groundTexture() {
  const N = 2048
  const [c, ctx] = canvas(N, N)
  const ppu = N / GROUND.size
  const X = (x: number) => (x - (GROUND.cx - GROUND.size / 2)) * ppu
  const Z = (z: number) => (z - (GROUND.cz - GROUND.size / 2)) * ppu
  ctx.fillStyle = COLORS.ground; ctx.fillRect(0, 0, N, N)
  // soft blotches so the floor doesn't look flat
  const r = rng(7)
  for (let i = 0; i < 900; i++) {
    const x = r() * N, y = r() * N, rad = (20 + r() * 90)
    const g = ctx.createRadialGradient(x, y, 0, x, y, rad)
    const col = r() > 0.5 ? COLORS.groundLight : COLORS.groundDark
    g.addColorStop(0, alpha(col, 0.18 + r() * 0.12)); g.addColorStop(1, alpha(col, 0))
    ctx.fillStyle = g; ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2)
  }
  // tiny speckles
  for (let i = 0; i < 9000; i++) { ctx.fillStyle = alpha(r() > 0.5 ? '#ffffff' : '#9a5a3a', 0.05 + r() * 0.06); const s = 1 + r() * 2; ctx.fillRect(r() * N, r() * N, s, s) }
  // a lighter plaza under the title
  const g = ctx.createRadialGradient(X(0), Z(3), 0, X(0), Z(3), 16 * ppu)
  g.addColorStop(0, alpha(COLORS.groundLight, 0.9)); g.addColorStop(1, alpha(COLORS.groundLight, 0))
  ctx.fillStyle = g; ctx.fillRect(X(-16), Z(-13), 32 * ppu, 32 * ppu)
  // roads: darker edge, fill, dashed centre line
  ctx.lineCap = 'round'
  for (const pass of [0, 1, 2]) for (const rd of ROADS) {
    ctx.beginPath(); ctx.moveTo(X(rd.a[0]), Z(rd.a[1])); ctx.lineTo(X(rd.b[0]), Z(rd.b[1]))
    if (pass === 0) { ctx.strokeStyle = alpha('#b8704a', 0.35); ctx.lineWidth = (rd.w + 0.6) * ppu; ctx.setLineDash([]) }
    if (pass === 1) { ctx.strokeStyle = COLORS.road; ctx.lineWidth = rd.w * ppu; ctx.setLineDash([]) }
    if (pass === 2) { ctx.strokeStyle = alpha(COLORS.roadLine, 0.85); ctx.lineWidth = 0.24 * ppu; ctx.setLineDash([1.6 * ppu, 1.8 * ppu]); ctx.lineCap = 'butt' }
    ctx.stroke()
  }
  ctx.setLineDash([]); ctx.lineCap = 'round'
  // junction patches hide the crossing dashes
  for (const [x, z] of [[0, -25], [0, -58]]) { ctx.fillStyle = COLORS.road; rr(ctx, X(x - 2.5), Z(z - 2.5), 5 * ppu, 5 * ppu, 0.6 * ppu); ctx.fill() }
  // zebra crossing near the start
  ctx.fillStyle = alpha(COLORS.roadLine, 0.75)
  for (let i = 0; i < 5; i++) ctx.fillRect(X(-2.2 + i * 0.95), Z(-7.5), 0.55 * ppu, 1.8 * ppu)
  // bowling lane with gutters, boards and arrows
  const lx = BOWLING.x - 3, lw = 6, lz = BOWLING.laneZ1, ld = BOWLING.laneZ0 - BOWLING.laneZ1
  ctx.fillStyle = alpha('#8a4b33', 0.35); rr(ctx, X(lx - 0.7), Z(lz - 0.7), (lw + 1.4) * ppu, (ld + 1.4) * ppu, 0.8 * ppu); ctx.fill()
  ctx.fillStyle = '#f9d8b3'; ctx.fillRect(X(lx), Z(lz), lw * ppu, ld * ppu)
  ctx.strokeStyle = alpha('#c98a5f', 0.5); ctx.lineWidth = 1.5
  for (let i = 1; i < 12; i++) { ctx.beginPath(); ctx.moveTo(X(lx + i * lw / 12), Z(lz)); ctx.lineTo(X(lx + i * lw / 12), Z(lz + ld)); ctx.stroke() }
  for (let i = -2; i <= 2; i++) drawArrow(ctx, 'up', X(BOWLING.x + i * 1.1), Z(BOWLING.laneZ0 - 5 - Math.abs(i) * 0.6), 0.7 * ppu, alpha('#c2410c', 0.65))
  // lighter aprons under each board row / pedestal row so zones read as places
  const apron = (x0: number, z0: number, x1: number, z1: number) => { ctx.fillStyle = alpha(COLORS.groundLight, 0.7); rr(ctx, X(x0), Z(z0), (x1 - x0) * ppu, (z1 - z0) * ppu, 1.2 * ppu); ctx.fill() }
  apron(-76, -39, -7.5, -28.6); apron(-37, -72, -5, -61.6); apron(5, -71, 43, -63.5); apron(16.5, -40, 27.5, -29)
  apron(10.5, 5.6, 47.5, 10.4); apron(-35, -10, -16.5, -3.5)
  // fade the edges into the plain floor beyond the painted square
  const fade = N * 0.1
  const edge = (x0: number, y0: number, x1: number, y1: number, rx: number, ry: number, rw: number, rh: number) => {
    const eg = ctx.createLinearGradient(x0, y0, x1, y1); eg.addColorStop(0, alpha(COLORS.ground, 0)); eg.addColorStop(1, COLORS.ground)
    ctx.fillStyle = eg; ctx.fillRect(rx, ry, rw, rh)
  }
  edge(fade, 0, 0, 0, 0, 0, fade, N); edge(N - fade, 0, N, 0, N - fade, 0, fade, N)
  edge(0, fade, 0, 0, 0, 0, N, fade); edge(0, N - fade, 0, N, 0, N - fade, N, fade)
  const t = toTexture(c)
  t.generateMipmaps = true
  return t
}

/* ---------------- decals (zone titles on the ground) ---------------- */
export function decalTexture(d: Decal) {
  const W = 1024, H = Math.round((W * d.d) / d.w)
  const [c, ctx] = canvas(W, H)
  const hasSub = !!d.sub
  const titleSize = fit(ctx, d.title, 700, FONT.display, Math.round(H * (hasSub ? 0.5 : 0.7)), 30, W * 0.94)
  ctx.font = font(700, titleSize, FONT.display)
  const tw = ctx.measureText(d.title).width
  const x0 = (W - tw) / 2, ty = hasSub ? H * 0.52 : H * 0.72
  ctx.fillStyle = alpha(INK, 0.86); ctx.fillText(d.title, x0, ty)
  ctx.fillStyle = d.color; rr(ctx, x0, ty + H * 0.06, Math.min(tw, W * 0.3), H * 0.05, H * 0.025); ctx.fill()
  if (d.sub) {
    ctx.font = font(500, Math.round(H * 0.17), FONT.body); ctx.fillStyle = alpha(INK, 0.62)
    const sw = ctx.measureText(d.sub).width; ctx.fillText(d.sub, (W - sw) / 2, H * 0.92)
  }
  return toTexture(c)
}

export function subtitleTexture(text: string, w: number, d: number) {
  const W = 1400, H = Math.round((W * d) / w)
  const [c, ctx] = canvas(W, H)
  const s = fit(ctx, text, 600, FONT.body, Math.round(H * 0.5), 20, W * 0.96)
  ctx.font = font(600, s, FONT.body); ctx.fillStyle = alpha(INK, 0.72)
  const tw = ctx.measureText(text).width; ctx.fillText(text, (W - tw) / 2, H * 0.66)
  return toTexture(c)
}

export function controlsTexture(touch: boolean, w: number, d: number) {
  const W = 900, H = Math.round((W * d) / w)
  const [c, ctx] = canvas(W, H)
  ctx.fillStyle = alpha(COLORS.cream, 0.5); rr(ctx, 6, 6, W - 12, H - 12, 36); ctx.fill()
  ctx.strokeStyle = alpha(INK, 0.18); ctx.lineWidth = 4; ctx.setLineDash([16, 12]); rr(ctx, 6, 6, W - 12, H - 12, 36); ctx.stroke(); ctx.setLineDash([])
  ctx.fillStyle = alpha(INK, 0.85); ctx.font = font(700, 44, FONT.display); ctx.fillText(touch ? 'HOW TO DRIVE' : 'HOW TO DRIVE', 40, 76)
  if (touch) {
    ctx.font = font(500, 34, FONT.body); ctx.fillStyle = alpha(INK, 0.75)
    ;['Left stick: steer and drive', 'Boost button: go faster', 'Drive onto a pad, then tap Open', 'Map: jump to any zone'].forEach((l, i) => ctx.fillText(l, 40, 150 + i * 62))
    return toTexture(c)
  }
  const k = 74, gx = 60, gy = 120
  keycap(ctx, gx + k + 8, gy, k, k, null, 'up')
  keycap(ctx, gx, gy + k + 10, k, k, null, 'left'); keycap(ctx, gx + k + 8, gy + k + 10, k, k, null, 'down'); keycap(ctx, gx + 2 * (k + 8), gy + k + 10, k, k, null, 'right')
  ctx.fillStyle = alpha(INK, 0.6); ctx.font = font(500, 26, FONT.body); ctx.fillText('or W A S D', gx + 36, gy + 2 * k + 60)
  const rows: [string, string][] = [['SHIFT', 'Boost'], ['SPACE', 'Drift'], ['ENTER', 'Open a pad'], ['R', 'Reset car'], ['H', 'Horn']]
  rows.forEach(([key, what], i) => {
    const y = 104 + i * 64
    keycap(ctx, 372, y, key.length > 1 ? 150 : 62, 50, key)
    ctx.fillStyle = alpha(INK, 0.8); ctx.font = font(500, 30, FONT.body); ctx.fillText(what, 548, y + 36)
  })
  return toTexture(c)
}

/* ---------------- pads ---------------- */
export function padTexture(p: Pad, touch: boolean) {
  const W = 560, H = Math.round((W * p.d) / p.w)
  const [c, ctx] = canvas(W, H)
  ctx.fillStyle = alpha(INK, 0.18); rr(ctx, 10, 16, W - 20, H - 20, 30); ctx.fill()
  ctx.fillStyle = COLORS.cream; rr(ctx, 8, 8, W - 16, H - 22, 30); ctx.fill()
  ctx.strokeStyle = p.color; ctx.lineWidth = 9; rr(ctx, 12, 12, W - 24, H - 30, 26); ctx.stroke()
  const cy = (H - 14) / 2 + 4, ir = H * 0.24
  ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(30 + ir, cy, ir, 0, Math.PI * 2); ctx.fill()
  drawIcon(ctx, p.icon, 30 + ir, cy, ir * 1.05, '#ffffff')
  const tx = 30 + ir * 2 + 20, maxW = W - tx - 118
  const ls = fit(ctx, p.label, 700, FONT.display, 50, 20, maxW, 1)
  ctx.font = font(700, ls, FONT.display); ctx.fillStyle = INK; ctx.fillText(wrap(ctx, p.label, maxW, 1)[0], tx, cy - 2)
  ctx.font = font(500, fit(ctx, p.sub, 500, FONT.body, 26, 18, maxW, 1), FONT.body); ctx.fillStyle = alpha(INK, 0.6); ctx.fillText(wrap(ctx, p.sub, maxW, 1)[0], tx, cy + 34)
  // key hint
  const kx = W - 106, kw = 82, kh = 54, ky = cy - kh / 2
  ctx.fillStyle = INK; rr(ctx, kx, ky, kw, kh, 14); ctx.fill()
  ctx.fillStyle = '#fff'; ctx.font = font(700, touch ? 24 : 19, FONT.display); ctx.textAlign = 'center'; ctx.fillText(touch ? 'TAP' : 'ENTER', kx + kw / 2, ky + kh / 2 + 7); ctx.textAlign = 'left'
  return toTexture(c)
}

export function glowTexture() {
  const W = 512, H = 256
  const [c, ctx] = canvas(W, H)
  ctx.shadowColor = '#ffffff'; ctx.shadowBlur = 40; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 16
  rr(ctx, 44, 44, W - 88, H - 88, 36); ctx.stroke(); ctx.stroke()
  return toTexture(c)
}

/* ---------------- boards ---------------- */
function boardBase(ctx: Ctx, W: number, H: number, color: string) {
  ctx.fillStyle = '#fffaf4'; ctx.fillRect(0, 0, W, H)
  const g = ctx.createLinearGradient(0, 0, 0, H * 0.45); g.addColorStop(0, alpha(color, 0.14)); g.addColorStop(1, alpha(color, 0))
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H * 0.45)
  ctx.fillStyle = color; ctx.fillRect(0, 0, W, 14)
}
function chip(ctx: Ctx, text: string, x: number, y: number, color: string, filled = true) {
  ctx.font = font(600, 22, FONT.body)
  const w = ctx.measureText(text).width + 32
  ctx.fillStyle = filled ? color : alpha(color, 0.12); rr(ctx, x, y, w, 40, 20); ctx.fill()
  ctx.fillStyle = filled ? '#fff' : color; ctx.fillText(text, x + 16, y + 28)
  return w
}

export function projectBoardTexture(p: Project, index: number, total: number, color: string) {
  const W = 800, H = 500, P = 44
  const [c, ctx] = canvas(W, H)
  boardBase(ctx, W, H, color)
  ctx.font = font(500, 22, FONT.mono); ctx.fillStyle = alpha(INK, 0.55)
  ctx.fillText(`PROJECT ${String(index + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}`, P, 66)
  let cx = W - P
  for (const cat of [...p.cat].reverse()) { ctx.font = font(600, 22, FONT.body); const w = ctx.measureText(cat).width + 32; cx -= w; chip(ctx, cat, cx, 38, color, cat === p.cat[0]); cx -= 10 }
  const ts = fit(ctx, p.name, 700, FONT.display, 64, 34, W - 2 * P, 2)
  ctx.font = font(700, ts, FONT.display); ctx.fillStyle = INK
  const tl = wrap(ctx, p.name, W - 2 * P, 2)
  let y = 136
  tl.forEach((l) => { ctx.fillText(l, P, y); y += ts * 1.08 })
  ctx.font = font(500, 27, FONT.body); ctx.fillStyle = alpha(INK, 0.74)
  y += 10
  for (const l of wrap(ctx, p.desc, W - 2 * P, tl.length > 1 ? 2 : 3)) { ctx.fillText(l, P, y); y += 37 }
  ctx.font = font(500, 22, FONT.mono); ctx.fillStyle = color
  y += 8
  for (const l of wrap(ctx, p.tags.map((t) => `#${t}`).join('  '), W - 2 * P, 1)) { ctx.fillText(l, P, y); y += 30 }
  // footer
  ctx.fillStyle = alpha(INK, 0.06); ctx.fillRect(0, H - 74, W, 74)
  let fx = P
  const item = (label: string, ok: boolean) => {
    ctx.fillStyle = ok ? '#16a34a' : alpha(INK, 0.25); ctx.beginPath(); ctx.arc(fx + 14, H - 37, 14, 0, Math.PI * 2); ctx.fill()
    if (ok) check(ctx, fx + 14, H - 37, 16, '#fff')
    ctx.font = font(600, 23, FONT.body); ctx.fillStyle = alpha(INK, ok ? 0.85 : 0.4); ctx.fillText(label, fx + 38, H - 29)
    fx += ctx.measureText(label).width + 72
  }
  item('Code on GitHub', !!p.repo); item('Live demo', !!p.live)
  ctx.font = font(500, 21, FONT.body); ctx.fillStyle = alpha(INK, 0.5); ctx.textAlign = 'right'; ctx.fillText('Drive onto the pad below', W - P, H - 30); ctx.textAlign = 'left'
  return toTexture(c)
}

export function infoBoardTexture(title: string, color: string, draw: (ctx: Ctx, W: number, H: number, P: number) => void) {
  const W = 840, H = 516, P = 46
  const [c, ctx] = canvas(W, H)
  boardBase(ctx, W, H, color)
  ctx.font = font(700, 44, FONT.display); ctx.fillStyle = INK; ctx.fillText(title, P, 84)
  ctx.fillStyle = color; rr(ctx, P, 100, 90, 8, 4); ctx.fill()
  draw(ctx, W, H, P)
  return toTexture(c)
}

export function aboutBoard() {
  return infoBoardTexture('About me', '#f97316', (ctx, W, _H, P) => {
    const text = [
      "B.Tech CSE (AI & ML) student at MIRAI School of Technology, Ghaziabad (AKTU), class of 2029.",
      'I build across the stack — React, Node/Express, MongoDB and SQL — and increasingly at the AI layer: embeddings, vector databases and RAG with LangChain.',
      'Open to SWE and AI/ML internships.',
    ]
    ctx.font = font(500, 26, FONT.body)
    let y = 160
    text.forEach((para, i) => {
      ctx.fillStyle = i === 2 ? '#c2410c' : alpha(INK, 0.8)
      if (i === 2) ctx.font = font(600, 26, FONT.body)
      for (const l of wrap(ctx, para, W - 2 * P)) { ctx.fillText(l, P, y); y += 36 }
      y += 16
    })
  })
}

export function experienceBoard(items: { title: string; org: string; time: string }[]) {
  return infoBoardTexture('Experience & leadership', '#f97316', (ctx, W, _H, P) => {
    let y = 156
    for (const t of items) {
      ctx.fillStyle = '#f97316'; ctx.beginPath(); ctx.arc(P + 9, y - 9, 9, 0, Math.PI * 2); ctx.fill()
      ctx.font = font(700, 27, FONT.display); ctx.fillStyle = INK; ctx.fillText(t.title, P + 32, y)
      ctx.font = font(500, 21, FONT.mono); ctx.fillStyle = alpha(INK, 0.5); ctx.textAlign = 'right'; ctx.fillText(t.time, W - P, y); ctx.textAlign = 'left'
      ctx.font = font(500, 23, FONT.body); ctx.fillStyle = alpha(INK, 0.68); ctx.fillText(wrap(ctx, t.org, W - 2 * P - 32, 1)[0], P + 32, y + 32)
      y += 84
    }
  })
}

export function prBoardTexture(pr: { title: string; repo: string; url: string }) {
  const W = 720, H = 456, P = 40, color = '#16a34a'
  const [c, ctx] = canvas(W, H)
  boardBase(ctx, W, H, color)
  const w = chip(ctx, 'MERGED', P, 40, '#7c3aed')
  ctx.font = font(500, 22, FONT.mono); ctx.fillStyle = alpha(INK, 0.55); ctx.fillText(wrap(ctx, pr.repo, W - 2 * P - w - 16, 1)[0], P + w + 16, 68)
  drawIcon(ctx, 'merge', W - P - 20, 60, 34, '#7c3aed')
  const s = fit(ctx, pr.title, 700, FONT.display, 40, 26, W - 2 * P, 4)
  ctx.font = font(700, s, FONT.display); ctx.fillStyle = INK
  let y = 150
  for (const l of wrap(ctx, pr.title, W - 2 * P, 4)) { ctx.fillText(l, P, y); y += s * 1.2 }
  ctx.fillStyle = alpha(INK, 0.06); ctx.fillRect(0, H - 64, W, 64)
  const num = pr.url.split('/').pop()
  ctx.font = font(500, 21, FONT.mono); ctx.fillStyle = alpha(INK, 0.6); ctx.fillText(`Pull request #${num}`, P, H - 24)
  return toTexture(c)
}

/* ---------------- small things ---------------- */
export function cubeTexture(name: string, cat: string, color: string) {
  const S = 256
  const [c, ctx] = canvas(S, S)
  const g = ctx.createLinearGradient(0, 0, S, S); g.addColorStop(0, color); g.addColorStop(1, alpha('#000000', 0)); ctx.fillStyle = color; ctx.fillRect(0, 0, S, S)
  ctx.fillStyle = g; ctx.globalAlpha = 0.25; ctx.fillRect(0, 0, S, S); ctx.globalAlpha = 1
  ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 6; rr(ctx, 10, 10, S - 20, S - 20, 22); ctx.stroke()
  const size = fit(ctx, name, 700, FONT.display, 60, 22, S - 36, 2)
  ctx.font = font(700, size, FONT.display); ctx.fillStyle = '#fff'; ctx.textAlign = 'center'
  const lines = wrap(ctx, name, S - 36, 2)
  const y0 = S / 2 - ((lines.length - 1) * size * 1.05) / 2 + size * 0.33
  lines.forEach((l, i) => ctx.fillText(l, S / 2, y0 + i * size * 1.05))
  ctx.font = font(500, 17, FONT.mono); ctx.fillStyle = 'rgba(255,255,255,.78)'; ctx.fillText(cat.toUpperCase(), S / 2, S - 30)
  ctx.textAlign = 'left'
  return toTexture(c)
}

export function statTexture(big: string, label: string, color: string) {
  const W = 480, H = 300
  const [c, ctx] = canvas(W, H)
  ctx.fillStyle = '#fffaf4'; rr(ctx, 0, 0, W, H, 28); ctx.fill()
  ctx.fillStyle = color; rr(ctx, 0, 0, W, 14, 7); ctx.fill()
  const s = fit(ctx, big, 700, FONT.display, 112, 40, W - 60, 1)
  ctx.font = font(700, s, FONT.display); ctx.fillStyle = INK; ctx.textAlign = 'center'; ctx.fillText(big, W / 2, 140)
  ctx.font = font(600, 30, FONT.body); ctx.fillStyle = alpha(INK, 0.7)
  wrap(ctx, label, W - 60, 2).forEach((l, i) => ctx.fillText(l, W / 2, 206 + i * 38))
  ctx.textAlign = 'left'
  return toTexture(c)
}

export function signTexture(text: string, dir: 'left' | 'right' | 'up') {
  const W = 640, H = 128
  const [c, ctx] = canvas(W, H)
  ctx.fillStyle = COLORS.cream; rr(ctx, 0, 0, W, H, 24); ctx.fill()
  ctx.strokeStyle = alpha(INK, 0.2); ctx.lineWidth = 6; rr(ctx, 3, 3, W - 6, H - 6, 22); ctx.stroke()
  const s = fit(ctx, text, 700, FONT.display, 50, 24, W - 150, 1)
  ctx.font = font(700, s, FONT.display); ctx.fillStyle = INK
  if (dir === 'right') { ctx.fillText(text, 36, H / 2 + s * 0.35); drawArrow(ctx, 'right', W - 60, H / 2, 64, COLORS.violet) }
  else { drawArrow(ctx, dir, 64, H / 2, 64, COLORS.violet); ctx.fillText(text, 120, H / 2 + s * 0.35) }
  return toTexture(c)
}

export function chevronTexture() {
  const W = 256, H = 512
  const [c, ctx] = canvas(W, H)
  ctx.fillStyle = '#3b2a55'; ctx.fillRect(0, 0, W, H)
  ctx.fillStyle = '#ffd166'
  for (let i = 0; i < 4; i++) {
    const y = 60 + i * 120
    ctx.beginPath(); ctx.moveTo(30, y + 70); ctx.lineTo(W / 2, y); ctx.lineTo(W - 30, y + 70); ctx.lineTo(W - 30, y + 110); ctx.lineTo(W / 2, y + 40); ctx.lineTo(30, y + 110); ctx.closePath(); ctx.fill()
  }
  return toTexture(c)
}

export function pinTexture() {
  const W = 64, H = 256
  const [c, ctx] = canvas(W, H)
  ctx.fillStyle = '#fffdf8'; ctx.fillRect(0, 0, W, H)
  ctx.fillStyle = '#e11d48'; ctx.fillRect(0, 70, W, 12); ctx.fillRect(0, 92, W, 12)
  return toTexture(c)
}
