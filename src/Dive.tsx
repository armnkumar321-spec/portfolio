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
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches)sound()
    return ()=>track.pause()
  },[])
  const canvas = useRef<HTMLCanvasElement>(null)
  const [photo,setPhoto] = useState(matchMedia('(prefers-reduced-motion: reduce)').matches)
  useEffect(()=>{
    const ctx = canvas.current!.getContext('2d')
    if(!ctx) return
    const img = new Image()
    let frame=0, timer=0
    img.onload=()=>{
      ctx.drawImage(img,0,0,460,460)
      const outline=new Path2D(document.querySelector('#aman-outline path')!.getAttribute('d')!)
      const data=ctx.getImageData(0,0,460,460).data
      ctx.clearRect(0,0,460,460)
      const dots: {angle:number,x:number,y:number,a:number}[]=[]
      for(let y=0;y<460;y+=2) for(let x=0;x<460;x+=2){
        if(!ctx.isPointInPath(outline,x,y)) continue
        const i=4*(460*y+x)
        const light=(data[i]+data[i+1]+data[i+2])/765
        const edge=Math.abs(data[i]-data[i+8])/255 || 0
        if(Math.random()<.27+light+edge) dots.push({angle:Math.random()*Math.PI*2,x:x+Math.random(),y:y+Math.random(),a:Math.min(1,.24+light+edge*3)})
      }
      const start=performance.now()-(matchMedia("(prefers-reduced-motion: reduce)").matches?3300:0)
      function draw(now:number){
        const t=Math.min(1,(now-start)/3200)
        ctx!.clearRect(0,0,460,460)
        ctx!.fillStyle='#ff5626'
        for(const p of dots){
          const radius=(1-t)**2*(70+170*p.a)
          ctx!.globalAlpha=p.a
          ctx!.fillRect(p.x+radius*Math.cos(p.angle+t*3),p.y+radius*Math.sin(p.angle+t*3),1.45,1.45)
        }
        if(t<1) frame=requestAnimationFrame(draw)
      }
      frame=requestAnimationFrame(draw)
      if(!matchMedia("(prefers-reduced-motion: reduce)").matches) timer=window.setTimeout(()=>{setPhoto(true)},4600)
    }
    img.src='/aman.jpg'
    return ()=>{img.onload=null;cancelAnimationFrame(frame);clearTimeout(timer)}
  },[cycle])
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
    <audio ref={intro} src="/impact.wav" preload="auto" onPlaying={()=>setPlaying(true)} onPause={()=>setPlaying(false)} onEnded={()=>setPlaying(false)}/>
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
      <button className="soundtrack" onClick={()=>{
        if(playing)intro.current?.pause()
        else if(matchMedia('(prefers-reduced-motion: reduce)').matches)sound()
        else play()
      }}>{playing?'Ⅱ  Stop sound':'▶  Play with sound'}</button>
      <button className="again" onClick={play}>↻　Replay dive</button>
    </footer>
  </main>
}
