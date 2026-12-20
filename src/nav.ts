import { useEffect, useState } from 'react'

/** Client-side navigation between the 3D flight (/explore) and the classic site (/classic). */
export function navigate(to: string) {
  if (location.pathname === to) return
  history.pushState({}, '', to)
  dispatchEvent(new Event('ak:navigate'))
  scrollTo(0, 0)
}

export function usePath() {
  const [path, setPath] = useState(() => location.pathname)
  useEffect(() => {
    const f = () => setPath(location.pathname)
    addEventListener('popstate', f)
    addEventListener('ak:navigate', f)
    return () => { removeEventListener('popstate', f); removeEventListener('ak:navigate', f) }
  }, [])
  return path
}

let gl: boolean | null = null
export function hasWebGL() {
  if (gl === null) { try { gl = !!document.createElement('canvas').getContext('webgl2') } catch { gl = false } }
  return gl
}
