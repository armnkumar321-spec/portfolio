import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Play, ArrowDown, FileDown, Volume2, Car } from 'lucide-react'
import { Github, Linkedin } from '../components/icons'
import { SplitText } from '../components/ui'
import { links } from '../data/content'
import { navigate, hasWebGL } from '../nav'
import { clips, type ClipId } from './data'
import { ClipSources } from './Cinematic'

const reel: ClipId[] = ['island', 'city', 'hq', 'aircraft', 'landing', 'walk']

export function CinematicHero() {
  const reduced = useMemo(() => matchMedia('(prefers-reduced-motion: reduce)').matches, [])
  const gl = hasWebGL()
  const [i, setI] = useState(0)
  const clip = reel[i]
  const start = () => navigate('/')

  useEffect(() => {
    if (!gl) return
    const k = (e: KeyboardEvent) => { if (e.code === 'Enter' && scrollY < innerHeight / 2 && !(e.target as HTMLElement).closest('a,button,input,textarea')) navigate('/') }
    addEventListener('keydown', k)
    return () => removeEventListener('keydown', k)
  }, [gl])

  return <section id="top" className="relative flex min-h-svh flex-col overflow-hidden bg-ink">
    {/* trailer reel */}
    <div className="absolute inset-0" aria-hidden>
      {reduced
        ? <img src={clips.island.poster} alt="" className="h-full w-full object-cover" />
        : <AnimatePresence mode="sync">
            <motion.video key={clip} className="absolute inset-0 h-full w-full object-cover" autoPlay muted playsInline preload="auto" poster={clips[clip].poster}
              initial={{ opacity: 0, scale: 1.06 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ opacity: { duration: 0.9 }, scale: { duration: 4.5, ease: 'linear' } }}
              onEnded={() => setI((n) => (n + 1) % reel.length)} onError={() => setI((n) => (n + 1) % reel.length)}>
              <ClipSources id={clip} />
            </motion.video>
          </AnimatePresence>}
      <div className="absolute inset-0 bg-gradient-to-r from-ink/90 via-ink/40 to-transparent" />
      <div className="absolute inset-0 bg-gradient-to-b from-ink/30 via-transparent to-ink" />
      <div className="absolute inset-0 opacity-[.07] [background:repeating-linear-gradient(0deg,#fff_0_1px,transparent_1px_3px)]" />
    </div>

    <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-6 pb-8 pt-28">
      <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 }} className="font-mono text-xs uppercase tracking-[0.35em] text-cyan">Aman Kumar · Portfolio · Season 2026</motion.p>
      <h1 className="mt-4 max-w-4xl font-display text-5xl font-bold leading-[1.02] text-white drop-shadow-[0_6px_30px_rgba(0,0,0,.6)] md:text-8xl"><SplitText text="Building Intelligent" /><br /><SplitText text="Systems Through" /> <SplitText className="grad" text="Code." /></h1>
      <motion.p initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.4 }} className="mt-5 max-w-xl text-lg text-slate-300">CSE (AI & ML) student · Full Stack Developer · Open Source Contributor · Future AI Researcher</motion.p>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.6 }} className="mt-9 flex flex-wrap items-center gap-3">
        {gl && <button onClick={start} className="group relative inline-flex items-center gap-3 overflow-hidden rounded-full bg-gradient-to-r from-cyan to-violet px-8 py-4 font-display text-lg font-bold text-ink shadow-[0_0_40px_#22d3ee66]">
          <span className="absolute inset-0 -translate-x-full bg-white/40 transition duration-700 group-hover:translate-x-full" />
          <Play size={20} fill="currentColor" /> Press Start <kbd className="hidden rounded bg-ink/20 px-1.5 font-mono text-xs md:inline">Enter</kbd></button>}
        <a href={links.resume} download className="glass inline-flex items-center gap-2 rounded-full px-6 py-4 font-medium text-white">Resume <FileDown size={18} /></a>
        <a href={links.github} target="_blank" rel="noreferrer" aria-label="GitHub" className="glass rounded-full p-4 hover:text-cyan"><Github size={20} /></a>
        <a href={links.linkedin} target="_blank" rel="noreferrer" aria-label="LinkedIn" className="glass rounded-full p-4 hover:text-cyan"><Linkedin size={20} /></a>
        <a href="#about" className="inline-flex items-center gap-2 px-3 py-4 text-sm text-slate-300 hover:text-white">Scroll the portfolio <ArrowDown size={16} /></a>
      </motion.div>
      <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.9 }} className="mt-6 inline-flex items-center gap-2 text-sm text-slate-300"><span className="relative flex h-2 w-2"><span className="absolute h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" /><span className="h-2 w-2 rounded-full bg-emerald-400" /></span>Open to SWE & AI/ML internships</motion.p>
    </div>

    {/* now-playing + drive teaser */}
    <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 2.1 }} className="relative z-10 mx-auto w-full max-w-6xl px-6 pb-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        {gl && <button onClick={start} className="glass inline-flex items-center gap-3 rounded-2xl px-5 py-3 text-left hover:border-cyan/50">
          <Car size={22} className="text-cyan" /><span><span className="block font-display font-bold text-white">Drive through my portfolio</span><span className="block text-xs text-slate-400">A small 3D world: knock over letters, open projects, go bowling</span></span></button>}
        <p className="hidden items-center gap-2 font-mono text-[11px] text-slate-400 md:flex"><Volume2 size={12} />Now showing <span className="text-white">{clips[clip].title}</span> {String(i + 1).padStart(2, '0')}/{String(reel.length).padStart(2, '0')}</p>
      </div>
    </motion.div>
  </section>
}
