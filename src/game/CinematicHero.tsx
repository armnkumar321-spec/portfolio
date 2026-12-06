import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Play, ArrowDown, FileDown, Volume2, Move3d } from 'lucide-react'
import { Github, Linkedin } from '../components/icons'
import { SplitText } from '../components/ui'
import { links } from '../data/content'
import { clips, locations, type ClipId, type Location } from './data'
import { ClipSources } from './Cinematic'

const Game = lazy(() => import('./Game'))
const reel: ClipId[] = ['island', 'city', 'hq', 'aircraft', 'landing', 'walk']

function useCaps() {
  return useMemo(() => {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    const low = (navigator.hardwareConcurrency ?? 8) <= 4 || innerWidth < 768
    let gl = true; try { gl = !!document.createElement('canvas').getContext('webgl2') } catch { gl = false }
    return { reduced, low, noGL: !gl }
  }, [])
}

export function CinematicHero() {
  const { reduced, low, noGL } = useCaps()
  const live = !noGL && !reduced // landing page is the live 3D island
  const [i, setI] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [start0, setStart0] = useState<Location | null>(null)
  const [startKey, setStartKey] = useState(0)
  const [ready, setReady] = useState(false)
  const [inView, setInView] = useState(true)
  const sec = useRef<HTMLElement>(null)
  const clip = reel[i]

  const start = useCallback((l: Location | null = null) => { setStart0(l); setStartKey((k) => k + 1); setPlaying(true) }, [])
  const exit = useCallback((sectionId?: string) => {
    setPlaying(false)
    if (sectionId) setTimeout(() => document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' }), 450)
  }, [])

  // stream the 3D world in once the page has settled, and only render it while the hero is on screen
  useEffect(() => {
    if (!live) return
    const go = () => setTimeout(() => setReady(true), 300)
    if (document.readyState === 'complete') go(); else addEventListener('load', go, { once: true })
  }, [live])
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.05 })
    if (sec.current) io.observe(sec.current); return () => io.disconnect()
  }, [])

  useEffect(() => {
    const onPlay = () => start()
    const k = (e: KeyboardEvent) => { if (!playing && e.code === 'Enter' && scrollY < innerHeight / 2 && !(e.target as HTMLElement).closest('a,button,input,textarea')) start() }
    addEventListener('ak:play', onPlay); addEventListener('keydown', k)
    return () => { removeEventListener('ak:play', onPlay); removeEventListener('keydown', k) }
  }, [playing, start])

  return <section ref={sec} id="top" className="relative flex min-h-svh flex-col overflow-hidden bg-ink">
    {/* trailer reel */}
    <div className="absolute inset-0" aria-hidden>
      {live || reduced
        ? <img src={clips.island.poster} alt="" className="h-full w-full object-cover" />
        : <AnimatePresence mode="sync">
            <motion.video key={clip} className="absolute inset-0 h-full w-full object-cover" autoPlay muted playsInline preload="auto" poster={clips[clip].poster}
              initial={{ opacity: 0, scale: 1.06 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ opacity: { duration: 0.9 }, scale: { duration: 4.5, ease: 'linear' } }}
              onEnded={() => setI((n) => (n + 1) % reel.length)} onError={() => setI((n) => (n + 1) % reel.length)}>
              <ClipSources id={clip} />
            </motion.video>
          </AnimatePresence>}
    </div>
    {/* the live 3D island: background on the landing page, fullscreen game after Press Start */}
    {(live ? ready : playing) && <Suspense fallback={null}>
      <Game playing={playing} start={start0} startKey={startKey} onStart={start} onExit={exit} low={low} noGL={noGL} inView={inView} />
    </Suspense>}
    <div className="pointer-events-none absolute inset-0" aria-hidden>
      <div className="absolute inset-0 bg-gradient-to-r from-ink/85 via-ink/25 to-transparent" />
      <div className="absolute inset-0 bg-gradient-to-b from-ink/40 via-transparent to-ink" />
      {!live && <div className="absolute inset-0 opacity-[.07] [background:repeating-linear-gradient(0deg,#fff_0_1px,transparent_1px_3px)]" />}
    </div>

    <div className="pointer-events-none relative z-10 mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-6 pb-8 pt-28 [&_a]:pointer-events-auto [&_button]:pointer-events-auto">
      <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 }} className="font-mono text-xs uppercase tracking-[0.35em] text-cyan">Aman Kumar · Portfolio · Season 2026</motion.p>
      <h1 className="mt-4 max-w-4xl font-display text-5xl font-bold leading-[1.02] text-white drop-shadow-[0_6px_30px_rgba(0,0,0,.6)] md:text-8xl"><SplitText text="Building Intelligent" /><br /><SplitText text="Systems Through" /> <SplitText className="grad" text="Code." /></h1>
      <motion.p initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.4 }} className="mt-5 max-w-xl text-lg text-slate-300">CSE (AI & ML) student · Full Stack Developer · Open Source Contributor · Future AI Researcher</motion.p>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.6 }} className="mt-9 flex flex-wrap items-center gap-3">
        <button onClick={() => start()} className="group relative inline-flex items-center gap-3 overflow-hidden rounded-full bg-gradient-to-r from-cyan to-violet px-8 py-4 font-display text-lg font-bold text-ink shadow-[0_0_40px_#22d3ee66]">
          <span className="absolute inset-0 -translate-x-full bg-white/40 transition duration-700 group-hover:translate-x-full" />
          <Play size={20} fill="currentColor" /> Press Start <kbd className="hidden rounded bg-ink/20 px-1.5 font-mono text-xs md:inline">Enter</kbd></button>
        <a href={links.resume} download className="glass inline-flex items-center gap-2 rounded-full px-6 py-4 font-medium text-white">Resume <FileDown size={18} /></a>
        <a href={links.github} target="_blank" rel="noreferrer" aria-label="GitHub" className="glass rounded-full p-4 hover:text-cyan"><Github size={20} /></a>
        <a href={links.linkedin} target="_blank" rel="noreferrer" aria-label="LinkedIn" className="glass rounded-full p-4 hover:text-cyan"><Linkedin size={20} /></a>
        <a href="#about" className="inline-flex items-center gap-2 px-3 py-4 text-sm text-slate-300 hover:text-white">Classic portfolio <ArrowDown size={16} /></a>
      </motion.div>
      <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.9 }} className="mt-6 inline-flex items-center gap-2 text-sm text-slate-300"><span className="relative flex h-2 w-2"><span className="absolute h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" /><span className="h-2 w-2 rounded-full bg-emerald-400" /></span>Open to SWE & AI/ML internships</motion.p>
      {live && <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 2.4 }} className="mt-3 inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-widest text-slate-300"><Move3d size={14} className="text-cyan" />Live 3D · drag to orbit the island · click a beacon to drop in</motion.p>}
    </div>

    {/* location select strip */}
    <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 2.1 }} className="pointer-events-none relative z-10 mx-auto w-full max-w-6xl px-6 pb-8 [&_button]:pointer-events-auto">
      <div className="mb-3 flex items-end justify-between">
        <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-slate-400">Select location · drop straight in</p>
        {!live && <p className="hidden items-center gap-2 font-mono text-[11px] text-slate-400 md:flex"><Volume2 size={12} />Now showing <span className="text-white">{clips[clip].title}</span> {String(i + 1).padStart(2, '0')}/{String(reel.length).padStart(2, '0')}</p>}
      </div>
      <div className="flex snap-x gap-3 overflow-x-auto pb-1 md:grid md:grid-cols-6 md:overflow-visible">{locations.map((l) => (
        <button key={l.id} onClick={() => start(l)} className="group relative aspect-[16/10] w-40 shrink-0 snap-start overflow-hidden rounded-xl border border-white/10 text-left md:w-auto">
          <img src={clips[l.clip].poster} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-110" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/90 to-transparent" />
          <span className="absolute inset-x-0 bottom-0 h-0.5 origin-left scale-x-0 transition group-hover:scale-x-100" style={{ background: l.color }} />
          <div className="absolute bottom-0 p-2"><p className="font-mono text-[9px] uppercase tracking-widest" style={{ color: l.color }}>{l.tag}</p><p className="font-display text-sm font-bold leading-tight text-white">{l.name}</p></div>
        </button>))}</div>
    </motion.div>

  </section>
}
