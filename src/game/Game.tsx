import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Map as MapIcon, Plane, PlaneLanding, LogOut, MousePointerClick, ChevronUp, ChevronDown, Hand } from 'lucide-react'
import { bindKeyboard, setJoystick, input } from './input'
import { locations, clips, WORLD_RADIUS, radiusOf, type ClipId, type Location } from './data'
import { Cinematic } from './Cinematic'
import { LocationPanel } from './LocationPanel'
import World, { createWorldState, type WorldState, type LabelRefs } from './World'

type Overlay =
  | { t: 'none' }
  | { t: 'cine'; seq: ClipId[]; caption: string; sub?: string; then: () => void }
  | { t: 'panel'; l: Location }
  | { t: 'map' }

export function LocationGrid({ onSelect, compact = false }: { onSelect: (l: Location) => void; compact?: boolean }) {
  return <div className={`grid gap-3 ${compact ? 'grid-cols-3 md:grid-cols-6' : 'grid-cols-2 md:grid-cols-3'}`}>{locations.map((l, i) => (
    <motion.button key={l.id} onClick={() => onSelect(l)} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} whileHover={{ y: -4 }}
      className="group relative overflow-hidden rounded-2xl border border-white/10 text-left" style={{ aspectRatio: compact ? '16/10' : '16/9' }}>
      <img src={clips[l.clip].poster} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-110" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent" />
      <span className="absolute inset-x-0 bottom-0 h-0.5 scale-x-0 transition group-hover:scale-x-100" style={{ background: l.color }} />
      <div className={`absolute bottom-0 left-0 ${compact ? 'p-2' : 'p-3'}`}>
        <p className={`font-mono uppercase tracking-widest ${compact ? 'text-[9px]' : 'text-[10px]'}`} style={{ color: l.color }}>{l.tag}</p>
        <p className={`font-display font-bold leading-tight text-white ${compact ? 'text-xs md:text-sm' : 'text-base md:text-lg'}`}>{l.name}</p>
        {!compact && <p className="mt-0.5 hidden text-xs text-slate-300 md:block">{l.blurb}</p>}
      </div>
    </motion.button>))}</div>
}

function Minimap({ w, onPick }: { w: React.MutableRefObject<WorldState>; onPick: (l: Location) => void }) {
  const [, tick] = useState(0)
  useEffect(() => { let raf = 0, last = 0; const f = (t: number) => { if (t - last > 100) { last = t; tick((n) => n + 1) } raf = requestAnimationFrame(f) }; raf = requestAnimationFrame(f); return () => cancelAnimationFrame(raf) }, [])
  const S = 64 / (WORLD_RADIUS + 6), s = w.current, p = s.mode === 'fly' ? s.plane.pos : s.player, h = s.mode === 'fly' ? s.plane.yaw : s.heading
  return <svg viewBox="-70 -70 140 140" className="h-28 w-28 md:h-36 md:w-36" aria-label="Minimap">
    <circle r="68" fill="rgba(5,6,10,.65)" stroke="rgba(255,255,255,.15)" />
    <circle r={WORLD_RADIUS * S} fill="#1e3a2a" stroke="#e8d3a1" strokeWidth="2" />
    {locations.map((l) => <g key={l.id} transform={`translate(${l.pos[0] * S} ${l.pos[1] * S})`} onClick={() => onPick(l)} className="cursor-pointer">
      <circle r="5" fill={l.color} opacity={s.near === l.id ? 1 : 0.75} /><circle r="9" fill="none" stroke={l.color} opacity={s.near === l.id ? 0.9 : 0} /></g>)}
    <g transform={`translate(${Math.max(-66, Math.min(66, p.x * S))} ${Math.max(-66, Math.min(66, p.z * S))}) rotate(${(-h * 180) / Math.PI + 180})`}>
      <path d="M0 -7 L5 5 L0 2 L-5 5 Z" fill={s.mode === 'fly' ? '#22d3ee' : '#fff'} />
    </g>
  </svg>
}

