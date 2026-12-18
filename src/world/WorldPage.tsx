import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Map as MapIcon, Volume2, VolumeX, Monitor, RotateCcw, Megaphone, Zap, Keyboard, Play } from 'lucide-react'
import type { Engine, Toast } from './engine/Engine'
import type { Pad, ZoneId } from './engine/layout'
import { ZONES } from './engine/layout'
import { links, featured } from '../data/content'
import { navigate } from '../nav'
import { glassBtn, Joystick, HoldButton, Minimap, ProjectPanel, MapPanel, HelpPanel } from './hud'

type Panel = null | { t: 'project'; i: number } | { t: 'map' } | { t: 'help' }

function useDevice() {
  return useMemo(() => {
    const coarse = matchMedia('(pointer: coarse)').matches
    const touch = coarse || (navigator.maxTouchPoints > 0 && !matchMedia('(pointer: fine)').matches)
    const low = touch || (navigator.hardwareConcurrency ?? 8) <= 4 || Math.min(innerWidth, innerHeight) < 600
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    const debug = new URLSearchParams(location.search).has('debug')
    let muted = false
    try { muted = localStorage.getItem('ak-muted') === '1' } catch { /* storage blocked */ }
    return { touch, low, reduced, debug, muted }
  }, [])
}

export default function WorldPage() {
  const dev = useDevice()
  const canvas = useRef<HTMLCanvasElement>(null)
  const engine = useRef<Engine | null>(null)
  const [phase, setPhase] = useState<'loading' | 'ready' | 'playing'>('loading')
  const [progress, setProgress] = useState(0.08)
  const [error, setError] = useState<string | null>(null)
  const [pad, setPad] = useState<Pad | null>(null)
  const [panel, setPanel] = useState<Panel>(null)
  const [toasts, setToasts] = useState<Toast[]>([])
  const [muted, setMuted] = useState(dev.muted)
  const [zone, setZone] = useState<ZoneId | null>(null)
  const [hint, setHint] = useState(true)
  const panelRef = useRef<Panel>(null)
  useEffect(() => { panelRef.current = panel }, [panel])

  const openPanel = useCallback((p: Panel) => {
    setPanel(p); engine.current?.setInputEnabled(p === null)
    if (p === null) (document.activeElement as HTMLElement | null)?.blur()
  }, [])

  const onAction = useCallback((p: Pad) => {
    const a = p.action
    if (a.kind === 'project') openPanel({ t: 'project', i: a.index })
    else if (a.kind === 'link') { if (a.url.startsWith('mailto:')) location.href = a.url; else window.open(a.url, '_blank', 'noopener') }
    else if (a.kind === 'classic') navigate('/classic')
  }, [openPanel])

  // boot the engine (three.js + physics are a separate chunk)
  useEffect(() => {
    let alive = true, eng: Engine | null = null
    const offs: (() => void)[] = []
    ;(async () => {
      try {
        setProgress(0.15)
        const { Engine } = await import('./engine/Engine')
        if (!alive) return
        setProgress(0.35)
        eng = await Engine.create(canvas.current!, { low: dev.low, touch: dev.touch, muted: dev.muted, debug: dev.debug, reducedMotion: dev.reduced }, (p) => alive && setProgress(p), links.resume)
        if (!alive) { eng.dispose(); return }
        engine.current = eng
        offs.push(
          eng.on('pad', setPad),
          eng.on('action', onAction),
          eng.on('zone', setZone),
          eng.on('toast', (t) => { setToasts((l) => [...l.filter((x) => x.id !== t.id), t]); setTimeout(() => setToasts((l) => l.filter((x) => x !== t)), 4200) }),
          eng.on('ui', (a) => {
            if (a === 'escape') { if (panelRef.current) openPanel(null) }
            else if (a === 'map') openPanel(panelRef.current?.t === 'map' ? null : { t: 'map' })
            else if (a === 'help') openPanel(panelRef.current?.t === 'help' ? null : { t: 'help' })
          }),
          eng.on('lost', () => setError('The 3D view stopped (graphics context lost). Reload the page, or use the classic site.')),
        )
        setProgress(1)
        setPhase('ready')
      } catch (err) {
        console.error(err)
        if (alive) setError("This device couldn't start the 3D world.")
      }
    })()
    return () => { alive = false; offs.forEach((f) => f()); eng?.dispose(); engine.current = null }
  }, [dev, onAction, openPanel])

  useEffect(() => { document.body.style.overflow = 'hidden'; return () => { document.body.style.overflow = '' } }, [])

  const start = useCallback(() => {
    const e = engine.current; if (!e || e.started) return
    e.start(); setPhase('playing')
    ;(document.activeElement as HTMLElement | null)?.blur()
  }, [])
  useEffect(() => {
    if (phase !== 'ready') return
    const k = (ev: KeyboardEvent) => { if (ev.code === 'Enter' || ev.code === 'Space') { ev.preventDefault(); start() } }
    addEventListener('keydown', k); return () => removeEventListener('keydown', k)
  }, [phase, start])
  // hide the controls card after a while
  useEffect(() => { if (phase !== 'playing') return; const t = setTimeout(() => setHint(false), 16000); return () => clearTimeout(t) }, [phase])

  const toggleMute = () => {
    const m = !muted; setMuted(m); engine.current?.setMuted(m)
    try { localStorage.setItem('ak-muted', m ? '1' : '0') } catch { /* ignore */ }
  }
  const getCar = useCallback(() => engine.current?.carState() ?? null, [])
  const unfocus = (e: React.PointerEvent<HTMLElement>) => e.currentTarget.blur()
  const go = (id: ZoneId) => { engine.current?.teleport(id); openPanel(null) }
  const zoneName = ZONES.find((z) => z.id === zone)?.name
  const playing = phase === 'playing'

  return <div className="fixed inset-0 select-none overflow-hidden bg-[#f2c19c] text-white">
    <canvas ref={canvas} className="absolute inset-0 h-full w-full touch-none outline-none" aria-label="3D world: drive a car around Aman Kumar's portfolio" />

    {/* ---------- HUD ---------- */}
    {playing && <>
      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-3 p-3 md:p-5">
        <div className="pointer-events-auto rounded-2xl bg-[#1d1430]/70 px-4 py-2.5 shadow-lg backdrop-blur-md">
          <p className="font-display text-base font-bold leading-tight md:text-lg">Aman Kumar</p>
          <p className="text-[11px] text-white/70 md:text-xs">Software engineer · AI/ML{zoneName ? <><span className="hidden sm:inline"> · </span><span className="block text-[#7ee8f6] sm:inline">{zoneName}</span></> : null}</p>
        </div>
        <div className="pointer-events-auto flex flex-col items-end gap-2">
          <div className="flex flex-wrap justify-end gap-2">
            <button onClick={() => openPanel({ t: 'map' })} onPointerUp={unfocus} className={glassBtn} aria-label="Map"><MapIcon size={16} /><span className="hidden md:inline">Map</span><kbd className="hidden font-mono text-[10px] text-white/50 md:inline">M</kbd></button>
            {!dev.touch && <button onClick={() => openPanel({ t: 'help' })} onPointerUp={unfocus} className={glassBtn} aria-label="Controls"><Keyboard size={16} /></button>}
            <button onClick={toggleMute} onPointerUp={unfocus} className={glassBtn} aria-label={muted ? 'Unmute' : 'Mute'}>{muted ? <VolumeX size={16} /> : <Volume2 size={16} />}</button>
            <button onClick={() => navigate('/classic')} className={glassBtn}><Monitor size={16} /><span className="hidden sm:inline">Classic site</span></button>
          </div>
          <div className="hidden sm:block"><Minimap getCar={getCar} zone={zone} onPick={go} /></div>
        </div>
      </div>

      {!dev.touch && <AnimatePresence>{hint && !panel && <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
        className="absolute bottom-5 left-5 max-w-xs rounded-2xl bg-[#1d1430]/70 p-4 text-sm leading-6 shadow-lg backdrop-blur-md">
        <p><b className="text-[#7ee8f6]">WASD / arrows</b> drive · <b className="text-[#7ee8f6]">Shift</b> boost</p>
        <p><b className="text-[#7ee8f6]">Enter</b> open a pad · <b className="text-[#7ee8f6]">R</b> reset · <b className="text-[#7ee8f6]">M</b> map</p>
        <button onClick={() => setHint(false)} className="mt-1 text-xs text-white/50 hover:text-white">Hide</button>
      </motion.div>}</AnimatePresence>}

      {/* interaction prompt */}
      <AnimatePresence>{pad && !panel && pad.action.kind !== 'resetPins' && (
        <motion.div key={pad.id} className={`absolute inset-x-0 flex justify-center px-4 ${dev.touch ? 'bottom-48' : 'bottom-8'}`} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 16 }}>
          <button onClick={() => engine.current?.interact()} onPointerUp={unfocus} className="inline-flex max-w-full items-center gap-3 rounded-full bg-[#1d1430]/85 py-2.5 pl-2.5 pr-6 text-left shadow-xl backdrop-blur-md hover:scale-[1.03]" style={{ boxShadow: `0 0 0 2px ${pad.color}, 0 10px 30px rgba(0,0,0,.25)` }}>
            <kbd className="grid h-9 min-w-9 place-items-center rounded-full bg-white px-2 font-mono text-xs font-bold text-[#1d1430]">{dev.touch ? 'TAP' : 'ENTER'}</kbd>
            <span className="truncate"><span className="text-white/70">{pad.verb} </span><b>{pad.label}</b></span>
          </button>
        </motion.div>)}</AnimatePresence>
      <AnimatePresence>{pad?.action.kind === 'resetPins' && !panel && (
        <motion.div className={`absolute inset-x-0 flex justify-center ${dev.touch ? 'bottom-48' : 'bottom-8'}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <button onClick={() => engine.current?.interact()} className={glassBtn}><RotateCcw size={16} /> Reset the pins {!dev.touch && <kbd className="font-mono text-[10px] text-white/60">ENTER</kbd>}</button>
        </motion.div>)}</AnimatePresence>

      {/* touch controls */}
      {dev.touch && !panel && <>
        <div className="absolute bottom-6 left-5"><Joystick onMove={(x, y) => engine.current?.setJoystick(x, y)} /></div>
        <div className="absolute bottom-7 right-5 flex items-end gap-3">
          <div className="flex flex-col gap-3">
            <button onClick={() => engine.current?.resetCar()} aria-label="Reset car" className="grid h-12 w-12 place-items-center rounded-full border-2 border-white/40 bg-[#1d1430]/50 backdrop-blur-sm active:scale-95"><RotateCcw size={18} /></button>
            <button onClick={() => engine.current?.horn()} aria-label="Horn" className="grid h-12 w-12 place-items-center rounded-full border-2 border-white/40 bg-[#1d1430]/50 backdrop-blur-sm active:scale-95"><Megaphone size={18} /></button>
          </div>
          <HoldButton label="Boost" onChange={(v) => engine.current?.setBoost(v)} className="h-20 w-20"><span className="flex flex-col items-center text-[11px] font-bold"><Zap size={22} />BOOST</span></HoldButton>
        </div>
      </>}

      {/* achievement toasts */}
      <div className="pointer-events-none absolute inset-x-0 top-24 flex flex-col items-center gap-2 px-4 md:top-6">
        <AnimatePresence>{toasts.map((t) => (
          <motion.div key={t.id} layout initial={{ opacity: 0, y: -16, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -10 }}
            className="rounded-2xl bg-white px-5 py-3 text-center text-[#1d1430] shadow-xl" role="status">
            <p className="font-display text-lg font-bold">{t.title}</p><p className="text-sm text-[#1d1430]/70">{t.body}</p>
          </motion.div>))}</AnimatePresence>
      </div>
    </>}

    <AnimatePresence>
      {panel?.t === 'project' && <ProjectPanel key="project" index={panel.i} onClose={() => openPanel(null)} onIndex={(i) => setPanel({ t: 'project', i })} />}
      {panel?.t === 'map' && <MapPanel key="map" onClose={() => openPanel(null)} onGo={go} visitedZone={zone} />}
      {panel?.t === 'help' && <HelpPanel key="help" onClose={() => openPanel(null)} touch={dev.touch} />}
    </AnimatePresence>

    {/* ---------- start screen ---------- */}
    <AnimatePresence>{(!playing || error) && (
      <motion.div key="start" className="absolute inset-0 z-30 grid place-items-center bg-gradient-to-b from-[#241634]/70 via-[#241634]/45 to-[#241634]/80 px-6 text-center backdrop-blur-[3px]"
        exit={{ opacity: 0, transition: { duration: 0.7 } }}>
        <div className="flex max-w-2xl flex-col items-center">
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="font-mono text-[11px] uppercase tracking-[0.35em] text-white/70">Portfolio · drive to explore</motion.p>
          <motion.h1 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="mt-4 font-display text-6xl font-bold leading-none tracking-tight text-white drop-shadow-[0_6px_30px_rgba(0,0,0,.35)] md:text-8xl">Aman Kumar</motion.h1>
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.25 }} className="mt-4 text-base text-white/80 md:text-lg">Software engineer · AI/ML · Open source. Hop in the car — my projects, skills and links are out there.</motion.p>
          {error
            ? <div className="mt-10 flex flex-col items-center gap-4"><p className="max-w-md text-sm text-white/85">{error}</p>
                <button onClick={() => navigate('/classic')} className="inline-flex items-center gap-2 rounded-full bg-white px-7 py-3.5 font-display font-bold text-[#241634]"><Monitor size={18} /> Open the classic site</button></div>
            : <div className="mt-10 flex flex-col items-center gap-4">
                <button onClick={start} disabled={phase !== 'ready'} className="group relative inline-flex min-w-56 items-center justify-center gap-3 overflow-hidden rounded-full bg-white px-10 py-4 font-display text-lg font-bold text-[#241634] shadow-[0_10px_40px_rgba(124,77,255,.45)] transition enabled:hover:scale-105 disabled:cursor-wait">
                  {phase === 'ready' ? <><Play size={20} fill="currentColor" /> Start driving</> : <span className="text-[#241634]/60">Loading world {Math.round(progress * 100)}%</span>}
                  {phase !== 'ready' && <span className="absolute bottom-0 left-0 h-1 bg-gradient-to-r from-[#1fc8e0] to-[#7c4dff] transition-[width] duration-300" style={{ width: `${progress * 100}%` }} />}
                </button>
                <p className="text-xs text-white/60">{dev.touch ? 'Use the on-screen stick to drive' : 'WASD or arrow keys to drive · Enter to start'} · sound {muted ? 'off' : 'on'}</p>
              </div>}
          <button onClick={() => navigate('/classic')} className="mt-10 inline-flex items-center gap-2 text-sm text-white/75 underline-offset-4 hover:text-white hover:underline"><Monitor size={15} /> Prefer a normal website? Classic portfolio</button>
          <p className="mt-5 text-sm text-white/80">
            New project: <a href={featured.live} target="_blank" rel="noreferrer" className="font-semibold text-white underline underline-offset-4 hover:text-[#1fc8e0]">{featured.name}</a>, {featured.line}
            {' · '}<a href={featured.repo} target="_blank" rel="noreferrer" className="text-white/75 underline underline-offset-4 hover:text-white">code</a>
          </p>
        </div>
      </motion.div>)}</AnimatePresence>
  </div>
}
