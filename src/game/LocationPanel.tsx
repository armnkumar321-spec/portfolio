import { useEffect } from 'react'
import { motion } from 'framer-motion'
import { ArrowUpRight, GitMerge, Mail, X, MapPin } from 'lucide-react'
import { Github, Linkedin } from '../components/icons'
import { links, skills, projects, mergedPRs, achievements, GITHUB_USER, type Category } from '../data/content'
import { clips, type Location, type PanelKind } from './data'
import { ClipSources } from './Cinematic'

const section: Record<PanelKind, string> = { about: 'about', ai: 'projects', web: 'projects', opensource: 'open-source', skills: 'skills', contact: 'contact' }

function ProjectList({ cats }: { cats: Category[] }) {
  const list = projects.filter((p) => p.cat.some((c) => cats.includes(c)))
  return <div className="grid gap-3 sm:grid-cols-2">{list.map((p, i) => (
    <motion.article key={p.name} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 + i * 0.05 }} className="rounded-2xl border border-white/10 bg-white/[.03] p-4 transition hover:border-cyan/50">
      <h4 className="font-display text-lg font-bold text-white">{p.name}</h4>
      <p className="mt-1 text-sm text-slate-400">{p.desc}</p>
      <div className="mt-2 flex flex-wrap gap-1.5">{p.tags.map((t) => <span key={t} className="font-mono text-[11px] text-slate-300">#{t}</span>)}</div>
      <div className="mt-3 flex gap-2">
        {p.repo && <a href={p.repo} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-full border border-white/15 px-3 py-1 text-xs hover:border-cyan hover:text-cyan"><Github size={13} /> Code</a>}
        {p.live && <a href={p.live} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-xs text-ink hover:bg-cyan">Live <ArrowUpRight size={13} /></a>}
      </div>
    </motion.article>))}</div>
}

function Body({ kind }: { kind: PanelKind }) {
  switch (kind) {
    case 'about': return <div className="space-y-4 text-slate-300">
      <p>I'm Aman — a B.Tech CSE (AI & ML) student at MIRAI School of Technology (2025–2029). Competitive programming in C++ pulled me in; building software that can <span className="text-white">reason, retrieve and help people</span> kept me here.</p>
      <p>I build across the stack (React, Node/Express, MongoDB, SQL) and at the AI layer — embeddings, vector databases and RAG with LangChain. I contribute upstream to open source and lead as class representative and in my college's cultural committee.</p>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">{achievements.map((a) => <div key={a.label} className="rounded-2xl bg-white/5 p-3"><p className="font-display text-2xl font-bold grad">{a.big}</p><p className="text-xs text-slate-400">{a.label}</p></div>)}</div>
    </div>
    case 'ai': return <ProjectList cats={['AI/ML']} />
    case 'web': return <ProjectList cats={['Full Stack', 'Web Development']} />
    case 'opensource': return <div className="space-y-3">{mergedPRs.map((p) => (
      <a key={p.url} href={p.url} target="_blank" rel="noreferrer" className="group flex items-start gap-3 rounded-2xl border border-white/10 bg-white/[.03] p-4 hover:border-emerald-400/60">
        <GitMerge className="mt-0.5 shrink-0 text-emerald-400" size={18} /><div className="flex-1"><p className="text-white group-hover:text-emerald-300">{p.title}</p><p className="mt-1 font-mono text-xs text-slate-500">{p.repo}</p></div><ArrowUpRight size={16} className="text-slate-500" /></a>))}
      <a href={links.github} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-sm text-emerald-300"><Github size={15} /> github.com/{GITHUB_USER}</a></div>
    case 'skills': return <div className="grid gap-3 sm:grid-cols-2">{Object.entries(skills).map(([cat, list], i) => (
      <motion.div key={cat} initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.1 + i * 0.05 }} className="rounded-2xl border border-white/10 bg-white/[.03] p-4">
        <p className="font-mono text-xs uppercase tracking-widest text-pink-300">{cat}</p>
        <div className="mt-2 flex flex-wrap gap-1.5">{list.map((s) => <span key={s} className="rounded-full border border-white/10 px-2.5 py-0.5 text-sm text-slate-200">{s}</span>)}</div></motion.div>))}</div>
    case 'contact': return <div className="space-y-3 text-slate-300">
      <p>Looking for an intern who ships? Have an open source idea? Open a channel.</p>
      {links.email && <a href={`mailto:${links.email}`} className="flex items-center gap-3 hover:text-cyan"><Mail size={18} />{links.email}</a>}
      <a href={links.linkedin} target="_blank" rel="noreferrer" className="flex items-center gap-3 hover:text-cyan"><Linkedin size={18} />LinkedIn — Aman Kumar</a>
      <a href={links.github} target="_blank" rel="noreferrer" className="flex items-center gap-3 hover:text-cyan"><Github size={18} />github.com/{GITHUB_USER}</a>
      <a href={links.leetcode} target="_blank" rel="noreferrer" className="flex items-center gap-3 hover:text-cyan"><ArrowUpRight size={18} />LeetCode</a>
      <a href={links.codeforces} target="_blank" rel="noreferrer" className="flex items-center gap-3 hover:text-cyan"><ArrowUpRight size={18} />Codeforces</a>
    </div>
  }
}

