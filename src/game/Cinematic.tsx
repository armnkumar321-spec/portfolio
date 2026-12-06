import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { SkipForward } from 'lucide-react'
import { clips, type ClipId } from './data'

export const isSmallScreen = () => typeof window !== 'undefined' && window.innerWidth < 768

/** <source> list for a clip: a light 360p MP4 on phones, VP9 WebM (smallest) then H.264 MP4 on desktop. */
export function ClipSources({ id }: { id: ClipId }) {
  const c = clips[id]
  if (isSmallScreen()) return <source src={c.mobile} type="video/mp4" />
  return <><source src={c.webm} type="video/webm" /><source src={c.mp4} type="video/mp4" /></>
}

/** Fullscreen letterboxed playback of one or more clips in a row, then onDone. */
export function Cinematic({ sequence, caption, sub, onDone }: { sequence: ClipId[]; caption: string; sub?: string; onDone: () => void }) {
  const [i, setI] = useState(0)
  const done = useRef(false)
  const finish = () => { if (!done.current) { done.current = true; onDone() } }
  const next = () => (i + 1 < sequence.length ? setI(i + 1) : finish())

  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (['Escape', 'Enter', 'Space'].includes(e.code)) { e.preventDefault(); e.stopPropagation(); finish() } }
    addEventListener('keydown', k, true); return () => removeEventListener('keydown', k, true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const id = sequence[i]
  return <motion.div className="fixed inset-0 z-[120] bg-black" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.5 } }} role="dialog" aria-label={`Cinematic: ${caption}`}>
    <AnimatePresence mode="sync">
      <motion.video key={id} className="absolute inset-0 h-full w-full object-cover" autoPlay muted playsInline preload="auto" poster={clips[id].poster}
        initial={{ opacity: 0, scale: 1.04 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.6 }}
        onEnded={next} onError={() => setTimeout(next, 400)}>
        <ClipSources id={id} />
      </motion.video>
    </AnimatePresence>
    <motion.div className="absolute inset-x-0 top-0 h-[11vh] bg-black" initial={{ y: '-100%' }} animate={{ y: 0 }} transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }} />
    <motion.div className="absolute inset-x-0 bottom-0 h-[11vh] bg-black" initial={{ y: '100%' }} animate={{ y: 0 }} transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }} />
    <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_55%,rgba(0,0,0,.55))]" />
    <motion.div key={caption} className="absolute bottom-[14vh] left-6 md:left-12" initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.4, duration: 0.8 }}>
      <p className="font-mono text-xs uppercase tracking-[0.35em] text-cyan">{sub ?? clips[id].title}</p>
      <p className="mt-2 font-display text-3xl font-bold text-white drop-shadow-[0_4px_20px_rgba(0,0,0,.8)] md:text-6xl">{caption}</p>
    </motion.div>
    <div className="absolute bottom-[3.5vh] left-6 right-6 flex items-center gap-4 md:left-12 md:right-12">
      <div className="h-0.5 flex-1 overflow-hidden rounded bg-white/15"><motion.div key={i} className="h-full bg-gradient-to-r from-cyan to-violet" initial={{ width: '0%' }} animate={{ width: '100%' }} transition={{ duration: 4, ease: 'linear' }} /></div>
      <button onClick={finish} className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-black/40 px-4 py-1.5 text-sm text-white backdrop-blur hover:border-cyan hover:text-cyan">Skip <SkipForward size={14} /></button>
    </div>
  </motion.div>
}
