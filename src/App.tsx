import Dive from './Dive'
import { lazy, Suspense, useEffect } from 'react'
import { usePath, hasWebGL } from './nav'

const WorldPage = lazy(() => import('./world/WorldPage'))
const ClassicApp = lazy(() => import('./ClassicApp'))

export default function App() {
  const path = usePath().replace(/\/+$/, '') || '/'
  const flying=path==='/explore'
  useEffect(()=>{
    document.title=flying?'Infinity Flight — Aman Kumar':path==='/classic'?'Projects & experience — Aman Kumar':'Aman Kumar — AI/ML & Full Stack Developer'
    document.querySelector('link[rel="canonical"]')?.setAttribute('href','https://www.amankr.online'+path)
  },[path,flying])
  if(path==='/')return <Dive/>
  if(flying&&!hasWebGL())return <main className="min-h-svh grid place-content-center gap-6 px-8 text-center bg-ink">
    <h1 className="text-4xl font-display">Infinity Flight</h1>
    <p>This browser has 3D graphics turned off. You can still explore all my work.</p>
    <a className="text-amber-300" href="/classic#projects">Open projects →</a>
    <a href="/">Back home</a>
  </main>
  return <Suspense fallback={<div role="status" className="fixed inset-0 grid place-items-center bg-ink font-mono text-sm text-amber-100">{flying?'Preparing flight…':'Loading portfolio…'}</div>}>
    {flying?<WorldPage/>:<ClassicApp/>}
  </Suspense>
}
