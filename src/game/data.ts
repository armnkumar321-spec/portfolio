// Cinematic clips (generated in Google Flow) and the explorable locations they belong to.
export type ClipId = 'island' | 'city' | 'walk' | 'aircraft' | 'hq' | 'landing'

const v = (n: string) => ({
  mp4: `/assets/videos/cinematics/${n}.mp4`,
  webm: `/assets/videos/cinematics/${n}.webm`,
  poster: `/assets/videos/posters/${n}.jpg`,
  mobile: `/assets/videos/mobile/${n}.mp4`,
})

export const clips: Record<ClipId, { title: string } & ReturnType<typeof v>> = {
  island: { title: 'Futuristic Island', ...v('01-futuristic-island') },
  city: { title: 'Neon Megacity', ...v('02-gaming-city') },
  walk: { title: 'Explorer Deploying', ...v('03-character-walk') },
  aircraft: { title: 'VTOL Flight', ...v('04-aircraft-flyover') },
  hq: { title: 'Project Headquarters', ...v('05-project-hq') },
  landing: { title: 'Landing Sequence', ...v('06-landing-sequence') },
}

export type PanelKind = 'about' | 'ai' | 'web' | 'opensource' | 'skills' | 'contact'
export interface Location {
  id: string
  name: string
  tag: string
  blurb: string
  pos: [number, number] // x, z on the island
  color: string
  clip: ClipId
  panel: PanelKind
  kind: 'beach' | 'city' | 'hq' | 'tower' | 'arena' | 'pad'
  r?: number // interaction radius (bigger for large footprints)
}
export const radiusOf = (l: Location) => l.r ?? INTERACT_RADIUS

export const locations: Location[] = [
  { id: 'beach', name: 'Spawn Beach', tag: 'About', blurb: 'Who I am and where I started.', pos: [0, 26], color: '#fbbf24', clip: 'island', panel: 'about', kind: 'beach' },
  { id: 'hq', name: 'AI Research HQ', tag: 'AI/ML Projects', blurb: 'RAG assistants, document intelligence and AI builds.', pos: [-24, -14], color: '#8b5cf6', clip: 'hq', panel: 'ai', kind: 'hq', r: 11 },
  { id: 'city', name: 'Neon City', tag: 'Full Stack & Web', blurb: 'MERN apps, dashboards and shipped web projects.', pos: [22, -16], color: '#22d3ee', clip: 'city', panel: 'web', kind: 'city', r: 13 },
  { id: 'tower', name: 'Open Source Tower', tag: 'Merged PRs', blurb: 'Upstream contributions to Hiero, Backstage and Perses.', pos: [-26, 12], color: '#34d399', clip: 'city', panel: 'opensource', kind: 'tower', r: 9 },
  { id: 'arena', name: 'Skills Arena', tag: 'Toolkit', blurb: 'Languages, frameworks and tools I fight with daily.', pos: [24, 12], color: '#f472b6', clip: 'walk', panel: 'skills', kind: 'arena' },
  { id: 'pad', name: 'Comms Landing Pad', tag: 'Contact', blurb: 'Open a channel — internships, ideas, open source.', pos: [0, -30], color: '#f97316', clip: 'landing', panel: 'contact', kind: 'pad' },
]

export const WORLD_RADIUS = 44
export const INTERACT_RADIUS = 7
