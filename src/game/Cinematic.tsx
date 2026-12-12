import { clips, type ClipId } from './data'

const isSmallScreen = () => typeof window !== 'undefined' && window.innerWidth < 768

/** <source> list for a clip: a light 360p MP4 on phones, VP9 WebM (smallest) then H.264 MP4 on desktop. */
export function ClipSources({ id }: { id: ClipId }) {
  const c = clips[id]
  if (isSmallScreen()) return <source src={c.mobile} type="video/mp4" />
  return <><source src={c.webm} type="video/webm" /><source src={c.mp4} type="video/mp4" /></>
}
