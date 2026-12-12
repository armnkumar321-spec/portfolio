import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { ArrowUpRight, ChevronLeft, ChevronRight, X, MapPin, Monitor } from 'lucide-react'
import { Github, Linkedin } from '../components/icons'
import { BOUNDS, ROADS, ZONES, projectColor, type ZoneId } from './engine/layout'
import { projects, links } from '../data/content'
import { navigate } from '../nav'

export const glassBtn = 'inline-flex items-center gap-2 rounded-full bg-[#1d1430]/70 px-4 py-2 text-sm font-medium text-white shadow-lg shadow-black/10 backdrop-blur-md transition hover:bg-[#1d1430]/90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white'

/* ---------------- touch joystick ---------------- */
export function Joystick({ onMove }: { onMove: (x: number, y: number) => void }) {
  const base = useRef<HTMLDivElement>(null)
  const [k, setK] = useState({ x: 0, y: 0 })
  const move = (e: React.PointerEvent) => {
    const b = base.current!.getBoundingClientRect(), r = b.width / 2
    let x = (e.clientX - b.left - r) / r, y = (e.clientY - b.top - r) / r
    const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m }
    setK({ x, y }); onMove(x, -y)
  }
  const end = () => { setK({ x: 0, y: 0 }); onMove(0, 0) }
  return <div ref={base} role="application" aria-label="Driving joystick: push up to drive, sideways to steer"
    className="relative h-36 w-36 touch-none select-none rounded-full border-2 border-white/40 bg-[#1d1430]/35 backdrop-blur-sm"
    onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); move(e) }} onPointerMove={(e) => { if (e.buttons) move(e) }} onPointerUp={end} onPointerCancel={end}>
    <div className="absolute left-1/2 top-3 -translate-x-1/2 text-[10px] font-bold tracking-widest text-white/70">DRIVE</div>
    <div className="absolute left-1/2 top-1/2 h-16 w-16 rounded-full bg-gradient-to-br from-[#1fc8e0] to-[#7c4dff] shadow-[0_6px_20px_rgba(124,77,255,.5)]"
      style={{ transform: `translate(calc(-50% + ${k.x * 40}px), calc(-50% + ${k.y * 40}px))` }} />
  </div>
}

export function HoldButton({ label, children, onChange, className = '' }: { label: string; children: React.ReactNode; onChange: (down: boolean) => void; className?: string }) {
  return <button aria-label={label} className={`grid touch-none select-none place-items-center rounded-full border-2 border-white/40 bg-[#1d1430]/50 text-white backdrop-blur-sm active:scale-95 active:bg-[#7c4dff]/70 ${className}`}
    onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); onChange(true) }} onPointerUp={() => onChange(false)} onPointerCancel={() => onChange(false)} onContextMenu={(e) => e.preventDefault()}>{children}</button>
}

/* ---------------- minimap ---------------- */
export function Minimap({ getCar, zone, onPick }: { getCar: () => { x: number; z: number; yaw: number } | null; zone: ZoneId | null; onPick: (id: ZoneId) => void }) {
  const [car, setCar] = useState<{ x: number; z: number; yaw: number } | null>(null)
  useEffect(() => { const id = setInterval(() => setCar(getCar()), 100); return () => clearInterval(id) }, [getCar])
  const w = BOUNDS.maxX - BOUNDS.minX, h = BOUNDS.maxZ - BOUNDS.minZ
  return <svg viewBox={`${BOUNDS.minX - 4} ${BOUNDS.minZ - 4} ${w + 8} ${h + 8}`} className="h-auto w-36 rounded-2xl bg-[#1d1430]/55 shadow-lg backdrop-blur-md md:w-48" role="img" aria-label="Minimap">
    {ROADS.map((r, i) => <line key={i} x1={r.a[0]} y1={r.a[1]} x2={r.b[0]} y2={r.b[1]} stroke="rgba(255,255,255,.28)" strokeWidth={r.w} strokeLinecap="round" />)}
    {ZONES.map((z) => <g key={z.id} onClick={() => onPick(z.id)} className="cursor-pointer">
      <title>{`${z.name} — click to drive there`}</title>
      <circle cx={z.x} cy={z.z} r={zone === z.id ? 6 : 4.5} fill={z.color} stroke="white" strokeWidth={zone === z.id ? 1.6 : 0} />
    </g>)}
    {car && <g transform={`translate(${car.x} ${car.z}) rotate(${(-car.yaw * 180) / Math.PI})`}><path d="M6 0 L-4 -4.2 L-2 0 L-4 4.2 Z" fill="#fff" stroke="#1d1430" strokeWidth="1" /></g>}
  </svg>
}

/* ---------------- panels ---------------- */
function Modal({ children, onClose, label }: { children: React.ReactNode; onClose: () => void; label: string }) {
  return <motion.div className="fixed inset-0 z-40 grid place-items-center bg-[#140d22]/45 p-4 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} role="dialog" aria-modal="true" aria-label={label}>
    <motion.div className="relative max-h-[88svh] w-full max-w-xl overflow-y-auto rounded-[28px] border border-white/10 bg-[#17102a]/95 p-6 text-white shadow-2xl md:p-8"
      initial={{ y: 30, scale: 0.97 }} animate={{ y: 0, scale: 1 }} exit={{ y: 20, opacity: 0 }} transition={{ type: 'spring', damping: 24, stiffness: 300 }} onClick={(e) => e.stopPropagation()}>
      <button onClick={onClose} aria-label="Close" className="absolute right-4 top-4 rounded-full p-2 text-white/70 hover:bg-white/10 hover:text-white"><X size={20} /></button>
      {children}
    </motion.div>
  </motion.div>
}