function Joystick() {
  const base = useRef<HTMLDivElement>(null), [k, setK] = useState({ x: 0, y: 0 })
  const move = (e: React.PointerEvent) => {
    const b = base.current!.getBoundingClientRect(), r = b.width / 2
    let x = (e.clientX - b.left - r) / r, y = (e.clientY - b.top - r) / r; const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m }
    setK({ x, y }); setJoystick(x, -y)
  }
  const end = () => { setK({ x: 0, y: 0 }); setJoystick(0, 0) }
  return <div ref={base} className="relative h-32 w-32 touch-none rounded-full border border-white/20 bg-black/30 backdrop-blur" aria-label="Movement joystick"
    onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); move(e) }} onPointerMove={(e) => e.buttons && move(e)} onPointerUp={end} onPointerCancel={end}>
    <div className="absolute left-1/2 top-1/2 h-14 w-14 rounded-full bg-gradient-to-br from-cyan/80 to-violet/80 shadow-[0_0_20px_#22d3ee88]" style={{ transform: `translate(calc(-50% + ${k.x * 36}px), calc(-50% + ${k.y * 36}px))` }} />
  </div>
}

function HoldButton({ children, on, label }: { children: React.ReactNode; on: (v: boolean) => void; label: string }) {
  return <button aria-label={label} className="grid h-14 w-14 touch-none place-items-center rounded-full border border-white/20 bg-black/40 text-white backdrop-blur active:bg-cyan/30"
    onPointerDown={() => on(true)} onPointerUp={() => on(false)} onPointerLeave={() => on(false)} onPointerCancel={() => on(false)}>{children}</button>
}

