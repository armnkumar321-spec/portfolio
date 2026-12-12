// Cinematic clips (generated in Google Flow) used by the classic site's hero reel.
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