export function LocationPanel({ l, onClose, onClassic }: { l: Location; onClose: () => void; onClassic: (sectionId: string) => void }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.code === 'Escape') { e.preventDefault(); e.stopPropagation(); onClose() } }
    addEventListener('keydown', k, true); return () => removeEventListener('keydown', k, true)
  }, [onClose])
  return <motion.div className="fixed inset-0 z-[110] flex items-end justify-center bg-black/50 p-0 backdrop-blur-sm md:items-center md:p-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
    <motion.section role="dialog" aria-modal aria-label={l.name} onClick={(e) => e.stopPropagation()}
      initial={{ y: 60, opacity: 0, scale: 0.97 }} animate={{ y: 0, opacity: 1, scale: 1 }} exit={{ y: 40, opacity: 0 }} transition={{ type: 'spring', damping: 26, stiffness: 260 }}
      className="relative flex max-h-[88svh] w-full max-w-3xl flex-col overflow-hidden rounded-t-3xl border border-white/10 bg-ink/95 md:rounded-3xl" style={{ boxShadow: `0 0 80px ${l.color}33` }}>
      <div className="relative h-36 shrink-0 overflow-hidden md:h-48">
        <video className="absolute inset-0 h-full w-full object-cover opacity-70" autoPlay muted loop playsInline poster={clips[l.clip].poster}><ClipSources id={l.clip} /></video>
        <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/40 to-transparent" />
        <div className="absolute bottom-4 left-6"><p className="inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-[0.3em]" style={{ color: l.color }}><MapPin size={12} />{l.tag}</p><h3 className="font-display text-3xl font-bold text-white md:text-4xl">{l.name}</h3></div>
        <button onClick={onClose} aria-label="Close" className="absolute right-4 top-4 rounded-full bg-black/50 p-2 text-white backdrop-blur hover:text-cyan"><X size={18} /></button>
      </div>
      <div className="overflow-y-auto p-6"><Body kind={l.panel} /></div>
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-white/10 px-6 py-4 text-sm">
        <span className="hidden font-mono text-xs text-slate-500 md:inline">[Esc] back to the island</span>
        <div className="flex gap-2">
          <button onClick={() => onClassic(section[l.panel])} className="rounded-full border border-white/15 px-4 py-2 hover:border-cyan hover:text-cyan">Open in classic view</button>
          <button onClick={onClose} className="rounded-full px-4 py-2 font-medium text-ink" style={{ background: l.color }}>Continue exploring</button>
        </div>
      </div>
    </motion.section>
  </motion.div>
}