export default function Game({ playing, start, startKey, onStart, onExit, low, noGL, inView = true }: {
  playing: boolean; start: Location | null; startKey: number; onStart: (l: Location | null) => void; onExit: (sectionId?: string) => void; low: boolean; noGL: boolean; inView?: boolean
}) {
  const w = useRef<WorldState>(createWorldState())
  const labels: LabelRefs = useRef({})
  const [mode, setMode] = useState<'walk' | 'fly'>('walk')
  const [near, setNear] = useState<string | null>(null)
  const [ov, setOv] = useState<Overlay>({ t: 'none' })
  const [hint, setHint] = useState(true)
  const touch = useMemo(() => matchMedia('(pointer: coarse)').matches, [])
  const nearLoc = locations.find((l) => l.id === near) ?? null

  const spawnAt = useCallback((l: Location) => {
    const len = Math.hypot(l.pos[0], l.pos[1]) || 1, off = radiusOf(l) - 2
    const x = l.pos[0] - (l.pos[0] / len) * off, z = l.pos[1] - (l.pos[1] / len) * off // step back toward the plaza, facing the location
    const s = w.current
    s.mode = 'walk'; setMode('walk'); s.teleport = [x, z]
    s.heading = Math.atan2(l.pos[0] - x, l.pos[1] - z); s.camYaw = s.heading + Math.PI
    const pad = locations.find((p) => p.id === 'pad')!.pos; s.plane.pos.set(pad[0], 0.6, pad[1]); s.plane.pitch = 0; s.plane.roll = 0
  }, [])

  const cine = useCallback((seq: ClipId[], caption: string, then: () => void, sub?: string) => setOv({ t: 'cine', seq, caption, sub, then }), [])

  const enter = useCallback((l: Location) => cine([l.clip], l.name, () => setOv({ t: 'panel', l }), `Entering · ${l.tag}`), [cine])
  const fastTravel = useCallback((l: Location) => cine(['aircraft', 'landing'], l.name, () => { spawnAt(l); setOv({ t: 'none' }) }, 'Fast travel · VTOL'), [cine, spawnAt])

  const board = useCallback(() => {
    const s = w.current; if (s.mode === 'fly') return
    s.mode = 'fly'; s.plane.yaw = Math.atan2(-s.plane.pos.x, -s.plane.pos.z); s.plane.pos.y = 6; setMode('fly'); setHint(false)
  }, [])
  const land = useCallback(() => {
    const s = w.current; if (s.mode !== 'fly') return
    let best = locations[0], bd = Infinity
    for (const l of locations) { const d = Math.hypot(l.pos[0] - s.plane.pos.x, l.pos[1] - s.plane.pos.z); if (d < bd) { bd = d; best = l } }
    s.paused = true
    cine(['landing'], best.name, () => { spawnAt(best); s.paused = false; setOv({ t: 'none' }) }, 'Touchdown')
  }, [cine, spawnAt])

  // landing page <-> game: the same 3D world, the camera swoops from its orbit down to the player
  useEffect(() => {
    const s = w.current
    if (playing) {
      s.attract = false; s.swoop = noGL ? 0 : 1.6
      spawnAt(start ?? locations[0]); setHint(true); setOv({ t: 'none' })
    } else {
      s.attract = true; s.mode = 'walk'; s.swoop = 0; setMode('walk'); setOv({ t: 'none' })
      s.player.set(0, 0, 32); s.heading = Math.PI
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, startKey])

  useEffect(() => (playing ? bindKeyboard() : undefined), [playing])
  useEffect(() => { w.current.paused = ov.t !== 'none' }, [ov])
  useEffect(() => { if (!playing) return; document.body.style.overflow = 'hidden'; return () => { document.body.style.overflow = '' } }, [playing])

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (!playing || ov.t === 'cine' || ov.t === 'panel') return
      if (e.code === 'Escape') { if (ov.t === 'map') setOv({ t: 'none' }); else onExit() }
      if (ov.t !== 'none') return
      if (e.code === 'KeyE' || e.code === 'Enter') { if (nearLoc && mode === 'walk') enter(nearLoc) }
      if (e.code === 'KeyF') { if (mode === 'fly') land(); else if (near === 'pad') board() }
      if (e.code === 'KeyL') land()
      if (e.code === 'KeyM') setOv({ t: 'map' })
    }
    addEventListener('keydown', k); return () => removeEventListener('keydown', k)
  }, [playing, ov, nearLoc, near, mode, enter, board, land, onExit])

  const pick = useCallback((id: string) => {
    const l = locations.find((x) => x.id === id)!
    if (!playing) return onStart(l)
    if (w.current.mode === 'fly') return
    if (near === id) enter(l); else fastTravel(l)
  }, [playing, onStart, near, enter, fastTravel])

  const classic = (sectionId: string) => onExit(sectionId)

  return <motion.div className={playing ? 'fixed inset-0 z-[90] overflow-hidden bg-[#f4c48a]' : 'absolute inset-0 overflow-hidden'} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1.2 }}
    aria-label={playing ? 'Interactive island portfolio' : undefined}>
    {noGL
      ? <div className="absolute inset-0 overflow-y-auto bg-ink px-6 pb-24 pt-24"><div className="mx-auto max-w-5xl">
          <p className="font-mono text-xs uppercase tracking-[0.3em] text-cyan">Cinematic tour</p>
          <h2 className="mb-6 mt-2 font-display text-4xl font-bold text-white">Choose a location</h2>
          <LocationGrid onSelect={enter} /></div></div>
      : <Suspense fallback={playing ? <div className="grid h-full place-items-center bg-ink font-mono text-sm text-cyan">Streaming island…</div> : null}>
          <World w={w} low={low} onNear={setNear} onPick={pick} labels={labels} active={(playing || inView) && (ov.t === 'none' || ov.t === 'map')} />
        </Suspense>}

    {/* beacon labels, positioned by World every frame */}
    {!noGL && <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-label="Locations on the island">{locations.map((l) => (
      <button key={l.id} ref={(el) => { labels.current[l.id] = el }} onClick={() => pick(l.id)} style={{ opacity: 0, borderColor: l.color, background: 'rgba(5,6,10,.6)', boxShadow: `0 0 24px ${l.color}66` }}
        className="absolute left-0 top-0 whitespace-nowrap rounded-full border px-4 py-1.5 font-display text-sm font-bold text-white backdrop-blur-md transition-[opacity] hover:brightness-125">
        {l.name}<span className="ml-2 font-mono text-[10px] font-normal" style={{ color: l.color }}>{l.tag}</span></button>))}</div>}

    {playing && <>
    {/* top bar */}
    <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between p-3 md:p-5">
      <div className="pointer-events-auto rounded-2xl bg-black/45 px-4 py-2 backdrop-blur">
        <p className="font-display text-lg font-bold grad">AK // ISLAND</p>
        <p className="font-mono text-[10px] uppercase tracking-widest text-slate-300">{noGL ? 'Tour mode' : mode === 'fly' ? '✈ Flight mode' : '● On foot'}{nearLoc ? ` · near ${nearLoc.name}` : ''}</p>
      </div>
      <div className="pointer-events-auto flex items-start gap-2">
        <div className="flex flex-col gap-2">
          <button onClick={() => setOv({ t: 'map' })} className="inline-flex items-center gap-2 rounded-full bg-black/45 px-4 py-2 text-sm text-white backdrop-blur hover:text-cyan"><MapIcon size={16} /> <span className="hidden md:inline">Locations</span> <kbd className="hidden font-mono text-[10px] text-slate-400 md:inline">M</kbd></button>
          {!noGL && (mode === 'fly'
            ? <button onClick={land} className="inline-flex items-center gap-2 rounded-full bg-cyan/90 px-4 py-2 text-sm font-medium text-ink"><PlaneLanding size={16} /> Land <kbd className="hidden font-mono text-[10px] md:inline">L</kbd></button>
            : <button onClick={near === 'pad' ? board : () => fastTravel(locations.find((l) => l.id === 'pad')!)} className="inline-flex items-center gap-2 rounded-full bg-black/45 px-4 py-2 text-sm text-white backdrop-blur hover:text-cyan"><Plane size={16} /> <span className="hidden md:inline">{near === 'pad' ? 'Board VTOL' : 'Go to VTOL'}</span> <kbd className="hidden font-mono text-[10px] text-slate-400 md:inline">F</kbd></button>)}
          <button onClick={() => onExit()} className="inline-flex items-center gap-2 rounded-full bg-black/45 px-4 py-2 text-sm text-white backdrop-blur hover:text-rose-300"><LogOut size={16} /> <span className="hidden md:inline">Exit</span> <kbd className="hidden font-mono text-[10px] text-slate-400 md:inline">Esc</kbd></button>
        </div>
        {!noGL && <Minimap w={w} onPick={(l) => (mode === 'walk' ? fastTravel(l) : undefined)} />}
      </div>
    </div>

    {/* interaction prompt */}
    <AnimatePresence>{!noGL && ov.t === 'none' && mode === 'walk' && nearLoc && (
      <motion.div key={nearLoc.id} className="absolute inset-x-0 bottom-40 flex justify-center md:bottom-16" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 20 }}>
        <div className="flex flex-col items-center gap-2 sm:flex-row">
          <button onClick={() => enter(nearLoc)} className="inline-flex items-center gap-3 rounded-full border bg-black/60 px-5 py-3 text-white backdrop-blur hover:scale-105" style={{ borderColor: nearLoc.color, boxShadow: `0 0 30px ${nearLoc.color}55` }}>
            <kbd className="grid h-7 w-7 place-items-center rounded-md bg-white font-mono text-sm font-bold text-ink">{touch ? <Hand size={14} /> : 'E'}</kbd> Enter <b>{nearLoc.name}</b></button>
          {nearLoc.id === 'pad' && <button onClick={board} className="inline-flex items-center gap-3 rounded-full border border-cyan bg-black/60 px-5 py-3 text-white backdrop-blur hover:scale-105"><kbd className="grid h-7 w-7 place-items-center rounded-md bg-cyan font-mono text-sm font-bold text-ink">{touch ? <Plane size={14} /> : 'F'}</kbd> Board the VTOL</button>}
        </div>
      </motion.div>)}</AnimatePresence>

    <AnimatePresence>{!noGL && ov.t === 'none' && mode === 'fly' && (
      <motion.p className="absolute inset-x-0 bottom-40 text-center font-mono text-xs text-white/80 md:bottom-16" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
        {nearLoc ? <>Over <b style={{ color: nearLoc.color }}>{nearLoc.name}</b> — press L / Land to touch down</> : 'Fly over a beacon, then land'}</motion.p>)}</AnimatePresence>

    {/* controls help (desktop) */}
    {!noGL && !touch && <AnimatePresence>{hint && ov.t === 'none' && (
      <motion.div className="absolute bottom-5 left-5 rounded-2xl bg-black/50 p-4 font-mono text-xs leading-6 text-slate-200 backdrop-blur" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }}>
        <p><b className="text-cyan">WASD</b> move · <b className="text-cyan">Shift</b> sprint · <b className="text-cyan">drag</b> camera</p>
        <p><b className="text-cyan">E</b> enter location · <b className="text-cyan">M</b> locations · <b className="text-cyan">F</b> board / land</p>
        <p className="text-slate-400">In flight: A/D turn · W/S or Space/C climb · L land</p>
        <p className="mt-1 inline-flex items-center gap-1 text-slate-400"><MousePointerClick size={12} /> click any beacon to fast-travel</p>
        <button onClick={() => setHint(false)} className="mt-1 block text-[10px] text-slate-500 hover:text-white">hide</button>
      </motion.div>)}</AnimatePresence>}

    {/* touch controls */}
    {!noGL && touch && ov.t === 'none' && <>
      <div className="absolute bottom-6 left-6"><Joystick /></div>
      <div className="absolute bottom-8 right-6 flex flex-col items-end gap-3">
        {mode === 'fly' && <div className="flex gap-3"><HoldButton label="Climb" on={(v) => { input.up = v }}><ChevronUp /></HoldButton><HoldButton label="Descend" on={(v) => { input.down = v }}><ChevronDown /></HoldButton></div>}
      </div>
    </>}

    {/* overlays */}
    <AnimatePresence>
      {ov.t === 'map' && <motion.div key="map" className="absolute inset-0 z-[105] overflow-y-auto bg-black/70 px-4 pb-10 pt-24 backdrop-blur-md md:px-10" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOv({ t: 'none' })}>
        <div className="mx-auto max-w-5xl" onClick={(e) => e.stopPropagation()}>
          <p className="font-mono text-xs uppercase tracking-[0.3em] text-cyan">Fast travel</p>
          <h2 className="mb-6 mt-1 font-display text-3xl font-bold text-white md:text-5xl">Select a location</h2>
          <LocationGrid onSelect={(l) => (noGL ? enter(l) : fastTravel(l))} />
          <button onClick={() => setOv({ t: 'none' })} className="mt-6 rounded-full border border-white/20 px-5 py-2 text-sm text-white hover:border-cyan">Back <kbd className="ml-1 font-mono text-[10px] text-slate-400">Esc</kbd></button>
        </div>
      </motion.div>}
      {ov.t === 'panel' && <LocationPanel key="panel" l={ov.l} onClose={() => setOv({ t: 'none' })} onClassic={classic} />}
      {ov.t === 'cine' && <Cinematic key={'cine' + ov.caption + ov.seq.join()} sequence={ov.seq} caption={ov.caption} sub={ov.sub} onDone={ov.then} />}
    </AnimatePresence>
    </>}
  </motion.div>
}
