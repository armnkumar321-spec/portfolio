import Dive from './Dive'
import { lazy, Suspense } from 'react'
import { usePath, hasWebGL } from './nav'

const WorldPage = lazy(() => import('./world/WorldPage'))
const ClassicApp = lazy(() => import('./ClassicApp'))

export default function App() {
  const path = usePath()
  if (path === '/') return <Dive />
  const classic = path.replace(/\/+$/, '') === '/classic' || !hasWebGL()
  return <Suspense fallback={<div className={`fixed inset-0 ${classic ? 'bg-ink' : 'bg-[#2a1d3a]'}`} />}>{classic ? <ClassicApp /> : <WorldPage />}</Suspense>
}
