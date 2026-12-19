import { animatePortrait } from './portrait'
import { Sky } from './Sky'
import { links } from './data/content'
import { useEffect, useRef, useState } from 'react'
import './dive.css'

export default function Dive(){
  const [cycle,replay] = useState(0)
  const intro=useRef<HTMLAudioElement>(null)
  const [playing,setPlaying]=useState(false)
  function sound(){
    const track=intro.current
    if(!track)return
    track.currentTime=0
    void track.play().catch(()=>{})
  }
  useEffect(()=>{
    const track=intro.current!
    track.volume=.65
    const events=['click','keydown'] as const
    function detach(){
      for(const type of events)window.removeEventListener(type,activate)
      track.removeEventListener('play',detach)
    }
    function activate(event:Event){
      if(event.target instanceof Element && event.target.closest('button,a'))return
      if(event instanceof KeyboardEvent && (event.repeat||event.metaKey||event.ctrlKey||event.altKey))return
      if(track.paused&&!track.ended){
        sound()
        setPhoto(matchMedia('(prefers-reduced-motion: reduce)').matches)
        replay(v=>v+1)
      }
    }
    for(const type of events)window.addEventListener(type,activate)
    track.addEventListener('play',detach)
    void track.play().catch(()=>{})
    return ()=>{detach();track.pause()}
  },[])
  const canvas = useRef<HTMLCanvasElement>(null)
  const [photo,setPhoto] = useState(matchMedia('(prefers-reduced-motion: reduce)').matches)
  useEffect(()=>animatePortrait(canvas.current!,intro.current!,setPhoto),[cycle])
  const play = ()=>{
      sound()
      if(matchMedia('(prefers-reduced-motion: reduce)').matches) setPhoto(v=>!v)
      else {setPhoto(false);replay(v=>v+1)}
    }
  return <main className={'dive '+(photo?'revealed':'')}>
    <svg width="0" height="0" aria-hidden="true">
      <defs>
        <clipPath id="aman-outline" clipPathUnits="objectBoundingBox">
          <path transform="scale(.002173913)" d="M150 76 Q152 67 157 55 Q157 45 167 35 L189 15 Q204 3 221 7 L240 10 Q249 14 274 34 L283 49 L285 56 L286 60 Q295 76 292 84 L285 126 Q298 117 297 137 L294 164 Q293 171 285 169 Q284 186 275 202 L273 224 L278 224 Q287 243 300 248 L420 294 Q434 301 432 333 Q440 352 443 375 L460 449 V460 H14 L41 320 Q43 296 52 292 L155 250 Q165 248 173 231 L178 227 L181 228 L180 201 Q170 190 167 174 Q160 176 159 168 L154 143 Q151 125 163 131 L161 115 Z"/>
        </clipPath>
      </defs>
    </svg>
    <audio autoPlay ref={intro} src="/song.m4a" preload="auto" onPlaying={()=>setPlaying(true)} onPause={()=>setPlaying(false)} onEnded={()=>setPlaying(false)}/>
    <Sky cycle={cycle}/>
    <div className="sun" aria-hidden="true"/>
    <header><strong><span>✳</span> Aman Kumar</strong><div><a href={links.linkedin}>LinkedIn ↗</a><a href={links.github}>GitHub ↗</a></div></header>
    <h1 key={cycle}>Developer</h1>
    <div className="planet" aria-hidden="true"/>
    <button className="portrait" aria-label="Replay particle portrait" aria-pressed={photo} onClick={play}>
      <canvas ref={canvas} width="460" height="460"/>
      <img src="/aman.jpg" alt="Aman Kumar"/>
    </button>
    <footer>
      <p>Software engineer <span>✦</span> AI &amp; open source</p>
      <nav><a href="/classic">View portfolio ↗</a><a href="/explore">Explore 3D world →</a></nav>
      {playing&&<button className="soundtrack" onClick={()=>intro.current?.pause()}>Ⅱ  Stop sound</button>}
      <button className="again" onClick={play}>↻　Replay dive</button>
    </footer>
  </main>
}