export function ProjectPanel({ index, onClose, onIndex }: { index: number; onClose: () => void; onIndex: (i: number) => void }) {
  const p = projects[index], color = projectColor(p), n = projects.length
  const first = useRef<HTMLAnchorElement>(null)
  useEffect(() => { first.current?.focus() }, [index])
  return <Modal onClose={onClose} label={p.name}>
    <p className="font-mono text-xs uppercase tracking-[0.25em] text-white/50">Project {String(index + 1).padStart(2, '0')} / {String(n).padStart(2, '0')}</p>
    <div className="mt-3 flex flex-wrap gap-2">{p.cat.map((c) => <span key={c} className="rounded-full px-3 py-1 text-xs font-semibold" style={{ background: `${color}33`, color: '#fff', boxShadow: `inset 0 0 0 1px ${color}` }}>{c}</span>)}</div>
    <h2 className="mt-3 font-display text-3xl font-bold md:text-4xl">{p.name}</h2>
    <p className="mt-3 text-base leading-relaxed text-white/75">{p.desc}</p>
    <div className="mt-4 flex flex-wrap gap-x-3 gap-y-1 font-mono text-sm" style={{ color }}>{p.tags.map((t) => <span key={t}>#{t}</span>)}</div>
    <div className="mt-7 flex flex-wrap gap-3">
      {p.repo && <a ref={first} href={p.repo} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-[#17102a] hover:bg-[#1fc8e0]"><Github size={16} /> View code</a>}
      {p.live && <a ref={p.repo ? undefined : first} href={p.live} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-full border border-white/20 px-5 py-2.5 text-sm font-semibold hover:border-[#1fc8e0] hover:text-[#1fc8e0]">Live demo <ArrowUpRight size={16} /></a>}
    </div>
    <div className="mt-7 flex items-center justify-between border-t border-white/10 pt-4 text-sm text-white/60">
      <button onClick={() => onIndex((index - 1 + n) % n)} className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 hover:bg-white/10 hover:text-white"><ChevronLeft size={16} /> Previous</button>
      <span className="hidden md:inline">Esc to keep driving</span>
      <button onClick={() => onIndex((index + 1) % n)} className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 hover:bg-white/10 hover:text-white">Next <ChevronRight size={16} /></button>
    </div>
  </Modal>
}

export function MapPanel({ onClose, onGo, visitedZone }: { onClose: () => void; onGo: (id: ZoneId) => void; visitedZone: ZoneId | null }) {
  return <Modal onClose={onClose} label="Map">
    <p className="font-mono text-xs uppercase tracking-[0.25em] text-white/50">Fast travel</p>
    <h2 className="mt-2 font-display text-3xl font-bold">Where to?</h2>
    <div className="mt-5 grid grid-cols-2 gap-3">{ZONES.map((z) => (
      <button key={z.id} onClick={() => onGo(z.id)} className="group rounded-2xl border border-white/10 bg-white/[.04] p-4 text-left transition hover:border-white/30 hover:bg-white/[.08]">
        <span className="flex items-center gap-2 font-display text-lg font-bold"><span className="h-2.5 w-2.5 rounded-full" style={{ background: z.color }} />{z.name}{visitedZone === z.id && <MapPin size={14} className="text-white/50" />}</span>
        <span className="mt-1 block text-xs text-white/55">{z.blurb}</span>
      </button>))}</div>
    <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-white/10 pt-5 text-sm">
      <button onClick={() => navigate('/classic')} className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 font-semibold text-[#17102a] hover:bg-[#1fc8e0]"><Monitor size={16} /> Classic portfolio</button>
      <a href={links.github} target="_blank" rel="noreferrer" className="rounded-full p-2 text-white/70 hover:bg-white/10 hover:text-white" aria-label="GitHub"><Github size={18} /></a>
      <a href={links.linkedin} target="_blank" rel="noreferrer" className="rounded-full p-2 text-white/70 hover:bg-white/10 hover:text-white" aria-label="LinkedIn"><Linkedin size={18} /></a>
    </div>
    <p className="mt-4 text-xs text-white/40">World inspired by Bruno Simon's portfolio · built with Three.js and cannon-es</p>
  </Modal>
}

export function HelpPanel({ onClose, touch }: { onClose: () => void; touch: boolean }) {
  const rows: [string, string][] = touch
    ? [['Left stick', 'Drive and steer'], ['Boost', 'Hold to go faster'], ['Open', 'Appears when you stop on a pad'], ['Reset', 'Flip the car back up'], ['Map', 'Jump to any zone']]
    : [['W A S D / arrows', 'Drive and steer'], ['Shift', 'Boost'], ['Space', 'Drift (handbrake)'], ['Enter or E', 'Open the pad you are on'], ['R', 'Reset the car'], ['H', 'Horn'], ['M', 'Map and fast travel'], ['Mouse wheel', 'Zoom'], ['Esc', 'Close panels']]
  return <Modal onClose={onClose} label="Controls">
    <h2 className="font-display text-3xl font-bold">Controls</h2>
    <dl className="mt-5 divide-y divide-white/10">{rows.map(([k, v]) => <div key={k} className="flex items-center justify-between gap-4 py-2.5"><dt className="font-mono text-sm text-[#1fc8e0]">{k}</dt><dd className="text-right text-sm text-white/75">{v}</dd></div>)}</dl>
    <p className="mt-5 text-sm text-white/55">Drive onto a glowing pad in front of a board to open a project or link. Everything on this page is also on the classic site.</p>
  </Modal>
}
