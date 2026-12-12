import { useState } from 'react'
import { AnimatePresence } from 'framer-motion'
import { Cursor } from './components/ui'
import { CinematicHero } from './game/CinematicHero'
import { Loader, Nav, About, Skills, Projects, OpenSource, Experience, Contact } from './components/Sections'

/** The original scrolling portfolio, served at /classic. */
export default function ClassicApp() {
  const [loading, setLoading] = useState(true)
  return <div className="classic-view">
    <AnimatePresence>{loading && <Loader done={() => setLoading(false)} />}</AnimatePresence>
    <Cursor /><Nav />
    <main><CinematicHero /><About /><Skills /><Projects /><OpenSource /><Experience /><Contact /></main>
  </div>
}
